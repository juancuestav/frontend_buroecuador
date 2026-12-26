<template>
  <!-- Solo en papel: el cliente y las dos revisiones seguidas (convenio y, debajo,
       otros bancos), sin importar qué pestaña esté abierta. Reemplaza a
       ResultadoValidacion, que es la versión de pantalla. -->
  <div class="resumen-impresion">
    <div class="resumen-impresion__meta">
      Revisión #{{ revision.id }} · {{ revision.created_at }}
      <template v-if="revision.canal === 'WhatsApp'"> · Consulta por WhatsApp</template>
      <template v-if="revision.asesor"> · {{ revision.asesor }}</template>
      <template v-if="revision.pertenece_a && revision.pertenece_a_id !== revision.asesor_id">
        · Pertenece a {{ revision.pertenece_a }}
      </template>
    </div>

    <datos-cliente :cliente="revision.cliente" />

    <section v-for="r in revisiones" :key="r.clave" class="bloque">
      <div class="bloque__cabecera row items-center no-wrap">
        <div class="col bloque__nombre">{{ r.nombre }}</div>
        <span class="chip-moderno" :class="`chip-moderno--${r.tono}`">{{ r.resultado }}</span>
      </div>

      <template v-if="r.revision">
        <div v-if="r.revision.parametros?.modificados" class="bloque__texto">
          Parámetros: {{ resumenParametros(r.revision.parametros) }}
          <template v-if="r.revision.revision_base">
            · Con los predeterminados (revisión #{{ r.revision.revision_base.id }}):
            {{ r.revision.revision_base.resultado }}
          </template>
        </div>
        <!-- Solo la conclusión del análisis: el resto repite la tabla -->
        <div v-if="r.revision.analisis" class="bloque__texto">{{ r.revision.analisis.split('\n')[0] }}</div>

        <table class="validaciones">
          <tbody>
            <tr v-for="(v, i) in r.revision.validaciones" :key="v.clave">
              <td class="validaciones__paso">{{ i + 1 }}</td>
              <td class="validaciones__titulo">{{ v.titulo }}</td>
              <td class="validaciones__estado" :class="`validaciones__estado--${ESTADOS_VALIDACION[v.estado].tono}`">
                {{ ESTADOS_VALIDACION[v.estado].texto }}
              </td>
              <td>{{ v.detalle || 'No se llegó a evaluar.' }}</td>
            </tr>
          </tbody>
        </table>

        <div v-for="(a, i) in r.revision.autorizaciones" :key="i" class="bloque__texto">
          {{ textoAutorizacion(a) }}
        </div>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import DatosCliente from './DatosCliente.vue'
import { ESTADOS_VALIDACION, RevisionCredito, textoAutorizacion } from '../../domain/RevisionCredito'
import { resumenParametros } from '../../domain/ParametrosRevision'

defineProps<{
  revision: RevisionCredito
  // revision null: no disponible en esta consulta
  revisiones: {
    clave: string
    nombre: string
    revision: RevisionCredito | null
    resultado: string
    tono: string
  }[]
}>()
</script>

<style scoped lang="scss">
@import './chip-moderno.scss';

.resumen-impresion {
  display: none;
  font-size: 11px;
  line-height: 1.4;

  @media print {
    display: block;
  }

  &__meta {
    margin-bottom: 8px;
    color: #607d8b;
  }
}

.bloque {
  margin-top: 10px;
  border: 1px solid #dfe3e8;
  border-radius: 8px;
  overflow: hidden;
  break-inside: avoid;

  &__cabecera {
    padding: 6px 10px;
    background: #f4f6f9;
  }

  &__nombre {
    font-size: 12.5px;
    font-weight: 700;
  }

  &__texto {
    padding: 5px 10px;
    color: #455a64;
  }
}

.validaciones {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;

  // tbody tr td: los estilos globales de tablas tienen más especificidad
  tbody tr td {
    padding: 4px 10px;
    border: none;
    border-top: 1px solid #edf0f3;
    background: transparent;
    font-size: 11px;
    line-height: 1.35;
    text-align: left;
    vertical-align: top;
    white-space: normal;
  }

  tbody tr td.validaciones__paso {
    width: 28px;
    padding-right: 0;
    color: #90a4ae;
  }

  tbody tr td.validaciones__titulo {
    width: 38%;
    font-weight: 600;
  }

  tbody tr td.validaciones__estado {
    width: 84px;
    font-weight: 700;

    &--verde {
      color: #2e7d32;
    }
    &--rojo {
      color: #d32f2f;
    }
    &--naranja {
      color: #e65100;
    }
    &--gris {
      color: #607d8b;
    }
  }
}
</style>
