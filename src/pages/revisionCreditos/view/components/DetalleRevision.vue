<template>
  <!-- Detalle de una revisión de crédito. Lo usan Revisión de créditos y el
       modal de Créditos en línea. La clase .revision-imprimible activa los
       estilos de impresión (imprimir.scss). -->
  <div class="revision-imprimible q-mt-md">
    <div v-if="mostrarImprimir" class="row justify-end no-imprimir">
      <q-btn
        flat
        no-caps
        color="primary"
        icon="bi-printer"
        label="Imprimir"
        @click="imprimir"
      >
        <q-tooltip class="bg-dark">
          Imprime la revisión o guárdala como PDF
        </q-tooltip>
      </q-btn>
    </div>
    <!-- Reporte PDF: solo con respuesta de Equifax (no se vuelve a consultar) -->
    <generar-reporte
      v-if="mostrarReporte && revision.equifax"
      class="no-imprimir"
      :key="revision.id"
      :revision-id="revision.id"
    />
    <pestanas-revision v-slot="{ revision: mostrada, nombre, otrosBancos }" :revision="revision">
      <resultado-validacion
        :revision="mostrada"
        :nombre="nombre"
        :cargando="cargando"
        @continuar="emit('continuar')"
        @reintentar="emit('reintentar', otrosBancos)"
      >
        <template #despues-calificacion>
          <datos-cliente :cliente="mostrada.cliente" />
        </template>
      </resultado-validacion>
      <!-- Oculto hasta tener una respuesta de Equifax -->
      <datos-crediticios
        v-if="mostrada.equifax"
        :equifax="mostrada.equifax"
        :cliente="mostrada.cliente"
        :relacion="mostrada.relacion_laboral"
        :consultado-at="mostrada.equifax_consultado_at"
        :reutilizada="mostrada.equifax_reutilizada"
        :score-minimo="mostrada.parametros?.score_minimo"
      />
      <relacion-laboral :relacion="mostrada.relacion_laboral" />
    </pestanas-revision>
  </div>
</template>

<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import PestanasRevision from './PestanasRevision.vue'
import ResultadoValidacion from './ResultadoValidacion.vue'
import DatosCliente from './DatosCliente.vue'
import RelacionLaboral from './RelacionLaboral.vue'
import GenerarReporte from './GenerarReporte.vue'
import { RevisionCredito } from '../../domain/RevisionCredito'

// ApexCharts (pesado) solo se descarga cuando la revisión llega a Equifax
const DatosCrediticios = defineAsyncComponent(() => import('./DatosCrediticios.vue'))

withDefaults(
  defineProps<{
    revision: RevisionCredito
    cargando?: boolean
    mostrarImprimir?: boolean
    // El PDF usa los endpoints de Revisión de créditos
    mostrarReporte?: boolean
  }>(),
  { cargando: false, mostrarImprimir: true, mostrarReporte: true }
)

const emit = defineEmits<{
  (e: 'continuar'): void
  // otrosBancos: se reintenta desde Revisión otros bancos
  (e: 'reintentar', otrosBancos: boolean): void
}>()

// Impresión / "Guardar como PDF" (estilos en imprimir.scss)
const imprimir = () => window.print()
</script>
