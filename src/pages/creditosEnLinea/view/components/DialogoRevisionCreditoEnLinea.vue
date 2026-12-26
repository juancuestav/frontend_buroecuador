<template>
  <!-- La misma vista de una revisión de Revisión de créditos -->
  <q-dialog :model-value="modelValue" maximized @update:model-value="emit('update:modelValue', $event)">
    <q-card class="column dialogo-solido revision-dialogo-imprimible">
      <q-card-section class="row items-center no-wrap q-pb-none">
        <div class="col text-h6">Revisión de crédito</div>
        <q-btn flat round icon="bi-x-lg" aria-label="Cerrar" @click="emit('update:modelValue', false)" />
      </q-card-section>

      <q-card-section class="col scroll">
        <div v-if="cargando && !revision" class="row justify-center q-pa-xl">
          <q-spinner-dots color="primary" size="48px" />
        </div>
        <detalle-revision
          v-else-if="revision"
          :revision="revision"
          :cargando="procesando"
          :mostrar-reporte="false"
          @continuar="dialogoDetenida = true"
          @reintentar="continuar"
        />
      </q-card-section>

      <dialogo-revision-detenida
        v-model="dialogoDetenida"
        :revision="revision"
        :cargando="procesando"
        :error="errorContinuar"
        @confirmar="continuar"
      />
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useNotificaciones } from 'shared/notificaciones'
import DetalleRevision from 'pages/revisionCreditos/view/components/DetalleRevision.vue'
import DialogoRevisionDetenida from 'pages/revisionCreditos/view/components/DialogoRevisionDetenida.vue'
import { resultadoRevision, RevisionCredito } from 'pages/revisionCreditos/domain/RevisionCredito'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import { creditosEnLineaApi } from '../../infraestructure/creditosEnLineaApi'

const props = defineProps<{
  modelValue: boolean
  creditoId: number | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', valor: boolean): void
  // La revisión cambió (continuar o reintentar): el listado se recarga
  (e: 'actualizada'): void
}>()

const { notificarCorrecto, notificarAdvertencia, notificarError, notificarInformacion } = useNotificaciones()

const revision = ref<RevisionCredito | null>(null)
const cargando = ref(false)
const procesando = ref(false)
const dialogoDetenida = ref(false)
const errorContinuar = ref<string | null>(null)

watch(
  () => [props.modelValue, props.creditoId] as const,
  async ([abierto, id]) => {
    if (!abierto || !id) return
    revision.value = null
    dialogoDetenida.value = false
    cargando.value = true
    try {
      revision.value = (await creditosEnLineaApi.revision(id)).modelo
    } catch (error: any) {
      notificarError(obtenerMensajeError(error, 'No se pudo cargar la revisión.'))
      emit('update:modelValue', false)
    } finally {
      cargando.value = false
    }
  },
  { immediate: true }
)

watch(dialogoDetenida, (abierto) => {
  if (abierto) errorContinuar.value = null
})

/** Continúa una no elegible (con permiso) o consulta Equifax a mano ("Reintentar") */
async function continuar(otrosBancos = false) {
  if (!props.creditoId) return
  procesando.value = true
  errorContinuar.value = null
  try {
    const { modelo, mensaje } = await creditosEnLineaApi.continuar(props.creditoId, otrosBancos)
    revision.value = modelo
    const resultado = resultadoRevision(modelo)
    dialogoDetenida.value = resultado === 'no_elegible'
    if (resultado === 'no_elegible') notificarAdvertencia(mensaje)
    else if (resultado === 'pendiente_equifax') notificarError(mensaje)
    else if (resultado === 'califica') notificarCorrecto(mensaje)
    else notificarInformacion(mensaje)
    emit('actualizada')
  } catch (error: any) {
    const mensaje =
      error?.response?.status === 429
        ? 'Demasiados intentos. Espere un minuto antes de volver a intentar.'
        : obtenerMensajeError(error, 'No se pudo continuar la revisión.')
    if (dialogoDetenida.value) errorContinuar.value = mensaje
    else notificarError(mensaje)
  } finally {
    procesando.value = false
  }
}
</script>

<!-- Global (sin scoped): al imprimir con el modal abierto, solo sale su contenido
     y con los mismos estilos de Revisión de créditos (imprimir.scss) -->
<style lang="scss">
@import '../../../revisionCreditos/view/imprimir.scss';

@media print {
  // Quasar fija el body mientras el modal está abierto: al imprimir debe fluir
  body.q-body--prevent-scroll:has(.revision-dialogo-imprimible) {
    position: static !important;
    overflow: visible !important;
    height: auto !important;
  }

  body:has(.revision-dialogo-imprimible) {
    // La página de fondo no se imprime
    #q-app,
    .q-dialog__backdrop {
      display: none !important;
    }

    .revision-dialogo-imprimible > * {
      padding-left: 0 !important;
      padding-right: 0 !important;
    }

    // El modal deja de ser una capa fija con scroll: fluye en la hoja
    .q-dialog,
    .q-dialog__inner,
    .revision-dialogo-imprimible,
    .revision-dialogo-imprimible > .scroll {
      position: static !important;
      inset: auto !important;
      transform: none !important;
      width: auto !important;
      height: auto !important;
      max-height: none !important;
      overflow: visible !important;
      padding: 0 !important;
    }
  }
}
</style>
