<template>
  <!-- Todos los reenvíos de una cédula a los bancos y todas las respuestas de
       sus asesores, del más reciente al más antiguo -->
  <q-dialog :model-value="modelValue" @update:model-value="emit('update:modelValue', $event)" @show="cargar">
    <q-card class="dialogo-solido historial-banco column no-wrap">
      <q-card-section class="row items-center no-wrap q-py-sm">
        <q-icon name="bi-bank" size="22px" color="primary" class="q-mr-sm" />
        <div class="col">
          <div class="text-h6">Respuestas de los bancos</div>
          <div class="text-caption text-grey-7">CI {{ identificacion }}</div>
        </div>
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>
      <q-separator />

      <q-card-section class="col scroll">
        <template v-if="cargando">
          <q-skeleton v-for="n in 2" :key="n" type="rect" height="80px" class="q-mb-md" />
        </template>
        <div v-else-if="!validaciones.length" class="text-grey-7 text-center q-pa-lg">
          Esta cédula no se ha reenviado a los bancos.
        </div>
        <div v-for="(v, i) in validaciones" v-else :key="i" class="bloque q-pa-md q-mb-md">
          <div class="row items-center q-gutter-x-sm">
            <div class="text-subtitle1 text-bold">{{ v.banco_nombre }}</div>
            <q-badge
              v-if="v.estado !== 'respondida'"
              :color="v.estado === 'pendiente' ? 'blue-grey-5' : 'grey-6'"
              :label="ETIQUETAS_ESTADO_BANCO[v.estado]"
            />
          </div>
          <div class="text-caption text-grey-7 q-mb-sm">Reenviada el {{ v.enviada_at }} a {{ v.grupo }}</div>
          <div v-for="(r, j) in v.respuestas" :key="j" class="respuesta q-pa-sm q-mb-xs">
            <div class="texto">{{ r.texto }}</div>
            <div class="text-caption text-grey-7">{{ r.asesor ?? 'Asesor' }} · {{ r.fecha }}</div>
          </div>
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useNotificaciones } from 'shared/notificaciones'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import {
  ETIQUETAS_ESTADO_BANCO,
  ValidacionBancoHistorial,
  validacionesBancoApi,
} from 'shared/validacionesBanco/validacionesBanco'

const props = defineProps<{ modelValue: boolean; identificacion: string | null }>()
const emit = defineEmits<{ (e: 'update:modelValue', valor: boolean): void }>()

const { notificarError } = useNotificaciones()
const validaciones = ref<ValidacionBancoHistorial[]>([])
const cargando = ref(false)

async function cargar() {
  if (!props.identificacion) return
  cargando.value = true
  try {
    validaciones.value = (await validacionesBancoApi.historial(props.identificacion)).validaciones
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudieron cargar las respuestas de los bancos.'))
  } finally {
    cargando.value = false
  }
}
</script>

<style scoped>
.historial-banco {
  width: 560px;
  max-width: 95vw;
  max-height: 85vh;
}

.bloque {
  border: 1px solid rgba(128, 128, 128, 0.3);
  border-radius: 8px;
}

.respuesta {
  border-radius: 6px;
  background: rgba(128, 128, 128, 0.08);
}

.texto {
  white-space: pre-line;
}
</style>
