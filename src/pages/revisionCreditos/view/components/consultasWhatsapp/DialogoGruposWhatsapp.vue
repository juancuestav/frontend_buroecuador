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
                <q-item-label v-if="g.tipo === 'validador' || g.reenviar_a_bancos" caption class="text-primary">
                  {{ g.tipo === 'validador' ? `Validador · ${nombreBanco(g.banco)}${g.asesor_integrante_id ? '' : ' · Sin asesor'}` : 'Reenvía a bancos' }}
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
            <selector-grupo-whatsapp
              v-model="grupo.jid"
              :cargar-grupos="consultasWhatsappApi.gruposWhatsapp"
              hint="Grupos en los que está el número que responde las consultas."
              @elegir="grupo.nombre = $event ? nombreGrupoWhatsapp($event) : ''"
              @renombrados="cargar()"
            />

            <label class="q-mb-xs q-mt-md block">Uso del grupo</label>
            <q-option-group
              :model-value="usoDe(grupo)"
              :options="opcionesUso"
              type="radio"
              dense
              @update:model-value="Object.assign(grupo, datosUso($event))"
            />
            <q-toggle
              v-if="grupo.tipo !== 'validador'"
              v-model="grupo.reenviar_a_bancos"
              class="q-mt-sm"
              label="Reenviar a los bancos las cédulas que califican"
            />

            <q-toggle v-model="grupo.activo" class="q-mt-sm" label="Activo: el número responde las consultas de este grupo" />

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

            <!-- Uso del grupo: consulta (con o sin reenvío a bancos) o validador de un banco -->
            <div class="row items-center q-col-gutter-sm q-mt-sm">
              <div class="col-12 col-sm-6">
                <q-select
                  :model-value="usoDe(grupo)"
                  :options="opcionesUso"
                  option-disable="disable"
                  emit-value
                  map-options
                  dense
                  outlined
                  label="Uso del grupo"
                  :disable="guardando"
                  @update:model-value="guardarCambio(datosUso($event), 'Uso del grupo guardado.')"
                />
              </div>
              <div v-if="grupo.tipo !== 'validador'" class="col-12 col-sm-6">
                <q-toggle
                  :model-value="!!grupo.reenviar_a_bancos"
                  :disable="guardando"
                  label="Reenviar a bancos las que califican"
                  @update:model-value="guardarCambio({ reenviar_a_bancos: $event }, $event ? 'Las cédulas que califiquen se reenviarán a los bancos.' : 'Ya no se reenvían cédulas a los bancos.')"
                />
              </div>
            </div>
            <div class="text-caption text-grey-7 q-mt-xs">{{ descripcionUso }}</div>

            <!-- Validador: solo las respuestas de este integrante cuentan -->
            <div v-if="grupo.tipo === 'validador'" class="row items-center q-col-gutter-sm q-mt-sm">
              <div class="col-12 col-sm-6">
                <q-select
                  :model-value="grupo.asesor_integrante_id ?? null"
                  :options="opcionesAsesor"
                  emit-value
                  map-options
                  clearable
                  dense
                  outlined
                  label="Asesor del grupo"
                  :disable="guardando || sinIntegrantes"
                  @update:model-value="guardarCambio({ asesor_integrante_id: $event ?? null }, $event ? 'Asesor del grupo guardado: solo sus respuestas se toman en cuenta.' : 'El grupo quedó sin asesor: no se registran respuestas.')"
                />
              </div>
              <div class="col-12 col-sm-6 text-caption text-grey-7">
                Solo sus respuestas (con "Responder" sobre la cédula) se toman como
                respuesta del banco. Los mensajes de los demás integrantes se ignoran.
              </div>
            </div>
            <q-banner
              v-if="grupo.tipo === 'validador' && !sinIntegrantes && !grupo.asesor_integrante_id"
              dense
              rounded
              class="bg-orange-1 text-orange-10 q-mt-sm"
            >
              <template #avatar><q-icon name="bi-exclamation-triangle" /></template>
              Elija el asesor del grupo: mientras no haya uno, no se registran las respuestas del banco.
            </q-banner>

            <q-separator class="q-my-md" />

            <!-- Integrantes -->
            <div class="row items-center q-mb-sm">
              <div class="text-subtitle1 text-bold">
                {{ grupo.tipo === 'validador' ? 'Asesores del banco' : 'Integrantes' }}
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
              {{ grupo.tipo === 'validador'
                ? 'Nadie puede responder todavía: agregue al asesor del banco desde el grupo.'
                : 'Nadie puede consultar todavía: agregue a las personas del grupo que estarán habilitadas.' }}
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
              <template #body-cell-nombre="{ row }">
                <q-td>
                  {{ row.nombre }}
                  <q-badge
                    v-if="grupo.tipo === 'validador' && row.id === grupo.asesor_integrante_id"
                    color="primary"
                    label="Asesor"
                    class="q-ml-xs"
                  />
                </q-td>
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
import { formatearNumero, GrupoWhatsapp, IntegranteWhatsapp } from '../../../domain/ConsultaWhatsapp'
import { consultasWhatsappApi } from '../../../infraestructure/consultasWhatsappApi'
import { nombreGrupoWhatsapp } from 'shared/whatsapp/gruposWhatsapp'
import SelectorGrupoWhatsapp from 'components/whatsapp/SelectorGrupoWhatsapp.vue'
import { BancoValidador } from 'shared/validacionesBanco/validacionesBanco'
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
// Validador: integrantes que se pueden elegir como asesor del grupo
const opcionesAsesor = computed(() =>
  (grupo.value?.integrantes ?? []).map((i) => ({ value: i.id, label: i.nombre }))
)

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
    const respuesta = await consultasWhatsappApi.grupos()
    grupos.value = respuesta.grupos
    bancos.value = respuesta.bancos ?? []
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
 * segundo plano, pide la lista de WhatsApp: deja lista la de "Nuevo grupo" (se
 * guarda unos minutos) y pone al día los nombres de los grupos registrados.
 */
function alMostrar() {
  cargar()
  consultasWhatsappApi
    .gruposWhatsapp()
    .then((r) => {
      if (r.renombrados) cargar()
    })
    .catch(() => undefined)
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
  grupo.value = { id: null, nombre: '', jid: '', activo: true, tipo: 'consulta', banco: null, reenviar_a_bancos: false, integrantes: [] }
  integrante.value = null
  desdeGrupo.value = false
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
  await guardarCambio({ activo }, activo ? 'Grupo activado.' : 'Grupo desactivado: el número ya no responde sus consultas.')
}

/** Guarda un cambio del grupo seleccionado (estado, uso o reenvío a bancos) */
async function guardarCambio(cambios: Partial<GrupoWhatsapp>, mensaje: string) {
  if (!grupo.value?.id) return
  guardando.value = true
  try {
    await consultasWhatsappApi.guardarGrupo({ ...grupo.value, ...cambios })
    notificarCorrecto(mensaje)
    emit('guardado')
    await cargar(grupo.value.id)
  } catch (error) {
    notificarError(obtenerMensajeError(error, 'No se pudo guardar el cambio del grupo.'))
  } finally {
    guardando.value = false
  }
}

/*************************************
 * Uso del grupo (validador en bancos): consulta, o validador de un banco cuyo
 * asesor responde con "Responder" a las cédulas reenviadas
 *************************************/
const bancos = ref<BancoValidador[]>([])

function nombreBanco(clave: string | null | undefined): string {
  return bancos.value.find((b) => b.clave === clave)?.nombre ?? clave ?? ''
}

function usoDe(g: GrupoWhatsapp): string {
  return g.tipo === 'validador' ? `validador:${g.banco}` : 'consulta'
}

function datosUso(uso: string): Partial<GrupoWhatsapp> {
  return uso === 'consulta'
    ? { tipo: 'consulta', banco: null }
    : { tipo: 'validador', banco: uso.split(':')[1], reenviar_a_bancos: false }
}

/** Un validador por banco: el banco que ya tiene otro grupo no se puede elegir */
const opcionesUso = computed(() => [
  { value: 'consulta', label: 'Consulta: sus integrantes consultan cédulas' },
  ...bancos.value.map((b) => {
    const ocupado = grupos.value.find((g) => g.tipo === 'validador' && g.banco === b.clave && g.id !== grupo.value?.id)
    return {
      value: `validador:${b.clave}`,
      label: `Validador de ${b.nombre}` + (ocupado ? ` (ya es ${ocupado.nombre})` : ''),
      disable: !!ocupado,
    }
  }),
])

const descripcionUso = computed(() => {
  const g = grupo.value
  if (!g) return ''
  if (g.tipo === 'validador') {
    return `Recibe las cédulas que califican en los grupos que reenvían a bancos. Su asesor responde con "Responder" y la respuesta vuelve al grupo de origen y a la columna ${bancos.value.find((b) => b.clave === g.banco)?.columna ?? ''} de Revisión de créditos.`
  }
  return g.reenviar_a_bancos
    ? 'Sus integrantes consultan cédulas; las que califican se reenvían a los grupos validadores de los bancos.'
    : 'Sus integrantes consultan cédulas con el motor de crédito.'
})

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
