<template>
  <!-- Consultar y Editar comparten el modal; en Editar solo se habilita el asesor -->
  <q-dialog :model-value="modelValue" maximized @update:model-value="emit('update:modelValue', $event)">
    <q-card v-if="credito" class="column no-wrap dialogo-solido">
      <!-- Encabezado -->
      <!-- En móvil: sin avatar, el nombre completo en varias líneas y el estado
           debajo, para que nada se corte -->
      <q-card-section
        class="row no-wrap q-gutter-x-md encabezado"
        :class="$q.screen.xs ? 'items-start' : 'items-center'"
      >
        <q-avatar v-if="!$q.screen.xs" color="primary" text-color="white" icon="bi-person" size="44px" />
        <div class="col">
          <div class="text-caption text-blue-grey-7">{{ editable ? 'Editar crédito en línea' : 'Crédito en línea' }}</div>
          <div class="text-h6 text-weight-bold" :class="{ ellipsis: !$q.screen.xs }">
            {{ credito.nombres || 'Sin nombre' }}
          </div>
          <div class="text-caption text-blue-grey-7">
            Cédula {{ credito.identificacion }}
            <template v-if="credito.created_at">
              <br v-if="$q.screen.xs" /><span v-else> · </span>Recibido el {{ credito.created_at }}
            </template>
          </div>
          <q-chip v-if="$q.screen.xs" :style="estiloEstado(credito.estado_clave)" class="text-weight-medium q-ml-none">
            {{ credito.estado_texto }}
          </q-chip>
        </div>
        <q-chip v-if="!$q.screen.xs" :style="estiloEstado(credito.estado_clave)" class="text-weight-medium">
          {{ credito.estado_texto }}
        </q-chip>
        <q-btn flat round icon="bi-x-lg" aria-label="Cerrar" @click="cerrar" />
      </q-card-section>

      <q-separator />

      <q-card-section class="col scroll">
        <div class="contenido q-gutter-y-lg">
          <q-banner v-if="credito.motivo" rounded class="bg-blue-grey-1 text-blue-grey-9">
            <template #avatar><q-icon name="bi-info-circle" color="blue-grey-7" /></template>
            {{ credito.motivo }}
          </q-banner>

          <section>
            <div class="titulo-seccion"><q-icon name="bi-cash-coin" class="q-mr-sm" />Solicitud</div>
            <campos-lectura solo-texto :campos="camposSolicitud" />
          </section>

          <section>
            <div class="titulo-seccion"><q-icon name="bi-telephone" class="q-mr-sm" />Contacto</div>
            <campos-lectura solo-texto :campos="camposContacto" />
          </section>

          <section>
            <div class="titulo-seccion"><q-icon name="bi-person-badge" class="q-mr-sm" />Asesor</div>
            <campos-lectura v-if="!editable" solo-texto :campos="campoAsesor" />
            <div v-else class="row">
              <div class="col-12 col-md-6">
                <label class="q-mb-sm block">Asesor asignado</label>
                <q-select
                  v-model="asesorId"
                  :options="asesores"
                  option-value="id"
                  option-label="nombre"
                  placeholder="Sin asesor"
                  emit-value
                  map-options
                  clearable
                  outlined
                  dense
                  :disable="guardando"
                />
              </div>
            </div>
            <div class="text-caption text-blue-grey-7 q-mt-sm">{{ origenAsignacion }}</div>
          </section>
        </div>
      </q-card-section>

      <template v-if="editable">
        <q-separator />
        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat no-caps label="Cancelar" color="blue-grey-8" :disable="guardando" @click="cerrar" />
          <q-btn
            unelevated
            no-caps
            color="primary"
            icon="bi-check2"
            label="Guardar"
            :loading="guardando"
            :disable="sinCambios"
            @click="guardar"
          />
        </q-card-actions>
      </template>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useNotificaciones } from 'shared/notificaciones'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import { CreditoEnLinea } from '../../domain/CreditoEnLinea'
import { estiloEstado } from '../../domain/estados'
import CamposLectura from 'components/lectura/CamposLectura.vue'
import { CampoLectura } from 'components/lectura/CampoLectura'
import { creditosEnLineaApi } from '../../infraestructure/creditosEnLineaApi'
import { Asesor } from 'shared/asesores/useAsesores'

const props = defineProps<{
  modelValue: boolean
  credito: CreditoEnLinea | null
  editable: boolean
  asesores: Asesor[]
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', valor: boolean): void
  (e: 'guardado', modelo: CreditoEnLinea): void
}>()

const { notificarCorrecto, notificarError } = useNotificaciones()
const asesorId = ref<number | null>(null)
const guardando = ref(false)

watch(
  () => [props.modelValue, props.credito?.id],
  () => {
    asesorId.value = props.credito?.asesor_id ?? null
  },
  { immediate: true }
)

const camposSolicitud = computed<CampoLectura[]>(() => {
  const c = props.credito
  if (!c) return []
  return [
    { etiqueta: 'Monto solicitado', valor: c.monto_texto },
    { etiqueta: 'Ciudad', valor: c.ciudad },
    { etiqueta: 'Fecha de la solicitud', valor: c.fecha_solicitud },
    { etiqueta: 'Formulario', valor: c.formulario_completo ? 'Completo' : 'Incompleto (llegó a Contacto)' },
    { etiqueta: 'Puntaje Equifax', valor: c.puntaje },
  ]
})

const camposContacto = computed<CampoLectura[]>(() => {
  const c = props.credito
  if (!c) return []
  return [
    { etiqueta: 'Celular', valor: c.celular },
    { etiqueta: 'Correo electrónico', valor: c.correo },
  ]
})

const campoAsesor = computed<CampoLectura[]>(() => [
  { etiqueta: 'Asesor asignado', valor: props.credito?.asesor ?? 'Sin asesor asignado', clase: 'col-12' },
])

/** De dónde salió el asesor actual */
const origenAsignacion = computed(() => {
  const c = props.credito
  if (!c) return ''
  if (c.asignacion_manual) return 'Asignado manualmente.'
  if (c.asesor_origen_nombre) {
    const numero = c.asesor_origen_numero ? ` (${c.asesor_origen_numero})` : ''
    // El turno puede caer en alguien sin cuenta de asesor: entonces queda sin asesor
    const fecha = c.asignado_at ? ` el ${c.asignado_at}` : ''
    return c.asesor_id
      ? `Asignado automáticamente por turno${fecha}: ${c.asesor_origen_nombre}${numero}.`
      : `El turno correspondió a ${c.asesor_origen_nombre}${numero}, que no tiene una cuenta de asesor. Asigne uno manualmente.`
  }
  return 'Todavía no se ha asignado un asesor.'
})

const sinCambios = computed(() => asesorId.value === (props.credito?.asesor_id ?? null))

function cerrar() {
  emit('update:modelValue', false)
}

async function guardar() {
  if (!props.credito?.id) return
  guardando.value = true
  try {
    const { modelo, mensaje } = await creditosEnLineaApi.asignarAsesor(props.credito.id, asesorId.value)
    notificarCorrecto(mensaje)
    emit('guardado', modelo)
  } catch (error: any) {
    notificarError(obtenerMensajeError(error, 'No se pudo asignar el asesor.'))
  } finally {
    guardando.value = false
  }
}
</script>

<style lang="scss" scoped>
.contenido {
  max-width: 1000px;
  margin: 0 auto;
}

.titulo-seccion {
  display: flex;
  align-items: center;
  font-weight: 600;
  font-size: 1rem;
  padding-bottom: 8px;
  margin-bottom: 16px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.08);
}

.body--dark .titulo-seccion {
  border-bottom-color: rgba(255, 255, 255, 0.12);
}
</style>
