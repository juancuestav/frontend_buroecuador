<template>
  <!-- Grupos de WhatsApp que consultan el motor de crédito y sus integrantes:
       solo los integrantes dados de alta y no bloqueados pueden consultar -->
  <q-dialog :model-value="modelValue" @update:model-value="emit('update:modelValue', $event)" @show="cargar()">
    <q-card class="dialogo-solido dialogo-grupos column no-wrap">
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">Grupos e integrantes</div>
        <q-space />
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section class="col scroll q-pt-none">
        <!-- Grupo -->
        <div class="row q-col-gutter-sm items-end">
          <div class="col-12 col-sm">
            <label class="q-mb-sm block">Grupo</label>
            <q-select
              v-model="grupoId"
              :options="grupos"
              option-value="id"
              option-label="nombre"
              emit-value
              map-options
              dense
              outlined
              @update:model-value="seleccionarGrupo"
            />
          </div>
          <div class="col-12 col-sm-auto">
            <q-btn color="primary" icon="bi-plus-lg" label="Nuevo grupo" no-caps outline class="full-width" @click="nuevoGrupo" />
          </div>
        </div>

        <q-form v-if="grupo" class="row q-col-gutter-sm items-end q-mt-sm" @submit.prevent="guardarGrupo">
          <div class="col-12 col-sm-4">
            <label class="q-mb-sm block">Nombre</label>
            <q-input v-model="grupo.nombre" placeholder="Consultas internas" dense outlined />
          </div>
          <div class="col-12 col-sm-5">
            <label class="q-mb-sm block">
              Identificador del grupo
              <q-icon name="bi-info-circle" size="12px">
                <q-tooltip class="bg-dark" max-width="300px">
                  Identificador de WhatsApp del grupo, termina en @g.us. Se
                  obtiene del número que envía las respuestas.
                </q-tooltip>
              </q-icon>
            </label>
            <q-input v-model="grupo.jid" placeholder="120363000000000000@g.us" dense outlined />
          </div>
          <div class="col-6 col-sm-auto">
            <q-toggle v-model="grupo.activo" label="Activo" />
          </div>
          <div class="col-6 col-sm-auto">
            <q-btn type="submit" color="primary" label="Guardar grupo" no-caps unelevated :loading="guardando" />
          </div>
        </q-form>

        <!-- Integrantes -->
        <template v-if="grupo?.id">
          <div class="row items-center q-mt-lg q-mb-sm">
            <div class="text-subtitle1 text-bold">Integrantes</div>
            <q-space />
            <q-btn color="primary" icon="bi-person-plus" label="Agregar integrante" no-caps outline @click="editarIntegrante(null)" />
          </div>

          <q-form v-if="integrante" class="formulario-integrante q-pa-md q-mb-md" @submit.prevent="guardarIntegrante">
            <div class="row q-col-gutter-sm">
              <div class="col-12 col-sm-6">
                <label class="q-mb-sm block">Nombre</label>
                <q-input v-model="integrante.nombre" dense outlined />
              </div>
              <div class="col-12 col-sm-6">
                <label class="q-mb-sm block">Celular de WhatsApp</label>
                <q-input v-model="integrante.numero" placeholder="0991234567 o 593991234567" inputmode="tel" dense outlined />
              </div>
              <div class="col-12 col-sm-6">
                <label class="q-mb-sm block">
                  Usuario de Buró
                  <q-icon name="bi-info-circle" size="12px">
                    <q-tooltip class="bg-dark" max-width="300px">
                      Opcional, para el personal interno: sus consultas le
                      pertenecen en Revisión de créditos.
                    </q-tooltip>
                  </q-icon>
                </label>
                <q-select
                  v-model="integrante.user_id"
                  :options="asesores"
                  option-value="id"
                  option-label="nombre"
                  :display-value="integrante.user_id ? undefined : 'Sin usuario'"
                  emit-value
                  map-options
                  clearable
                  dense
                  outlined
                />
              </div>
              <div class="col-12 col-sm-6">
                <q-toggle v-model="integrante.bloqueado" label="Bloqueado" color="negative" class="q-mt-lg" />
              </div>
              <div v-if="integrante.bloqueado" class="col-12">
                <label class="q-mb-sm block">Motivo del bloqueo</label>
                <q-input v-model="integrante.motivo_bloqueo" dense outlined />
              </div>
            </div>
            <div class="row justify-end q-gutter-sm q-mt-sm">
              <q-btn label="Cancelar" no-caps flat @click="integrante = null" />
              <q-btn type="submit" color="primary" label="Guardar integrante" no-caps unelevated :loading="guardando" />
            </div>
          </q-form>

          <q-table
            :rows="grupo.integrantes ?? []"
            :columns="columnas"
            row-key="id"
            :rows-per-page-options="[0]"
            hide-pagination
            no-data-label="El grupo no tiene integrantes: nadie puede consultar todavía."
            flat
            bordered
            dense
          >
            <template #body-cell-estado="{ row }">
              <q-td>
                <span :class="row.bloqueado ? 'text-negative text-bold' : 'text-positive'">
                  {{ row.bloqueado ? 'Bloqueado' : 'Habilitado' }}
                </span>
                <div v-if="row.bloqueado && row.motivo_bloqueo" class="text-caption text-grey-7">
                  {{ row.motivo_bloqueo }}
                </div>
              </q-td>
            </template>
            <template #body-cell-acciones="{ row }">
              <q-td auto-width>
                <q-btn icon="bi-pencil" flat round dense color="primary" @click="editarIntegrante(row)">
                  <q-tooltip class="bg-dark">Editar o bloquear</q-tooltip>
                </q-btn>
              </q-td>
            </template>
          </q-table>
        </template>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { QTableColumn } from 'quasar'
import { endpoints } from 'config/api'
import { useAsesores } from 'shared/asesores/useAsesores'
import { useNotificaciones } from 'shared/notificaciones'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import { GrupoWhatsapp, IntegranteWhatsapp } from '../../../domain/ConsultaWhatsapp'
import { consultasWhatsappApi } from '../../../infraestructure/consultasWhatsappApi'

defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{
  (e: 'update:modelValue', valor: boolean): void
  // Cambió un grupo: la pestaña recarga su filtro de grupos
  (e: 'guardado'): void
}>()

const { notificarCorrecto, notificarError } = useNotificaciones()
const { asesores } = useAsesores(endpoints.revision_creditos_asesores)

const grupos = ref<GrupoWhatsapp[]>([])
const grupoId = ref<number | null>(null)
const grupo = ref<GrupoWhatsapp | null>(null)
const integrante = ref<IntegranteWhatsapp | null>(null)
const guardando = ref(false)

const columnas: QTableColumn<IntegranteWhatsapp>[] = [
  { name: 'nombre', field: 'nombre', label: 'Nombre', align: 'left' },
  { name: 'numero', field: 'numero', label: 'Celular', align: 'left' },
  { name: 'usuario', field: (f) => f.usuario ?? '—', label: 'Usuario de Buró', align: 'left' },
  { name: 'estado', field: 'bloqueado', label: 'Estado', align: 'left' },
  { name: 'consultas', field: 'consultas', label: 'Consultas', align: 'right' },
  { name: 'acciones', field: 'id', label: '', align: 'right' },
]

async function cargar(idSeleccionado: number | null = grupoId.value) {
  try {
    grupos.value = (await consultasWhatsappApi.grupos()).grupos
    seleccionarGrupo(idSeleccionado ?? grupos.value[0]?.id ?? null)
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudieron cargar los grupos.'))
  }
}

function seleccionarGrupo(id: number | null) {
  grupoId.value = id
  const elegido = grupos.value.find((g) => g.id === id)
  // Copia: lo editado no cambia la lista hasta guardar
  grupo.value = elegido ? { ...elegido } : null
  integrante.value = null
}

function nuevoGrupo() {
  grupoId.value = null
  grupo.value = { id: null, nombre: '', jid: '', activo: true, integrantes: [] }
  integrante.value = null
}

async function guardarGrupo() {
  if (!grupo.value) return
  guardando.value = true
  try {
    const { mensaje, modelo } = await consultasWhatsappApi.guardarGrupo(grupo.value)
    notificarCorrecto(mensaje)
    emit('guardado')
    await cargar(modelo.id)
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudo guardar el grupo.'))
  } finally {
    guardando.value = false
  }
}

function editarIntegrante(fila: IntegranteWhatsapp | null) {
  integrante.value = fila
    ? { ...fila }
    : { id: null, nombre: '', numero: '', user_id: null, bloqueado: false, motivo_bloqueo: null }
}

async function guardarIntegrante() {
  if (!grupo.value?.id || !integrante.value) return
  guardando.value = true
  try {
    const { mensaje } = await consultasWhatsappApi.guardarIntegrante(grupo.value.id, integrante.value)
    notificarCorrecto(mensaje)
    await cargar(grupo.value.id)
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudo guardar el integrante.'))
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.dialogo-grupos {
  width: 900px;
  max-width: 95vw;
  max-height: 90vh;
}

.formulario-integrante {
  border: 1px solid rgba(128, 128, 128, 0.3);
  border-radius: 8px;
}
</style>
