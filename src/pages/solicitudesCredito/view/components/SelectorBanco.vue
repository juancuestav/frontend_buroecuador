<template>
  <q-select
    :model-value="modelValue"
    :options="filtradas"
    :placeholder="modelValue ? undefined : placeholder"
    emit-value
    map-options
    use-input
    fill-input
    hide-selected
    input-debounce="0"
    dense
    outlined
    @filter="filtrar"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #option="{ itemProps, opt }">
      <q-item v-bind="itemProps">
        <q-item-section>
          <q-item-label>{{ opt.label }}</q-item-label>
          <q-item-label v-if="opt.motivo" caption>{{ opt.motivo }}</q-item-label>
        </q-item-section>
      </q-item>
    </template>
    <template #no-option>
      <q-item>
        <q-item-section class="text-grey-7">No hay bancos con ese nombre</q-item-section>
      </q-item>
    </template>
  </q-select>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Banco, OpcionBanco } from '../../domain/SolicitudCredito'

/** Select de bancos con buscador (sin distinguir tildes ni mayúsculas) */
const props = defineProps<{
  modelValue: Banco | null
  opciones: OpcionBanco[]
  placeholder?: string
}>()
const emit = defineEmits<{ (e: 'update:modelValue', valor: Banco | null): void }>()

const busqueda = ref('')
const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

const filtradas = computed(() =>
  props.opciones.filter((o) => normalizar(o.label).includes(normalizar(busqueda.value)))
)

function filtrar(texto: string, actualizar: (accion: () => void) => void) {
  actualizar(() => {
    busqueda.value = texto
  })
}
</script>

<style scoped lang="scss">
// "Todos" se ve como el valor de los demás filtros
:deep(input::placeholder) {
  color: inherit;
  opacity: 1;
}
</style>
