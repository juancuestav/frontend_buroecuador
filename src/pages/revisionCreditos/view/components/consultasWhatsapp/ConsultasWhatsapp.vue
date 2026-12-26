<template>
  <!-- Pestaña "Consultas Whatsapp": cédulas consultadas desde los grupos
       (internos y externos) con su resultado -->
  <div>
    <pestanas-conteo
      class="q-mb-md"
      :model-value="pestana"
      :opciones="pestanas"
      @update:model-value="cambiarPestana"
    />

    <div class="row q-col-gutter-sm items-end q-mb-md">
      <div class="col-12 col-sm-6 col-md">
        <label class="q-mb-sm block">Buscar</label>
        <q-input
          v-model="busqueda"
          placeholder="Cédula o nombre"
          debounce="400"
          clearable
          dense
          outlined
          @update:model-value="cargar(1)"
        >
          <template #prepend><q-icon name="bi-search" size="16px" /></template>
        </q-input>
      </div>
      <div class="col-12 col-sm-6 col-md">
        <label class="q-mb-sm block">Grupo</label>
        <q-select
          v-model="grupoId"
          :options="grupos"
          option-value="id"
          option-label="nombre"
          :display-value="grupoId ? undefined : 'Todos'"
          emit-value
          map-options
          clearable
          dense
          outlined
          @update:model-value="cargar(1)"
        />
      </div>
      <filtro-rango-fechas
        v-model:desde="desde"
        v-model:hasta="hasta"
        @cambio="cargar(1)"
      />
      <div v-if="administra" class="col-12 col-md-auto">
        <q-btn
          color="primary"
          icon="bi-people"
          label="Grupos e integrantes"
          no-caps
          unelevated
          class="full-width"
          @click="dialogoGrupos = true"
        />
      </div>
    </div>

    <q-table
      :rows="filas"
      :columns="columnas"
      row-key="id"
      :loading="cargando"
      v-model:pagination="paginacion"
      :rows-per-page-options="[0]"
      no-data-label="No hay consultas por WhatsApp con estos filtros."
      flat
      bordered
      @request="({ pagination }) => cargar(pagination.page)"
    >
      <template #body-cell-resultado="{ row }">
        <q-td :class="CLASES_RESULTADO[row.resultado ?? ''] ?? ''">
          {{ textoResultado(row) }}
        </q-td>
      </template>
      <template #body-cell-integrante="{ row }">
        <q-td>
          {{ row.integrante ?? '—' }}
          <div class="text-caption text-grey-7">{{ row.numero }}</div>
        </q-td>
      </template>
      <!-- Validador en bancos: respuesta de cada banco a la cédula -->
      <template v-for="b in bancos" :key="b.clave" #[`body-cell-banco_${b.clave}`]="{ row }">
        <q-td>
          <celda-banco :celda="row.bancos?.[b.clave]" @ver="verBancos(row.identificacion)" />
        </q-td>
      </template>
      <template #body-cell-acciones="{ row }">
        <q-td auto-width>
          <q-btn
            v-if="row.revision_credito_id"
            icon="bi-eye"
            color="primary"
            flat
            round
            dense
            @click="emit('ver-revision', row.revision_credito_id)"
          >
            <q-tooltip class="bg-dark">Ver la revisión</q-tooltip>
          </q-btn>
        </q-td>
      </template>
    </q-table>

    <dialogo-grupos-whatsapp v-model="dialogoGrupos" @guardado="cargarGrupos" />
    <dialogo-historial-banco v-model="dialogoBancos" :identificacion="cedulaBancos" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useQuasar, QTableColumn } from 'quasar'
import PestanasConteo, { OpcionPestana } from 'components/filtros/PestanasConteo.vue'
import FiltroRangoFechas from 'components/filtros/FiltroRangoFechas.vue'
import { useRangoFechas } from 'shared/filtros/useRangoFechas'
import { useNotificaciones } from 'shared/notificaciones'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import { COLORES_RESULTADO } from '../../../domain/ResumenRevisiones'
import {
  CLASES_RESULTADO,
  ConsultaWhatsapp,
  ETIQUETAS_RESULTADO,
  GrupoWhatsapp,
  PestanaConsultaWhatsapp,
} from '../../../domain/ConsultaWhatsapp'
import { consultasWhatsappApi } from '../../../infraestructure/consultasWhatsappApi'
import DialogoGruposWhatsapp from './DialogoGruposWhatsapp.vue'
import CeldaBanco from 'components/validacionesBanco/CeldaBanco.vue'
import DialogoHistorialBanco from 'components/validacionesBanco/DialogoHistorialBanco.vue'
import { BancoValidador } from 'shared/validacionesBanco/validacionesBanco'

const emit = defineEmits<{ (e: 'ver-revision', id: number): void }>()

const $q = useQuasar()
const { notificarError } = useNotificaciones()
const { rangoValido } = useRangoFechas()

const filas = ref<ConsultaWhatsapp[]>([])
const conteos = ref<Partial<Record<PestanaConsultaWhatsapp, number>>>({})
const cargando = ref(false)
const paginacion = ref({ page: 1, rowsPerPage: 50, rowsNumber: 0 })

const pestana = ref<PestanaConsultaWhatsapp>('todos')
const busqueda = ref<string | null>(null)
const grupoId = ref<number | null>(null)
const desde = ref<string | null>(null)
const hasta = ref<string | null>(null)

const grupos = ref<GrupoWhatsapp[]>([])
const administra = ref(false)
const dialogoGrupos = ref(false)

// Validador en bancos: una columna por banco (los configura el backend)
const bancos = ref<BancoValidador[]>([])
const dialogoBancos = ref(false)
const cedulaBancos = ref<string | null>(null)

function verBancos(identificacion: string) {
  cedulaBancos.value = identificacion
  dialogoBancos.value = true
}

const columnasBase: QTableColumn<ConsultaWhatsapp>[] = [
  { name: 'created_at', field: 'created_at', label: 'Fecha', align: 'left' },
  { name: 'grupo', field: 'grupo', label: 'Grupo', align: 'left' },
  { name: 'integrante', field: 'integrante', label: 'Consultó', align: 'left' },
  { name: 'identificacion', field: 'identificacion', label: 'Identificación', align: 'left' },
  { name: 'nombres', field: (f) => f.nombres ?? '—', label: 'Nombres', align: 'left' },
  { name: 'resultado', field: 'resultado', label: 'Resultado', align: 'left' },
  {
    name: 'revisado_en',
    field: (f) => (f.revisado_en ?? []).join('\n') || '—',
    label: 'Revisado en',
    align: 'left',
    style: 'white-space: pre',
  },
  { name: 'score', field: (f) => f.score ?? '—', label: 'Score', align: 'right' },
]

const columnas = computed<QTableColumn<ConsultaWhatsapp>[]>(() => [
  ...columnasBase,
  ...bancos.value.map((b): QTableColumn<ConsultaWhatsapp> => ({
    name: `banco_${b.clave}`,
    field: (f) => f.bancos?.[b.clave]?.texto ?? '',
    label: b.columna,
    align: 'left',
  })),
  { name: 'acciones', field: 'id', label: '', align: 'right' },
])

/** Pestañas sobre la tabla, con los colores del dashboard */
const pestanas = computed<OpcionPestana[]>(() => {
  const colores = COLORES_RESULTADO[$q.dark.isActive ? 'oscuro' : 'claro']
  return [
    { valor: 'todos', etiqueta: 'Todas', color: colores.equifax, icono: 'bi-list-ul' },
    { valor: 'califica', etiqueta: 'Califica', color: colores.califica, icono: 'bi-check-circle' },
    { valor: 'no_califica', etiqueta: 'No califica', color: colores.no_califica, icono: 'bi-x-circle' },
    { valor: 'no_elegible', etiqueta: 'No elegible', color: colores.no_elegible, icono: 'bi-slash-circle' },
    { valor: 'pendiente_equifax', etiqueta: 'Pendiente Equifax', color: colores.pendiente_equifax, icono: 'bi-cloud-slash' },
    { valor: 'sin_resultado', etiqueta: 'Sin resultado', color: colores.pendiente_equifax, icono: 'bi-question-circle' },
  ].map((p) => ({ ...p, total: conteos.value[p.valor as PestanaConsultaWhatsapp] ?? null }))
})

function textoResultado(fila: ConsultaWhatsapp): string {
  if (fila.estado === 'pendiente') return 'En proceso'
  if (fila.estado === 'error') return ETIQUETAS_RESULTADO.error
  return ETIQUETAS_RESULTADO[fila.resultado ?? ''] ?? '—'
}

function cambiarPestana(valor: string) {
  pestana.value = valor as PestanaConsultaWhatsapp
  cargar(1)
}

async function cargar(pagina = paginacion.value.page) {
  if (!rangoValido(desde.value, hasta.value)) return
  cargando.value = true
  try {
    const respuesta = await consultasWhatsappApi.listar({
      page: pagina,
      grupo: pestana.value === 'todos' ? undefined : pestana.value,
      search: busqueda.value || undefined,
      grupo_id: grupoId.value ?? undefined,
      fecha_desde: desde.value ?? undefined,
      fecha_hasta: hasta.value ?? undefined,
    })
    filas.value = respuesta.results
    conteos.value = respuesta.conteos
    bancos.value = respuesta.bancos ?? []
    paginacion.value = {
      page: respuesta.meta.current_page,
      rowsPerPage: respuesta.meta.per_page,
      rowsNumber: respuesta.meta.total,
    }
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudieron cargar las consultas por WhatsApp.'))
  } finally {
    cargando.value = false
  }
}

async function cargarGrupos() {
  try {
    const respuesta = await consultasWhatsappApi.grupos()
    grupos.value = respuesta.grupos
    administra.value = respuesta.administra
  } catch {
    // Sin grupos solo falta el filtro por grupo
  }
}

onMounted(() => {
  cargar(1)
  cargarGrupos()
})

defineExpose({ cargar })
</script>
