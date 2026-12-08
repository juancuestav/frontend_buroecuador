<template>
  <!-- Dos columnas (Desde / Hasta) para la fila de filtros de TabLayout -->
  <div v-for="campo in campos" :key="campo.clave" :class="clase">
    <label class="q-mb-sm block">{{ campo.etiqueta }}</label>
    <q-input
      :model-value="campo.valor"
      mask="####-##-##"
      placeholder="AAAA-MM-DD"
      clearable
      dense
      outlined
      @update:model-value="escribir(campo.clave, $event)"
    >
      <template #append>
        <q-icon name="event" class="cursor-pointer">
          <q-popup-proxy cover transition-show="scale" transition-hide="scale">
            <q-date
              :model-value="campo.valor"
              mask="YYYY-MM-DD"
              @update:model-value="elegir(campo.clave, $event)"
            />
          </q-popup-proxy>
        </q-icon>
      </template>
    </q-input>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type Clave = 'desde' | 'hasta'

const props = withDefaults(
  defineProps<{
    desde: string | null
    hasta: string | null
    // Columnas de cada campo dentro de la fila de filtros
    clase?: string
  }>(),
  // En móvil cada fecha a todo el ancho: a media columna la fecha se corta
  { clase: 'col-12 col-sm-6 col-md' }
)

const emit = defineEmits<{
  (e: 'update:desde', valor: string | null): void
  (e: 'update:hasta', valor: string | null): void
  // Cambió una fecha completa (o se borró): la pantalla vuelve a filtrar
  (e: 'cambio'): void
}>()

const campos = computed(() => [
  { clave: 'desde' as Clave, etiqueta: 'Desde', valor: props.desde },
  { clave: 'hasta' as Clave, etiqueta: 'Hasta', valor: props.hasta },
])

function actualizar(clave: Clave, valor: string | null) {
  if (clave === 'desde') emit('update:desde', valor)
  else emit('update:hasta', valor)
}

/** Al escribir solo se filtra con la fecha completa o vacía: no una consulta por dígito */
function escribir(clave: Clave, valor: string | number | null) {
  const texto = valor ? String(valor) : null
  actualizar(clave, texto)
  if (!texto || texto.length === 10) emit('cambio')
}

function elegir(clave: Clave, valor: string | null) {
  actualizar(clave, valor)
  emit('cambio')
}
</script>
