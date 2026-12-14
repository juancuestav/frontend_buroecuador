<template>
  <!-- Grupo de WhatsApp que recibe los avisos de un uso y su turno de asesores.
       El grupo y los números salen de WhatsApp; los asesores siempre son
       usuarios de Buró y reciben el trabajo uno tras otro, en el orden de la lista. -->
  <q-dialog
    :model-value="modelValue"
    :transition-duration="200"
    @update:model-value="emit('update:modelValue', $event)"
    @show="cargar"
  >
    <q-card class="dialogo-solido dialogo-asignacion column no-wrap">
      <q-card-section class="row items-center no-wrap q-py-sm encabezado">
        <q-icon name="bi-whatsapp" size="22px" color="positive" class="q-mr-sm" />
        <div class="col">
          <div class="text-h6">Turno de asesores</div>
          <div class="text-caption text-grey-7">{{ detalle?.uso.nombre ?? '' }}</div>
        </div>
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section class="col scroll">
        <!-- Cargando: mismo alto aproximado que el contenido -->
        <template v-if="!detalle">
          <q-skeleton type="text" width="40%" class="q-mb-sm" />
          <q-skeleton type="text" width="60%" class="q-mb-lg" />
          <q-skeleton v-for="n in 3" :key="n" type="rect" height="40px" class="q-mb-sm" />
        </template>

        <template v-else>
          <!-- Grupo de WhatsApp -->
          <div class="text-overline text-grey-7">Grupo de WhatsApp</div>

          <div v-if="!grupo" class="bloque q-pa-md">
            <div class="text-subtitle1 text-bold">Registre el grupo que recibe los avisos</div>
            <p class="text-grey-7 q-mb-md">
              {{ detalle.uso.descripcion }} Se registra con el nombre que tiene en
              WhatsApp; después agregue a los asesores del turno.
            </p>
            <selector-grupo-whatsapp
              v-model="jidElegido"
              :cargar-grupos="gruposAsignacionApi.gruposWhatsapp"
              @elegir="nombreElegido = $event ? nombreGrupoWhatsapp($event) : ''"
            />
            <div class="row justify-end q-mt-md">
              <q-btn
                color="primary"
                icon="bi-check-lg"
                label="Registrar grupo"
                :disable="!jidElegido"
                :loading="guardando"
                no-caps
                unelevated
                @click="guardarGrupo({ jid: jidElegido as string, nombre: nombreElegido, activo: true }, 'Grupo registrado. Ahora agregue a los asesores del turno.', true)"
              />
            </div>
          </div>

          <template v-else>
            <div class="row items-start no-wrap">
              <div class="col">
                <div class="row items-center q-gutter-x-sm">
                  <div class="text-subtitle1 text-bold ellipsis">{{ grupo.nombre }}</div>
                  <q-badge :color="grupo.activo ? 'positive' : 'grey-6'" :label="grupo.activo ? 'Activo' : 'Inactivo'" />
                </div>
                <div class="text-caption text-grey-7">
                  {{ grupo.jid }}
                  <q-btn icon="bi-copy" size="xs" flat round dense @click="copiar(grupo.jid)">
                    <q-tooltip class="bg-dark">Copiar identificador</q-tooltip>
                  </q-btn>
                </div>
                <div v-if="!grupo.activo" class="text-caption text-orange-9">
                  Inactivo: los avisos no se envían ni se asignan.
                </div>
              </div>
              <q-btn
                v-if="!cambiandoGrupo"
                icon="bi-arrow-left-right"
                label="Cambiar grupo"
                color="primary"
                no-caps
                flat
                @click="abrirCambioGrupo"
              />
              <q-toggle
                :model-value="grupo.activo"
                :disable="guardando"
                label="Activo"
                left-label
                @update:model-value="guardarGrupo({ activo: $event }, $event ? 'Grupo activado.' : 'Grupo desactivado: sus avisos ya no se envían.')"
              />
            </div>

            <transition name="aparecer">
              <div v-if="cambiandoGrupo" class="bloque q-pa-md q-mt-sm">
                <div class="text-subtitle2 text-bold q-mb-sm">Cambiar por otro grupo de WhatsApp</div>
                <selector-grupo-whatsapp
                  v-model="jidElegido"
                  :cargar-grupos="gruposAsignacionApi.gruposWhatsapp"
                  hint="Los asesores y el turno se conservan."
                  @elegir="nombreElegido = $event ? nombreGrupoWhatsapp($event) : ''"
                />
                <div class="row justify-end q-gutter-sm q-mt-md">
                  <q-btn label="Cancelar" no-caps flat @click="cambiandoGrupo = false" />
                  <q-btn
                    color="primary"
                    label="Cambiar grupo"
                    :disable="!jidElegido"
                    :loading="guardando"
                    no-caps
                    unelevated
                    @click="guardarGrupo({ jid: jidElegido as string, nombre: nombreElegido }, 'Grupo cambiado. Los avisos llegan al nuevo grupo.')"
                  />
                </div>
              </div>
            </transition>

            <q-separator class="q-my-md" />

            <!-- Turno de asesores -->
            <div class="row items-center q-mb-sm">
              <div class="text-overline text-grey-7">
                Turno · {{ enTurno.length === 1 ? '1 asesor recibe trabajo' : `${enTurno.length} asesores reciben trabajo` }}
              </div>
              <q-space />
              <q-btn
                color="primary"
                icon="bi-person-plus"
                label="Agregar desde el grupo"
                no-caps
                :outline="grupo.asesores.length > 0"
                :unelevated="!grupo.asesores.length"
                :disable="agregando"
                @click="agregando = true"
              />
            </div>

            <div v-if="proximo" class="proximo row items-center no-wrap q-pa-sm q-mb-md">
              <q-icon name="bi-arrow-right-circle" size="20px" color="primary" class="q-mr-sm" />
              <div>
                Próximo aviso para <b>{{ proximo.nombre }}</b>
                <span class="text-grey-7"> · luego sigue el orden de la lista</span>
              </div>
            </div>
            <q-banner v-else-if="!agregando" dense rounded class="bg-orange-1 text-orange-10 q-mb-md">
              <template #avatar><q-icon name="bi-info-circle" /></template>
              Nadie recibe trabajo: los avisos no se pueden asignar. Agregue asesores desde el grupo
              o quite la pausa a alguno.
            </q-banner>

            <transition name="aparecer">
              <agregar-asesores-desde-grupo
                v-if="agregando"
                class="q-mb-md"
                :uso="uso"
                :usuarios="usuarios"
                @cerrar="agregando = false"
                @agregados="alAgregar"
              />
            </transition>

            <q-list v-if="grupo.asesores.length" bordered separator class="rounded-borders">
              <q-item v-for="(a, i) in grupo.asesores" :key="a.id" :class="{ 'en-pausa': !a.activo || a.usuario_eliminado }">
                <q-item-section side class="posicion">
                  <div class="text-bold">{{ i + 1 }}</div>
                  <div class="column">
                    <q-btn icon="bi-chevron-up" size="xs" flat round dense :disable="i === 0 || ordenando" @click="mover(i, -1)">
                      <q-tooltip class="bg-dark">Subir en el turno</q-tooltip>
                    </q-btn>
                    <q-btn
                      icon="bi-chevron-down"
                      size="xs"
                      flat
                      round
                      dense
                      :disable="i === grupo.asesores.length - 1 || ordenando"
                      @click="mover(i, 1)"
                    >
                      <q-tooltip class="bg-dark">Bajar en el turno</q-tooltip>
                    </q-btn>
                  </div>
                </q-item-section>
                <q-item-section>
                  <q-item-label class="row items-center q-gutter-x-xs">
                    <span>{{ a.nombre || 'Usuario eliminado' }}</span>
                    <q-badge v-if="a.id === grupo.proximo_asesor_id" color="primary" label="Próximo" />
                    <q-badge v-if="a.usuario_eliminado" color="negative" label="Usuario dado de baja" />
                    <q-badge v-else-if="!a.activo" color="grey-6" label="En pausa" />
                  </q-item-label>
                  <q-item-label caption>{{ formatearNumero(a.numero) }} · CI {{ a.cedula || '—' }}</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <div class="row items-center no-wrap q-gutter-x-sm">
                    <q-toggle
                      :model-value="a.activo"
                      :disable="a.usuario_eliminado"
                      dense
                      @update:model-value="pausar(a, $event)"
                    >
                      <q-tooltip class="bg-dark">
                        {{ a.activo ? 'Recibe trabajo. Apáguelo para pausarlo (vacaciones, permisos…).' : 'En pausa: no recibe trabajo.' }}
                      </q-tooltip>
                    </q-toggle>
                    <q-btn icon="bi-trash" flat round dense color="negative" @click="quitar(a)">
                      <q-tooltip class="bg-dark">Quitar del turno</q-tooltip>
                    </q-btn>
                  </div>
                </q-item-section>
              </q-item>
            </q-list>
          </template>
        </template>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { copyToClipboard } from 'quasar'
import { useNotificaciones } from 'shared/notificaciones'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import { formatearNumero, nombreGrupoWhatsapp } from 'shared/whatsapp/gruposWhatsapp'
import {
  AsesorAsignacion,
  asesoresEnTurno,
  DetalleAsignacion,
  UsoAsignacion,
  UsuarioAsignable,
} from 'shared/gruposAsignacion/GrupoAsignacion'
import { gruposAsignacionApi } from 'shared/gruposAsignacion/gruposAsignacionApi'
import SelectorGrupoWhatsapp from 'components/whatsapp/SelectorGrupoWhatsapp.vue'
import AgregarAsesoresDesdeGrupo from './AgregarAsesoresDesdeGrupo.vue'

const props = defineProps<{ modelValue: boolean; uso: UsoAsignacion }>()
const emit = defineEmits<{
  (e: 'update:modelValue', valor: boolean): void
  // Cambió el grupo o el turno: la tarjeta de la pantalla se actualiza
  (e: 'cambio'): void
}>()

const { notificarCorrecto, notificarError, notificarInformacion, confirmar } = useNotificaciones()

const detalle = ref<DetalleAsignacion | null>(null)
const usuarios = ref<UsuarioAsignable[]>([])
const guardando = ref(false)
const ordenando = ref(false)
const agregando = ref(false)
const cambiandoGrupo = ref(false)
const jidElegido = ref<string | null>(null)
const nombreElegido = ref('')

const grupo = computed(() => detalle.value?.grupo ?? null)
const enTurno = computed(() => (grupo.value ? asesoresEnTurno(grupo.value) : []))
const proximo = computed(() => grupo.value?.asesores.find((a) => a.id === grupo.value?.proximo_asesor_id) ?? null)

/** Al abrir (no durante la animación): el grupo del uso y, una vez, los usuarios */
async function cargar() {
  try {
    detalle.value = await gruposAsignacionApi.obtener(props.uso)
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudo cargar el turno de asesores.'))
  }
  if (!usuarios.value.length) {
    gruposAsignacionApi
      .usuarios()
      .then((r) => (usuarios.value = r.usuarios))
      .catch((error) => notificarError(obtenerMensajeError(error, 'No se pudo cargar la lista de usuarios.')))
  }
}

async function recargar() {
  detalle.value = await gruposAsignacionApi.obtener(props.uso)
  emit('cambio')
}

function copiar(texto: string) {
  copyToClipboard(texto).then(() => notificarInformacion('Identificador copiado.'))
}

function abrirCambioGrupo() {
  jidElegido.value = null
  nombreElegido.value = ''
  agregando.value = false
  cambiandoGrupo.value = true
}

/** Registra el grupo, lo cambia por otro o lo activa/desactiva */
async function guardarGrupo(
  cambios: { jid?: string; nombre?: string; activo?: boolean },
  mensaje: string,
  luegoAgregar = false
) {
  guardando.value = true
  try {
    await gruposAsignacionApi.guardarGrupo(props.uso, cambios)
    notificarCorrecto(mensaje)
    cambiandoGrupo.value = false
    jidElegido.value = null
    await recargar()
    // Siguiente paso natural al registrar: sumar asesores desde el grupo
    if (luegoAgregar) agregando.value = true
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudo guardar el grupo.'))
  } finally {
    guardando.value = false
  }
}

async function alAgregar() {
  agregando.value = false
  await recargar()
}

async function pausar(asesor: AsesorAsignacion, activo: boolean) {
  try {
    const { mensaje } = await gruposAsignacionApi.pausarAsesor(props.uso, asesor.id, activo)
    notificarCorrecto(`${asesor.nombre}: ${mensaje.charAt(0).toLowerCase()}${mensaje.slice(1)}`)
    await recargar()
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudo cambiar el asesor.'))
  }
}

/** Sube o baja un asesor y guarda el orden completo (se ve al instante) */
async function mover(indice: number, direccion: -1 | 1) {
  if (!grupo.value) return
  const lista = [...grupo.value.asesores]
  const destino = indice + direccion
  ;[lista[indice], lista[destino]] = [lista[destino], lista[indice]]
  grupo.value.asesores = lista
  ordenando.value = true
  try {
    await gruposAsignacionApi.ordenar(props.uso, lista.map((a) => a.id))
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudo guardar el orden del turno.'))
  } finally {
    await recargar()
    ordenando.value = false
  }
}

function quitar(asesor: AsesorAsignacion) {
  confirmar(
    `${asesor.nombre || 'Este asesor'} dejará de recibir trabajo de ${detalle.value?.uso.nombre}. ` +
      'Para dejarlo fuera solo unos días, apague su interruptor (pausa).',
    async () => {
      try {
        const { mensaje } = await gruposAsignacionApi.quitarAsesor(props.uso, asesor.id)
        notificarCorrecto(mensaje)
        await recargar()
      } catch (error) {
        notificarError(obtenerMensajeError(error, 'No se pudo quitar el asesor.'))
      }
    }
  )
}
</script>

<style scoped>
.dialogo-asignacion {
  width: 760px;
  max-width: 95vw;
  /* Alto fijo: el diálogo no cambia de tamaño al cargar o al abrir paneles */
  height: min(680px, 90vh);
}

.encabezado {
  border-bottom: 1px solid rgba(128, 128, 128, 0.2);
}

.bloque {
  border: 1px solid rgba(128, 128, 128, 0.3);
  border-radius: 8px;
}

.proximo {
  border-radius: 8px;
  background: rgba(25, 118, 210, 0.08);
}

.posicion {
  flex-direction: row;
  align-items: center;
  gap: 4px;
  min-width: 48px;
}

.en-pausa {
  opacity: 0.6;
}

/* Paneles que aparecen: solo opacidad y un pequeño desplazamiento */
.aparecer-enter-active {
  transition: opacity 0.15s ease-out, transform 0.15s ease-out;
}

.aparecer-enter-from {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .aparecer-enter-active {
    transition: none;
  }
}
</style>
