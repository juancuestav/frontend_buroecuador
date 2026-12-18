<template>
  <!-- Etiqueta opcional de una celda (ColumnConfig.etiqueta), junto al valor -->
  <span v-if="etiqueta" class="etiqueta-columna" :style="estiloChip(etiqueta.color)">
    {{ etiqueta.texto }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { estiloChip } from 'shared/estiloChip'
import { EtiquetaColumna } from '../domain/ColumnConfig'

const props = defineProps<{
  columna: { etiqueta?: (fila: any) => EtiquetaColumna | null }
  fila: any
}>()

const etiqueta = computed(() => props.columna.etiqueta?.(props.fila) ?? null)
</script>

<style scoped>
.etiqueta-columna {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 8px;
  border-radius: 10px;
  font-size: 11px;
  font-weight: 600;
  line-height: 18px;
  white-space: nowrap;
  vertical-align: middle;
}
</style>
