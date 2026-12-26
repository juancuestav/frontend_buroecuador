<template>
  <div>
    <div class="bancos">
      <template v-for="banco in OPCIONES" :key="banco.value">
        <div class="bancos__tarjeta">
          <button
            type="button"
            class="opcion-banco full-width"
            :class="{ 'opcion-banco--activa': seleccionado === banco.value }"
            :disabled="!editable || !!bloqueo(banco.value)"
            @click="seleccionado = banco.value"
          >
            <span
              class="opcion-banco__logo"
              :class="`opcion-banco__logo--${banco.value.toLowerCase()}`"
              :style="{ background: LOGOS[banco.value]?.fondo }"
            >
              <img v-if="LOGOS[banco.value]" :src="LOGOS[banco.value]?.imagen" :alt="banco.label" />
              <template v-else>
                <q-icon name="bi-bank" size="32px" />
                <span class="text-bold">{{ banco.label }}</span>
              </template>
            </span>
            <!-- Check relleno: los bi-* se dibujan con Lucide (solo contorno) -->
            <svg
              v-if="seleccionado === banco.value"
              class="opcion-banco__check"
              viewBox="0 0 24 24"
              width="22"
              height="22"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="11" fill="currentColor" />
              <path
                d="m7.5 12.5 3 3 6-6.5"
                fill="none"
                stroke="#fff"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
          <div v-if="bloqueo(banco.value)" class="text-caption text-orange-9 q-mt-xs">
            {{ bloqueo(banco.value) }}
          </div>
        </div>

        <!-- Requisitos del banco seleccionado (etiquetas del cliente, tal cual).
             En móvil van bajo su tarjeta; desde tablet, bajo las tres y a todo
             el ancho. Desplegable CSS (grid 0fr → 1fr): el del banco anterior se
             cierra mientras se abre el nuevo. -->
        <div
          class="bancos__requisitos desplegable"
          :class="{ 'desplegable--abierto': seleccionado === banco.value }"
          :aria-hidden="seleccionado !== banco.value"
        >
          <div class="desplegable__contenido">
            <selector-banco
              v-if="banco.value === 'OTROS'"
              v-model="otroBanco"
              class="selector-otros q-mt-md"
              :opciones="opcionesOtros"
              :disable="!editable || seleccionado !== 'OTROS'"
              label="Elija el banco"
            />
            <div class="requisitos q-mt-md">
              <div class="requisitos__pagare row no-wrap items-start">
                <q-icon
                  name="bi-check-circle-fill"
                  size="18px"
                  class="q-mr-sm q-mt-xs"
                />
                <b>{{ REQUISITOS_BANCOS[banco.value].pagare }}</b>
              </div>
              <div class="requisitos__grupos q-mt-md">
                <div v-for="grupo in REQUISITOS_BANCOS[banco.value].grupos" :key="grupo.titulo">
                  <div class="text-bold q-mb-xs">{{ grupo.titulo }}</div>
                  <ul class="requisitos__lista">
                    <li v-for="item in grupo.items" :key="item">{{ item }}</li>
                  </ul>
                </div>
              </div>
              <div v-if="banco.value === 'OTROS'" class="text-caption text-grey-7 q-mt-md">
                El pagaré y la cédula son obligatorios. En los demás documentos
                puede marcar "No tiene" si no los va a usar.
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
    <div class="text-caption text-grey-7 q-mt-md">
      Según el banco cambian los documentos que se piden. La tasa, el plazo
      máximo y el porcentaje de capacidad de pago son los mismos para
      todos los bancos.
    </div>
    <div
      v-if="cambiaConDocumentos"
      class="text-caption text-orange-9 q-mt-sm row items-center no-wrap"
    >
      <q-icon name="bi-exclamation-triangle" class="q-mr-xs" />
      Al cambiar de banco se quitarán los documentos que el nuevo banco no pide.
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useNotificaciones } from 'shared/notificaciones'
import {
  Banco,
  BancoPrincipal,
  BANCOS_PRINCIPALES,
  OTROS_BANCOS,
  SolicitudCredito,
} from '../../domain/SolicitudCredito'
import { GrupoBanco, REQUISITOS_BANCOS } from '../../domain/requisitosBancos'
import SelectorBanco from './SelectorBanco.vue'
import logoGuayaquil from 'src/assets/bancos/bguayaquil.png'
import logoPichincha from 'src/assets/bancos/bpichincha.png'

// Logo sobre el color de marca de cada banco (el de Guayaquil es el mismo
// magenta del fondo de su imagen, para que el recorte no se note)
// "Otros bancos" no tiene logo: lleva ícono y texto
const LOGOS: Partial<Record<GrupoBanco, { imagen: string; fondo: string }>> = {
  GUAYAQUIL: { imagen: logoGuayaquil, fondo: '#d2006e' },
  PICHINCHA: { imagen: logoPichincha, fondo: '#ffdd00' },
}

const OPCIONES: { value: GrupoBanco; label: string }[] = [
  ...BANCOS_PRINCIPALES,
  { value: 'OTROS', label: 'Otros bancos' },
]

const props = defineProps<{ solicitud: SolicitudCredito; editable: boolean }>()
const { notificarAdvertencia } = useNotificaciones()

const esPrincipal = (banco: Banco): banco is BancoPrincipal =>
  BANCOS_PRINCIPALES.some((b) => b.value === banco)
function grupoDe(banco: Banco | null): GrupoBanco | null {
  if (!banco) return null
  return esPrincipal(banco) ? banco : 'OTROS'
}

// Tarjeta elegida y, con "Otros bancos", el banco del select
const seleccionado = ref<GrupoBanco | null>(grupoDe(props.solicitud.banco))
const otroBanco = ref<Banco | null>(seleccionado.value === 'OTROS' ? props.solicitud.banco : null)
const bancoElegido = computed<Banco | null>(() =>
  seleccionado.value === 'OTROS' ? otroBanco.value : seleccionado.value
)

/** Motivo por el que no se puede elegir: ya tiene una solicitud activa en ese banco */
function bloqueo(valor: Banco | 'OTROS'): string | undefined {
  const otra = props.solicitud.otras_solicitudes.find((s) => s.bloquea && s.banco === valor)
  return otra && `Ya tiene la solicitud #${otra.id} (${otra.estado_texto})`
}
const opcionesOtros = computed(() =>
  OTROS_BANCOS.map((o) => ({ ...o, disable: !!bloqueo(o.value), motivo: bloqueo(o.value) }))
)

// "Otros bancos" pide todos los documentos: al pasar a uno no se quita ninguno
const cambiaConDocumentos = computed(
  () =>
    !!props.solicitud.banco &&
    !!seleccionado.value &&
    seleccionado.value !== 'OTROS' &&
    seleccionado.value !== props.solicitud.banco &&
    props.solicitud.documentos.some((d) => d.tiene_archivo)
)

async function obtenerDatos() {
  if (!bancoElegido.value) {
    notificarAdvertencia(
      seleccionado.value === 'OTROS' ? 'Elija el banco en la lista de "Otros bancos".' : 'Elija el banco.'
    )
    return null
  }
  return { banco: bancoElegido.value }
}

defineExpose({ obtenerDatos })
</script>

<style scoped lang="scss">
// Móvil: cada tarjeta con sus requisitos debajo. Desde tablet: las tres en una
// fila y los requisitos debajo de todas.
.bancos {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  column-gap: 16px;

  // Sin row-gap: los requisitos cerrados también son filas
  &__tarjeta:not(:first-child) {
    margin-top: 16px;
  }

  @media (min-width: 768px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));

    &__tarjeta:not(:first-child) {
      margin-top: 0;
    }

    &__requisitos {
      grid-column: 1 / -1;
      order: 1;
    }
  }
}

.selector-otros {
  max-width: 420px;
}

// Requisitos: se despliegan animando la fila del grid (0fr ↔ 1fr)
.desplegable {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 300ms ease-in-out;

  &--abierto {
    grid-template-rows: 1fr;
  }

  &__contenido {
    min-height: 0;
    overflow: hidden;
  }
}

@media (prefers-reduced-motion: reduce) {
  .desplegable,
  .opcion-banco {
    transition: none;
  }
}

.requisitos {
  padding: 14px 16px;
  border: 1px solid #e6e8eb;
  border-radius: 12px;
  font-size: 0.9rem;

  // El pagaré se enfatiza en todos los bancos
  &__pagare {
    padding: 10px 12px;
    border-radius: 10px;
    // Verde "success" (mismo tono que el callout de éxito de Revisión de créditos)
    color: #2e7d32;
    background: rgba(46, 125, 50, 0.08);
    border: 1px solid rgba(46, 125, 50, 0.3);
  }

  // Uno al lado del otro cuando caben
  &__grupos {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
    gap: 16px 24px;
  }

  &__lista {
    margin: 0;
    padding-left: 20px;

    li {
      line-height: 1.6;
    }
  }
}

.opcion-banco {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 20px;
  border: 2px solid #e0e4e8;
  border-radius: 14px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.2s, background-color 0.2s, box-shadow 0.2s,
    transform 0.2s ease-out;

  &:hover:not(:disabled) {
    border-color: rgba(30, 99, 214, 0.5);
  }

  // Seleccionada: borde, sombra y un poco más pequeña; el fondo sigue blanco
  &--activa {
    border-color: #1e63d6;
    background: #fff;
    box-shadow: 0 10px 24px -12px rgba(30, 99, 214, 0.55);
    transform: scale(0.97);
  }

  &:disabled {
    cursor: default;
    opacity: 0.8;
  }

  // Banda con el color de marca del banco (igual en tema claro y oscuro)
  &__logo {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 110px;
    padding: 14px 20px;
    border-radius: 10px;
    overflow: hidden;

    img {
      max-height: 100%;
      max-width: 100%;
      object-fit: contain;
    }

    // Logo vertical con mucho margen magenta: se agranda y la banda recorta
    // ese margen (el logo ocupa ~la mitad central de la imagen)
    &--guayaquil {
      padding: 0;

      img {
        max-height: none;
        height: 185%;
      }
    }

    // Sin logo: ícono y texto sobre un fondo neutro (colores fijos: la tarjeta
    // elegida es blanca también en tema oscuro)
    &--otros {
      gap: 12px;
      font-size: 1.1rem;
      color: #263238;
      background: #eceff1;
    }

    // Logo horizontal transparente sobre el amarillo
    &--pichincha img {
      max-height: 78%;
    }
  }

  &__check {
    color: #1e63d6;
    position: absolute;
    top: 10px;
    right: 10px;
  }
}
</style>
