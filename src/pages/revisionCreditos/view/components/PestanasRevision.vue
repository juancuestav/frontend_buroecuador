<template>
  <!-- Revisión bancos convenio y Revisión otros bancos de una consulta, en dos
       pestañas. El slot recibe la que se muestra; una copia con otros parámetros
       solo tiene la suya y va sin pestañas. -->
  <div>
    <q-tabs
      v-if="conPestanas"
      v-model="pestana"
      class="q-mb-md"
      align="left"
      active-color="primary"
      indicator-color="primary"
      inline-label
      no-caps
      outside-arrows
      mobile-arrows
    >
      <q-tab v-for="p in pestanas" :key="p.clave" :name="p.clave">
        <div class="row items-center no-wrap">
          <span class="text-bold">{{ p.nombre }}</span>
          <span class="chip-moderno q-ml-sm" :class="`chip-moderno--${p.tono}`">{{ p.resultado }}</span>
        </div>
      </q-tab>
    </q-tabs>

    <slot
      v-if="mostrada"
      :revision="mostrada"
      :nombre="conPestanas ? NOMBRE_REVISION[pestana] : undefined"
      :otros-bancos="pestana === 'otros_bancos'"
    />
    <div v-else class="q-pa-xl text-center text-blue-grey-7">
      <q-icon name="bi-slash-circle" size="32px" class="q-mb-sm" />
      <div class="text-subtitle1">Revisión otros bancos no disponible</div>
    </div>

    <!-- En papel no hay pestañas: se agrega el resultado de la que no está abierta -->
    <div v-for="p in ocultas" :key="p.clave" class="solo-impresion">
      <resultado-validacion v-if="p.revision" :revision="p.revision" :nombre="p.nombre" />
      <div v-else class="q-mt-md">{{ p.nombre }} no disponible</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ResultadoValidacion from './ResultadoValidacion.vue'
import { RevisionCredito } from '../../domain/RevisionCredito'
import {
  ClaveRevision,
  NOMBRE_REVISION,
  revisionOtrosBancos,
  textoResultado,
} from '../../domain/OtrosBancos'

const props = defineProps<{ revision: RevisionCredito }>()

const conPestanas = computed(() => !props.revision.parametros?.modificados)
const pestana = ref<ClaveRevision>('convenio')

const tono = (revision: RevisionCredito | null) => {
  if (!revision || revision.estado === 'sin_score') return 'gris'
  if (revision.califica) return 'verde'
  return revision.estado === 'finalizada' ? 'rojo' : 'naranja'
}
const pestanas = computed(() => {
  const revisiones: Record<ClaveRevision, RevisionCredito | null> = {
    convenio: props.revision,
    otros_bancos: revisionOtrosBancos(props.revision),
  }
  return (Object.keys(revisiones) as ClaveRevision[]).map((clave) => ({
    clave,
    nombre: NOMBRE_REVISION[clave],
    revision: revisiones[clave],
    resultado: textoResultado(revisiones[clave]),
    tono: tono(revisiones[clave]),
  }))
})
const mostrada = computed(() => pestanas.value.find((p) => p.clave === pestana.value)?.revision ?? null)
const ocultas = computed(() =>
  conPestanas.value ? pestanas.value.filter((p) => p.clave !== pestana.value) : []
)

// Se abre la revisión en la que calificó; si fue en las dos o en ninguna, la de bancos convenio
watch(
  () => [props.revision.id, props.revision.calificado_en],
  () => {
    pestana.value = props.revision.calificado_en === 'otros_bancos' ? 'otros_bancos' : 'convenio'
  },
  { immediate: true }
)
</script>

<style scoped lang="scss">
@import './chip-moderno.scss';

.solo-impresion {
  display: none;

  @media print {
    display: block;
  }
}
</style>
