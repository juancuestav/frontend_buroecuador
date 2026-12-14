<template>
  <!-- Grupos de WhatsApp que consultan el motor de crédito y sus integrantes.
       Lista a la izquierda y detalle a la derecha: ver un grupo o registrar
       uno nuevo. Los grupos y sus integrantes salen de WhatsApp (nombre,
       identificador y participantes reales): aquí solo se eligen, se activan o
       desactivan y se bloquea a quien no debe consultar. -->
  <q-dialog :model-value="modelValue" :transition-duration="200" @update:model-value="emit('update:modelValue', $event)" @show="alMostrar">
    <q-card class="dialogo-solido dialogo-grupos column no-wrap">
      <q-card-section class="row items-center q-py-sm encabezado">
        <q-icon name="bi-whatsapp" size="22px" color="positive" class="q-mr-sm" />
        <div class="text-h6">Grupos e integrantes</div>
        <q-space />
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <div class="col row no-wrap cuerpo">
        <!-- Lista de grupos -->
        <div class="lista-grupos column no-wrap">
          <div class="q-pa-sm">
            <q-btn
              color="primary"
              icon="bi-plus-lg"
              label="Nuevo grupo"
              class="full-width"
              :outline="modo !== 'nuevo'"
              :unelevated="modo === 'nuevo'"
              no-caps
              @click="nuevoGrupo"
            />
          </div>
          <q-list class="col scroll">
            <template v-if="cargandoGrupos && !grupos.length">
              <q-item v-for="n in 3" :key="n">
                <q-item-section>
                  <q-skeleton type="text" width="70%" />
                  <q-skeleton type="text" width="40%" />
                </q-item-section>
              </q-item>
            </template>
            <q-item
              v-for="g in grupos"
              :key="g.id ?? 0"
              clickable
              :active="modo !== 'nuevo' && g.id === grupoId"
              active-class="grupo-activo"
              @click="seleccionarGrupo(g.id)"
            >
              <q-item-section>
                <q-item-label class="ellipsis">{{ g.nombre }}</q-item-label>
                <q-item-label caption>
                  {{ (g.integrantes?.length ?? 0) === 1 ? '1 integrante' : `${g.integrantes?.length ?? 0} integrantes` }}
                </q-item-label>
              </q-item-section>
              <q-item-section v-if="!g.activo" side>
                <q-badge color="grey-6" label="Inactivo" />
              </q-item-section>
            </q-item>
          </q-list>
        </div>

        <!-- Detalle -->
        <div class="col scroll q-pa-md detalle">
          <!-- Sin grupos todavía -->
          <div v-if="modo === 'vacio'" class="column items-center text-center q-pa-xl text-grey-8">
            <q-icon name="bi-people" size="48px" class="q-mb-md" color="grey-5" />
            <div class="text-subtitle1 text-bold">Todavía no hay grupos registrados</div>
            <p class="q-mt-sm">
              Registre un grupo de WhatsApp en el que esté el número que responde
              las consultas y luego agregue a las personas que pueden consultar.
            </p>
            <q-btn color="primary" icon="bi-plus-lg" label="Registrar el primer grupo" no-caps unelevated @click="nuevoGrupo" />
          </div>

          <!-- Nuevo grupo -->
          <q-form v-else-if="modo === 'nuevo' && grupo" @submit.prevent="crearGrupo">
            <div class="text-h6">Nuevo grupo</div>
            <p class="text-grey-7 q-mb-md">
              Elija el grupo de WhatsApp: se registra con el nombre que tiene en
              WhatsApp. Después podrá agregar a sus integrantes.
            </p>

            <label class="q-mb-sm block">Grupo de WhatsApp</label>
            <q-select
              :model-value="grupo.jid || null"
              :options="opcionesWhatsapp"
              option-value="jid"
              :option-label="etiquetaGrupoWhatsapp"
              option-disable="registrado"
              :loading="cargandoWhatsapp"
              :placeholder="grupo.jid ? undefined : 'Buscar por nombre del grupo'"
              :hint="grupo.jid ? `Identificador: ${grupo.jid}` : 'Grupos en los que está el número que responde las consultas.'"
              use-input
              input-debounce="0"
              emit-value
              map-options
              clearable
              dense
              outlined
              @filter="filtrarGruposWhatsapp"
              @update:model-value="elegirGrupoWhatsapp"
            >
              <template #option="{ itemProps, opt }">
                <q-item v-bind="itemProps">
                  <q-item-section avatar>
                    <q-icon name="bi-people" :color="opt.registrado ? 'grey-6' : 'positive'" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>{{ etiquetaGrupoWhatsapp(opt) }}</q-item-label>
                    <q-item-label caption>
                      {{ opt.participantes != null ? `${opt.participantes} participantes` : opt.jid }}
                    </q-item-label>
                  </q-item-section>
                  <q-item-section v-if="opt.registrado" side>
                    <q-badge color="grey-6" :label="`Ya registrado: ${opt.nombre_registrado}`" />
                  </q-item-section>
                </q-item>
              </template>
              <template #no-option>
                <q-item>
                  <q-item-section class="text-grey-7">
                    {{ cargandoWhatsapp ? 'Cargando grupos…' : 'No hay grupos con ese nombre.' }}
                  </q-item-section>
                </q-item>
              </template>
              <template #after>
                <q-btn icon="bi-arrow-clockwise" flat round dense :disable="cargandoWhatsapp" @click="cargarGruposWhatsapp(true)">
                  <q-tooltip class="bg-dark">Actualizar la lista de grupos</q-tooltip>
                </q-btn>
              </template>
            </q-select>
            <div v-if="avisoWhatsapp" class="text-caption text-orange-9 q-mt-xs">{{ avisoWhatsapp }}</div>

            <q-toggle v-model="grupo.activo" class="q-mt-md" label="Activo: el número responde las consultas de este grupo" />

            <div class="row justify-end q-gutter-sm q-mt-lg">
              <q-btn label="Cancelar" no-caps flat @click="cancelarNuevo" />
              <q-btn
                type="submit"
                color="primary"
                icon="bi-check-lg"
                label="Crear grupo"
                :disable="!grupo.jid"
                :loading="guardando"
                no-caps
                unelevated
              />
            </div>
          </q-form>

          <!-- Grupo seleccionado -->
          <template v-else-if="grupo?.id">
            <!-- Datos del grupo: nombre e identificador vienen de WhatsApp; aquí
                 solo se activa o desactiva -->
            <div class="row items-start no-wrap">
              <div class="col">
                <div class="row items-center q-gutter-x-sm">
                  <div class="text-h6 ellipsis">{{ grupo.nombre }}</div>
                  <q-badge :color="grupo.activo ? 'positive' : 'grey-6'" :label="grupo.activo ? 'Activo' : 'Inactivo'" />
                </div>
                <div class="text-caption text-grey-7">
                  Grupo de WhatsApp · {{ grupo.jid }}
                  <q-btn icon="bi-copy" size="xs" flat round dense @click="copiar(grupo.jid ?? '')">
                    <q-tooltip class="bg-dark">Copiar identificador</q-tooltip>
                  </q-btn>
                </div>
                <div v-if="!grupo.activo" class="text-caption text-orange-9">
                  Inactivo: el número no responde las consultas de este grupo.
                </div>
              </div>
              <q-toggle
                :model-value="!!grupo.activo"
                :disable="guardando"
                label="Activo"
                left-label
                @update:model-value="cambiarActivo"
              />
            </div>

            <q-separator class="q-my-md" />

            <!-- Integrantes -->
            <div class="row items-center q-mb-sm">
              <div class="text-subtitle1 text-bold">
                Integrantes
                <span class="text-grey-7 text-weight-regular">({{ grupo.integrantes?.length ?? 0 }})</span>
              </div>
              <q-space />
              <!-- Los integrantes salen de los participantes reales del grupo de
                   WhatsApp: no se dan de alta escribiendo un número a mano -->
              <q-btn
                color="primary"
                icon="bi-whatsapp"
                label="Agregar desde el grupo"
                no-caps
                :outline="!sinIntegrantes"
                :unelevated="sinIntegrantes"
                :disable="desdeGrupo"
                @click="abrirDesdeGrupo"
              />
            </div>

            <q-banner v-if="sinIntegrantes && !desdeGrupo && !integrante" dense rounded class="bg-orange-1 text-orange-10 q-mb-md">
              <template #avatar><q-icon name="bi-info-circle" /></template>
              Nadie puede consultar todavía: agregue a las personas del grupo que estarán habilitadas.
            </q-banner>

            <!-- Alta de varios integrantes marcando participantes del grupo en WhatsApp -->
            <transition name="aparecer" @after-enter="enfocar">
              <agregar-desde-grupo
                v-if="desdeGrupo"
                :key="grupo.id"
                class="q-mb-md"
                :grupo-id="grupo.id"
                @cerrar="desdeGrupo = false"
                @agregados="alAgregarDesdeGrupo"
              />
            </transition>

            <!-- Edición de un integrante (nombre, usuario de Buró y bloqueo) -->
            <transition name="aparecer" @after-enter="enfocar">
              <q-form v-if="integrante" class="bloque-edicion q-pa-md q-mb-md" @submit.prevent="guardarIntegrante">
                <div class="text-subtitle1 text-bold q-mb-sm">
                  Editar integrante: {{ nombreOriginalIntegrante }}
                </div>
                <div class="row q-col-gutter-sm">
                  <div class="col-12 col-sm-6">
                    <label class="q-mb-sm block">Nombre</label>
                    <q-input v-model="integrante.nombre" dense outlined />
                  </div>
                  <div class="col-12 col-sm-6">
                    <label class="q-mb-sm block">Celular de WhatsApp</label>
                    <q-input
                      v-model="integrante.numero"
                      placeholder="0991234567 o 593991234567"
                      inputmode="tel"
                      readonly
                      hint="El número viene del grupo de WhatsApp: si cambió de número, agréguelo desde el grupo."
                      dense
                      outlined
                    />
                  </div>
                  <div class="col-12 col-sm-6">
                    <label class="q-mb-sm block">
                      Usuario de Buró (opcional)
                      <q-icon name="bi-info-circle" size="12px">
                        <q-tooltip class="bg-dark" max-width="300px">
                          Para el personal interno: sus consultas le pertenecen en
                          Revisión de créditos.
                        </q-tooltip>
                      </q-icon>
                    </label>
                    <q-select
                      v-model="integrante.user_id"
                      :options="asesores"
                      option-value="id"
                      option-label="nombre"
                      :display-value="integrante.user_id ? undefined : 'Sin usuario'"
                      emit-value
                      map-options
                      clearable
                      dense
                      outlined
                    />
                  </div>
                  <div class="col-12 col-sm-6">
                    <q-toggle
                      v-model="integrante.bloqueado"
                      label="Bloqueado: no puede consultar"
                      color="negative"
                      class="q-mt-lg"
                    />
                  </div>
                  <div v-if="integrante.bloqueado" class="col-12">
                    <label class="q-mb-sm block">Motivo del bloqueo</label>
                    <q-input v-model="integrante.motivo_bloqueo" dense outlined />
                  </div>
                </div>
                <div class="row justify-end q-gutter-sm q-mt-md">
                  <q-btn label="Cancelar" no-caps flat @click="integrante = null" />
                  <q-btn
                    type="submit"
                    color="primary"
                    label="Guardar cambios"
                    :disable="!integrante.nombre?.trim()"
                    :loading="guardando"
                    no-caps
                    unelevated
                  />
                </div>
              </q-form>
            </transition>

            <q-table
              v-if="!sinIntegrantes"
              :rows="grupo.integrantes ?? []"
              :columns="columnas"
              row-key="id"
              :rows-per-page-options="[0]"
              hide-pagination
              flat
              bordered
              dense
            >
              <template #body-cell-numero="{ row }">
                <q-td>{{ formatearNumero(row.numero) }}</q-td>
              </template>
              <template #body-cell-estado="{ row }">
                <q-td>
                  <q-badge :color="row.bloqueado ? 'negative' : 'positive'" :label="row.bloqueado ? 'Bloqueado' : 'Habilitado'" />
                  <div v-if="row.bloqueado && row.motivo_bloqueo" class="text-caption text-grey-7">
                    {{ row.motivo_bloqueo }}
                  </div>
                </q-td>
              </template>
              <template #body-cell-acciones="{ row }">
                <q-td auto-width>
                  <q-btn icon="bi-pencil" flat round dense color="primary" @click="editarIntegrante(row)">
                    <q-tooltip class="bg-dark">Editar o bloquear</q-tooltip>
                  </q-btn>
                </q-td>
              </template>
            </q-table>
          </template>
        </div>
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { copyToClipboard, QTableColumn } from 'quasar'
import { endpoints } from 'config/api'
import { useAsesores } from 'shared/asesores/useAsesores'
import { useNotificaciones } from 'shared/notificaciones'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import {
  formatearNumero,
  GrupoWhatsapp,
  GrupoWhatsappDisponible,
  IntegranteWhatsapp,
} from '../../../domain/ConsultaWhatsapp'
import { consultasWhatsappApi } from '../../../infraestructure/consultasWhatsappApi'
import AgregarDesdeGrupo from './AgregarDesdeGrupo.vue'

defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{
  (e: 'update:modelValue', valor: boolean): void
  // Cambió un grupo: la pestaña recarga su filtro de grupos
  (e: 'guardado'): void
}>()

const { notificarCorrecto, notificarError, notificarInformacion } = useNotificaciones()
const { asesores } = useAsesores(endpoints.revision_creditos_asesores)

const grupos = ref<GrupoWhatsapp[]>([])
const grupoId = ref<number | null>(null)
const grupo = ref<GrupoWhatsapp | null>(null)
const cargandoGrupos = ref(false)
const guardando = ref(false)
// Crear un grupo es un modo propio: no se confunde con editar el seleccionado
const creando = ref(false)

const modo = computed<'vacio' | 'nuevo' | 'grupo' | 'cargando'>(() => {
  if (creando.value) return 'nuevo'
  if (grupo.value?.id) return 'grupo'
  if (cargandoGrupos.value) return 'cargando'
  return 'vacio'
})

const sinIntegrantes = computed(() => !(grupo.value?.integrantes?.length))

const columnas: QTableColumn<IntegranteWhatsapp>[] = [
  { name: 'nombre', field: 'nombre', label: 'Nombre', align: 'left' },
  { name: 'numero', field: 'numero', label: 'Celular', align: 'left' },
  { name: 'usuario', field: (f) => f.usuario ?? '—', label: 'Usuario de Buró', align: 'left' },
  { name: 'estado', field: 'bloqueado', label: 'Estado', align: 'left' },
  { name: 'consultas', field: 'consultas', label: 'Consultas', align: 'right' },
  { name: 'acciones', field: 'id', label: '', align: 'right' },
]

async function cargar(idSeleccionado: number | null = grupoId.value) {
  cargandoGrupos.value = true
  try {
    grupos.value = (await consultasWhatsappApi.grupos()).grupos
    seleccionarGrupo(idSeleccionado ?? grupos.value[0]?.id ?? null)
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudieron cargar los grupos.'))
  } finally {
    cargandoGrupos.value = false
  }
}

function seleccionarGrupo(id: number | null) {
  creando.value = false
  grupoId.value = id
  const elegido = grupos.value.find((g) => g.id === id)
  // Copia: lo editado no cambia la lista hasta guardar
  grupo.value = elegido ? { ...elegido } : null
  integrante.value = null
  desdeGrupo.value = false
}

/**
 * Al terminar de abrirse (no durante la animación): carga los grupos y, en
 * segundo plano, la lista de grupos de WhatsApp, para que "Nuevo grupo" la
 * tenga lista sin esperar.
 */
function alMostrar() {
  cargar()
  if (!gruposWhatsapp.value.length && !cargandoWhatsapp.value) cargarGruposWhatsapp()
}

/**
 * Al terminar de aparecer un formulario o panel: enfoca su primer campo sin
 * desplazar la vista de golpe y, si quedó fuera de la vista, lo acerca suave.
 * (El foco durante la animación hacía saltar el scroll a mitad de camino.)
 */
function enfocar(el: Element) {
  const campo = el.querySelector<HTMLInputElement>('input:not([readonly]):not([disabled])')
  campo?.focus({ preventScroll: true })
  el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}

function copiar(texto: string) {
  copyToClipboard(texto).then(() => notificarInformacion('Identificador copiado.'))
}

/*************************************
 * Nuevo grupo
 *************************************/
function nuevoGrupo() {
  creando.value = true
  grupo.value = { id: null, nombre: '', jid: '', activo: true, integrantes: [] }
  integrante.value = null
  desdeGrupo.value = false
  // Ya se pidió al abrir el diálogo; solo se vuelve a pedir si no llegó
  if (!gruposWhatsapp.value.length && !cargandoWhatsapp.value) cargarGruposWhatsapp()
}

function cancelarNuevo() {
  seleccionarGrupo(grupoId.value ?? grupos.value[0]?.id ?? null)
}

async function crearGrupo() {
  if (!grupo.value) return
  guardando.value = true
  try {
    const { modelo } = await consultasWhatsappApi.guardarGrupo(grupo.value)
    notificarCorrecto('Grupo creado. Ahora agregue a las personas que pueden consultar.')
    emit('guardado')
    await cargar(modelo.id)
    // Siguiente paso natural: dar de alta a los integrantes desde el grupo
    desdeGrupo.value = true
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudo crear el grupo.'))
  } finally {
    guardando.value = false
  }
}

/*************************************
 * Activar o desactivar el grupo (nombre e identificador vienen de WhatsApp)
 *************************************/
async function cambiarActivo(activo: boolean) {
  if (!grupo.value?.id) return
  guardando.value = true
  try {
    await consultasWhatsappApi.guardarGrupo({ ...grupo.value, activo })
    notificarCorrecto(activo ? 'Grupo activado.' : 'Grupo desactivado: el número ya no responde sus consultas.')
    emit('guardado')
    await cargar(grupo.value.id)
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudo cambiar el estado del grupo.'))
  } finally {
    guardando.value = false
  }
}

/*************************************
 * Grupos de WhatsApp para elegir
 *************************************/
const gruposWhatsapp = ref<GrupoWhatsappDisponible[]>([])
const cargandoWhatsapp = ref(false)
const avisoWhatsapp = ref<string | null>(null)
const busqueda = ref('')

const opcionesWhatsapp = computed(() => {
  const texto = busqueda.value.trim().toLowerCase()
  if (!texto) return gruposWhatsapp.value
  return gruposWhatsapp.value.filter((g) => `${g.nombre ?? ''} ${g.jid}`.toLowerCase().includes(texto))
})

function etiquetaGrupoWhatsapp(g: GrupoWhatsappDisponible | string): string {
  if (typeof g === 'string') return g
  return g.nombre || 'Grupo sin nombre'
}

async function cargarGruposWhatsapp(actualizar = false) {
  cargandoWhatsapp.value = true
  avisoWhatsapp.value = null
  try {
    const respuesta = await consultasWhatsappApi.gruposWhatsapp(actualizar)
    gruposWhatsapp.value = respuesta.grupos
    // Algún grupo registrado cambió de nombre en WhatsApp: la lista lo muestra ya
    if (respuesta.renombrados) await cargar()
    if (respuesta.incompleto) {
      avisoWhatsapp.value = 'La lista puede estar incompleta. Actualícela en unos minutos.'
    }
  } catch (error) {
    gruposWhatsapp.value = []
    avisoWhatsapp.value = obtenerMensajeError(error, 'No se pudo obtener la lista de grupos de WhatsApp.')
  } finally {
    cargandoWhatsapp.value = false
  }
}

function filtrarGruposWhatsapp(valor: string, actualizar: (fn: () => void) => void) {
  actualizar(() => (busqueda.value = valor))
}

function elegirGrupoWhatsapp(jid: string | null) {
  if (!grupo.value) return
  const elegido = gruposWhatsapp.value.find((g) => g.jid === jid)
  grupo.value.jid = elegido?.jid ?? ''
  // Se registra con el nombre que tiene en WhatsApp
  grupo.value.nombre = elegido ? etiquetaGrupoWhatsapp(elegido) : ''
}

/*************************************
 * Integrantes
 *************************************/
const integrante = ref<IntegranteWhatsapp | null>(null)
const nombreOriginalIntegrante = ref('')
const desdeGrupo = ref(false)

function abrirDesdeGrupo() {
  integrante.value = null
  desdeGrupo.value = true
}

async function alAgregarDesdeGrupo() {
  desdeGrupo.value = false
  if (grupo.value?.id) await cargar(grupo.value.id)
}

function editarIntegrante(fila: IntegranteWhatsapp) {
  desdeGrupo.value = false
  nombreOriginalIntegrante.value = fila.nombre
  integrante.value = { ...fila }
}

async function guardarIntegrante() {
  if (!grupo.value?.id || !integrante.value?.id) return
  guardando.value = true
  try {
    await consultasWhatsappApi.guardarIntegrante(grupo.value.id, integrante.value)
    notificarCorrecto('Cambios guardados.')
    await cargar(grupo.value.id)
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudo guardar el integrante.'))
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.dialogo-grupos {
  width: 1000px;
  max-width: 95vw;
  /* Alto fijo: al cargar datos o cambiar de grupo el contenido se desplaza
     por dentro y el diálogo no cambia de tamaño (eso cortaba la animación) */
  height: min(720px, 90vh);
  max-height: 90vh;
}

.encabezado {
  border-bottom: 1px solid rgba(128, 128, 128, 0.2);
}

.cuerpo {
  min-height: 0;
}

.lista-grupos {
  width: 260px;
  flex-shrink: 0;
  border-right: 1px solid rgba(128, 128, 128, 0.2);
}

.grupo-activo {
  background: rgba(25, 118, 210, 0.08);
  font-weight: 600;
}

.bloque-edicion {
  border: 1px solid rgba(128, 128, 128, 0.3);
  border-radius: 8px;
}

/* Aparición de formularios y paneles: solo opacidad y un pequeño desplazamiento
   (los resuelve la tarjeta gráfica). Animar la altura recalculaba en cada cuadro
   la posición de la tabla de integrantes y se cortaba en equipos lentos. Al
   cerrar se quitan sin animación, para no recalcular dos veces. */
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

/* Pantallas angostas: la lista de grupos arriba y el detalle debajo */
@media (max-width: 700px) {
  .cuerpo {
    flex-direction: column;
    flex-wrap: nowrap;
  }

  .lista-grupos {
    width: 100%;
    max-height: 180px;
    border-right: none;
    border-bottom: 1px solid rgba(128, 128, 128, 0.2);
  }
}
</style>
