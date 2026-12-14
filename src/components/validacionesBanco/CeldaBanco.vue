<template>
  <!-- Respuestas de un banco a la cédula (validador en bancos): los textos del
       asesor tal cual, uno por línea, o si sigue pendiente o quedó sin respuesta. Con clic se
       ven todas las respuestas de todos los bancos. -->
  <span v-if="!celda" class="text-grey-5">—</span>
  <div v-else class="celda-banco cursor-pointer" @click="emit('ver')">
    <template v-if="celda.estado === 'respondida'">
      <div class="texto">{{ celda.texto }}</div>
      <div class="text-caption text-grey-7">
        {{ celda.fecha }}<span v-if="celda.respuestas > 1"> · {{ celda.respuestas }} respuestas</span>
      </div>
    </template>
    <q-badge
      v-else
      :color="celda.estado === 'pendiente' ? 'blue-grey-5' : 'grey-6'"
      :label="ETIQUETAS_ESTADO_BANCO[celda.estado]"
    />
    <q-tooltip class="bg-dark" max-width="320px" style="white-space: pre-line">
      {{ celda.estado === 'respondida' ? celda.texto : `Reenviada el ${celda.fecha}` }}
      <br />Clic para ver todas las respuestas
    </q-tooltip>
  </div>
</template>

<script setup lang="ts">
import { CeldaValidacionBanco, ETIQUETAS_ESTADO_BANCO } from 'shared/validacionesBanco/validacionesBanco'

defineProps<{ celda: CeldaValidacionBanco | null | undefined }>()
const emit = defineEmits<{ (e: 'ver'): void }>()
</script>

<style scoped>
.celda-banco {
  max-width: 260px;
}

/* Una respuesta por línea, hasta cinco líneas: el texto completo está en el
   tooltip y en el historial */
.texto {
  display: -webkit-box;
  -webkit-line-clamp: 5;
  -webkit-box-orient: vertical;
  overflow: hidden;
  white-space: pre-line;
}
</style>
