<template>
  <q-page class="multibanco-page" padding>
    <!-- Animación al enviar -->
    <q-dialog
      v-model="animacionGeneracion"
      persistent
      transition-show="scale"
      transition-hide="fade"
    >
      <q-card class="multibanco-loader-card glass-layer glass-layer--input q-pa-lg">
        <!-- Orbe animado -->
        <div
          :class="['multibanco-loader-orb q-mx-auto', generacionCompleta && 'is-done']"
        >
          <div class="multibanco-loader-ring multibanco-loader-ring--1"></div>
          <div class="multibanco-loader-ring multibanco-loader-ring--2"></div>
          <div class="multibanco-loader-core">
            <transition name="fade-scale" mode="out-in">
              <q-icon
                v-if="generacionCompleta"
                key="ok"
                name="check"
                color="white"
                size="34px"
              />
              <q-avatar v-else rounded-circle size="38px">
                <img :src="($q.dark.isActive ? logoOscuro : logoClaro) ?? ''" />
              </q-avatar>
            </transition>
          </div>
        </div>

        <!-- Título y mensaje dinámico -->
        <div class="text-center q-mt-md">
          <div class="text-subtitle1 text-bold text-primary">
            {{ generacionCompleta ? '¡Reporte listo!' : 'Generando reporte' }}
          </div>
          <div class="multibanco-loader-message text-body2 text-blue-grey-8">
            <transition name="msg-slide" mode="out-in">
              <span :key="mensajeActual">{{ mensajeActual }}</span>
            </transition>
          </div>
        </div>

        <!-- Progreso -->
        <div class="q-mt-md">
          <div class="row items-center justify-between q-mb-xs">
            <span class="text-caption text-blue-grey-6">
              {{ Math.round(progresoGeneracion) }}%
            </span>
            <span class="text-caption text-blue-grey-6">
              <q-icon name="schedule" size="14px" class="q-mr-xs" />
              {{ tiempoTranscurrido }}
            </span>
          </div>
          <q-linear-progress
            :value="progresoGeneracion / 100"
            :color="generacionCompleta ? 'positive' : 'primary'"
            size="8px"
            rounded
            stripe
            animation-speed="400"
            class="multibanco-loader-progress"
          />
        </div>

        <!-- Pasos -->
        <q-list dense class="q-mt-md multibanco-loader-steps">
          <q-item
            v-for="(paso, index) in pasosGeneracion"
            :key="paso.label"
            :class="[
              'multibanco-loader-step',
              index < pasoActual && 'is-done',
              index === pasoActual && 'is-active',
            ]"
          >
            <q-item-section avatar class="multibanco-loader-step__icon">
              <q-icon
                v-if="index < pasoActual"
                name="check_circle"
                color="positive"
                size="20px"
              />
              <q-spinner-dots
                v-else-if="index === pasoActual"
                color="primary"
                size="20px"
              />
              <q-icon
                v-else
                :name="paso.icon"
                color="blue-grey-4"
                size="20px"
              />
            </q-item-section>
            <q-item-section>{{ paso.label }}</q-item-section>
          </q-item>
        </q-list>

        <!-- Aviso de demora -->
        <transition name="fade-scale">
          <div
            v-if="demoraLarga && !generacionCompleta"
            class="multibanco-loader-hint row no-wrap items-center q-mt-md q-pa-sm"
          >
            <q-icon name="info" color="primary" size="18px" class="q-mr-sm" />
            <span class="text-caption text-blue-grey-8">
              Está tardando un poco más de lo habitual. Seguimos trabajando, no
              cierre ni recargue la página.
            </span>
          </div>
        </transition>
      </q-card>
    </q-dialog>

    <div class="row q-col-gutter-md">
      <!-- Panel formulario -->
      <div class="col-12 col-md-3 col-lg-3">
        <q-card class="multibanco-fordm-card glass-layer glass-layer--actions">
          <q-card-section class="q-pb-sm">
            <div class="row items-center q-gutter-sm">
              <q-avatar rounded size="38px" class="q-mr-sm">
                <img :src="($q.dark.isActive ? logoOscuro : logoClaro) ?? ''" />
              </q-avatar>
              <div>
                <div class="text-subtitle1 text-bold text-primary">
                  Reportes Multibanco
                </div>
                <div class="text-caption text-blue-grey-4">
                  Consulta y generación de reportes
                </div>
              </div>
            </div>
          </q-card-section>

          <q-separator color="grey-4" />

          <q-card-section class="glass-layer glass-layer--inputs">
            <q-form @submit.prevent="enviarReporte">
              <div class="row q-col-gutter-sm">
                <div class="col-12">
                  <div class="q-mb-xs">Tipo de identificación</div>
                  <q-select
                    v-model="tipoIdentificacion"
                    :options="buscarPorOptionsIdentificacion"
                    option-value="value"
                    option-label="label"
                    map-options
                    emit-value
                    dense
                    outlined
                  />
                </div>

                <div class="col-12">
                  <div class="q-mb-xs">{{ identificacionLabel }}</div>
                  <q-input
                    v-model="identificacion"
                    :mask="
                      tipoIdentificacion === 'ruc'
                        ? '#############'
                        : '##########'
                    "
                    outlined
                    inputmode="numeric"
                    dense
                    clearable
                    clear-icon="close"
                  />
                </div>

                <div class="col-12">
                  <div class="q-mb-xs">Tipo de reporte</div>
                  <q-select
                    v-model="tipoReporte"
                    :options="tipoReporteOptions"
                    option-value="value"
                    option-label="label"
                    dense
                    outlined
                    emit-value
                    map-options
                  />
                </div>

                <div v-if="tipoIdentificacion === 'cedula'" class="col-12">
                  <div class="q-mb-xs row items-center">
                    <span>Información personal</span>
                    <q-badge
                      color="blue-grey-7"
                      label="opcional"
                      class="q-ml-xs"
                    />
                    <q-badge
                      v-if="infoPersonalLista"
                      color="positive"
                      class="q-ml-xs file-ready-badge"
                    >
                      <q-icon name="check_circle" size="12px" class="q-mr-xs" />
                      Listo
                    </q-badge>
                  </div>
                  <div
                    :class="[
                      'file-field-wrapper',
                      cargandoInfoPersonal && 'file-field--loading',
                      infoPersonalLista && 'file-field--ready',
                    ]"
                  >
                    <q-file
                      v-model="informacionPersonal"
                      accept=".pdf"
                      label="Seleccionar PDF"
                      outlined
                      dense
                      counter
                      hide-upload
                      :disable="cargandoInfoPersonal"
                    >
                      <template #prepend>
                        <q-icon
                          name="picture_as_pdf"
                          :color="
                            infoPersonalLista ? 'positive' : 'blue-grey-4'
                          "
                        />
                      </template>
                      <template #append>
                        <transition name="fade-scale">
                          <q-spinner-dots
                            v-if="cargandoInfoPersonal"
                            color="blue-grey"
                            size="18px"
                          />
                          <div
                            v-else-if="infoPersonalLista"
                            class="row items-center no-wrap q-gutter-xs"
                          >
                            <q-icon
                              name="check_circle"
                              color="positive"
                              size="20px"
                              class="file-check-icon"
                            />
                            <q-btn
                              flat
                              round
                              dense
                              icon="close"
                              color="negative"
                              size="xs"
                              class="file-remove-btn"
                              @click.stop="limpiarInfoPersonal"
                            >
                              <q-tooltip>Quitar archivo</q-tooltip>
                            </q-btn>
                          </div>
                        </transition>
                      </template>
                    </q-file>
                  </div>
                </div>

                <div class="col-12">
                  <div class="q-mb-xs row items-center">
                    <span>Categoría</span>
                    <q-badge color="red-8" label="requerido" class="q-ml-xs" />
                  </div>
                  <q-select
                    v-model="categoria"
                    :options="categoriaOptions"
                    option-value="value"
                    option-label="label"
                    emit-value
                    map-options
                    placeholder="Seleccione"
                    dense
                    outlined
                  />
                </div>

                <div v-if="categoria === 'otro'" class="col-12">
                  <div class="q-mb-xs row items-center">
                    <span>Motivo</span>
                    <q-badge color="red-8" label="requerido" class="q-ml-xs" />
                  </div>
                  <q-input
                    v-model="motivo"
                    type="textarea"
                    autogrow
                    maxlength="255"
                    counter
                    placeholder="Describa el motivo de la consulta"
                    outlined
                    dense
                  />
                </div>

                <div v-if="mostrarCampoCodigo" class="col-12">
                  <div class="q-mb-xs row items-center">
                    <span>Código de verificación</span>
                    <q-badge color="red-8" label="requerido" class="q-ml-xs" />
                  </div>
                  <q-input
                    v-model="codigoVerificacion"
                    type="password"
                    autocomplete="one-time-code"
                    maxlength="20"
                    outlined
                    dense
                  >
                    <template #prepend>
                      <q-icon name="bi-shield-lock" size="18px" />
                    </template>
                  </q-input>
                </div>

                <!-- Paga aunque haya una consulta guardada: solo con permiso -->
                <div v-if="puedeForzar" class="col-12">
                  <q-checkbox
                    v-model="forzarEquifax"
                    label="Forzar nueva consulta a Equifax"
                    :disable="cargandoEnvio"
                    dense
                  >
                    <q-tooltip class="bg-dark" max-width="300px">
                      Sin marcar, el reporte usa la consulta guardada de la
                      identificación, sin costo. Solo se paga si nunca se
                      consultó.
                    </q-tooltip>
                  </q-checkbox>
                </div>

                <div class="col-12 q-mt-md">
                  <q-btn
                    type="submit"
                    class="full-width"
                    color="primary"
                    no-caps
                    unelevated
                    :disable="cargandoEnvio"
                    rounded
                  >
                    Generar Reporte
                  </q-btn>
                </div>
              </div>
            </q-form>
          </q-card-section>
        </q-card>
      </div>

      <!-- Panel resultados -->
      <div class="col-12 col-md-9 col-lg-9">
        <q-card class="glass-layer glass-layer--actions">
          <q-card-section class="q-pb-sm">
            <div class="multibanco-header">
              <div class="multibanco-header__titulo">
                <q-avatar
                  color="positive"
                  text-color="white"
                  icon="manage_search"
                  size="36px"
                />
                <div class="multibanco-header__texto">
                  <div class="text-subtitle1 text-bold text-positive">
                    Reportes generados
                  </div>
                  <div class="text-caption text-blue-grey-4">
                    Busca por identificación, celular, nombre o fecha
                  </div>
                </div>
              </div>

              <!-- Contador de reportes del asesor -->
              <div class="multibanco-header__acciones">
                <div class="multibanco-contador row items-center no-wrap">
                  <q-icon
                    name="bi-file-earmark-check"
                    color="positive"
                    size="20px"
                    class="q-mr-sm"
                  />
                  <div>
                    <div class="multibanco-contador__label">Generados hoy</div>
                    <div class="multibanco-contador__valor">
                      <q-spinner-dots
                        v-if="conteoPropio === null"
                        size="16px"
                        color="positive"
                      />
                      <template v-else>{{ conteoPropio }}</template>
                    </div>
                  </div>
                </div>
                <q-btn
                  v-if="puedeVerConteoAsesores"
                  icon="groups"
                  label="Por asesor"
                  color="positive"
                  outline
                  dense
                  no-caps
                  class="q-px-sm"
                  @click="abrirConteoAsesores"
                />
              </div>
            </div>
          </q-card-section>

          <q-separator color="grey-4" />

          <q-card-section class="glass-layer glass-layer--inputs">
            <q-form @submit.prevent="buscarReportes">
              <div class="row q-col-gutter-sm items-end">
                <div class="col-12 col-sm-6 col-md-4">
                  <div class="q-mb-xs">Identificación</div>
                  <q-input
                    v-model="filtros.identificacion"
                    mask="#############"
                    inputmode="numeric"
                    placeholder="Cédula o RUC"
                    outlined
                    dense
                    color="green"
                    clearable
                  />
                </div>

                <div class="col-12 col-sm-6 col-md-4">
                  <div class="q-mb-xs">Celular</div>
                  <q-input
                    v-model="filtros.celular"
                    mask="###############"
                    inputmode="tel"
                    placeholder="Ej. 0999999999"
                    outlined
                    dense
                    color="green"
                    clearable
                  />
                </div>

                <div class="col-12 col-md-4">
                  <div class="q-mb-xs">Nombre / Empresa</div>
                  <q-input
                    v-model="filtros.nombre"
                    placeholder="Ej. Juan Pérez"
                    outlined
                    dense
                    color="green"
                    clearable
                  />
                </div>

                <div
                  v-for="campo in camposFecha"
                  :key="campo.clave"
                  class="col-6 col-md-3"
                >
                  <div class="q-mb-xs">{{ campo.label }}</div>
                  <q-input
                    v-model="filtros[campo.clave]"
                    mask="####-##-##"
                    placeholder="AAAA-MM-DD"
                    outlined
                    dense
                    color="green"
                    clearable
                  >
                    <template #append>
                      <q-icon name="event" class="cursor-pointer">
                        <q-popup-proxy
                          cover
                          transition-show="scale"
                          transition-hide="scale"
                        >
                          <q-date
                            v-model="filtros[campo.clave]"
                            mask="YYYY-MM-DD"
                            color="green"
                          >
                            <div class="row justify-end">
                              <q-btn
                                v-close-popup
                                label="Cerrar"
                                color="green"
                                flat
                                no-caps
                              />
                            </div>
                          </q-date>
                        </q-popup-proxy>
                      </q-icon>
                    </template>
                  </q-input>
                </div>

                <div class="col-12 col-md-6 row justify-end q-gutter-sm">
                  <q-btn
                    label="Limpiar"
                    icon="filter_alt_off"
                    color="blue-grey"
                    flat
                    no-caps
                    :disable="cargandoBusqueda"
                    @click="limpiarFiltros"
                  />
                  <q-btn
                    type="submit"
                    label="Buscar"
                    icon="search"
                    color="green"
                    unelevated
                    no-caps
                    :loading="cargandoBusqueda"
                  />
                </div>
              </div>
            </q-form>
          </q-card-section>

          <q-separator color="grey-4" />

          <q-card-section>
            <q-table
              v-if="reportesGenerados.length"
              :rows="reportesGenerados"
              :columns="columnasReporte"
              row-key="id"
              dense
              :loading="cargandoBusqueda"
              :rows-per-page-options="[0]"
              :pagination="{ rowsPerPage: 0 }"
              hide-bottom
              class="multibanco-table"
            >
              <template v-slot:body-cell-acciones="props">
                <q-td :props="props" class="q-gutter-xs">
                  <q-btn
                    icon="visibility"
                    color="cyan"
                    size="sm"
                    label="PDF"
                    outline
                    dense
                    no-caps
                    class="q-px-sm"
                    @click="abrirVisorPdf(props.row.id)"
                  >
                    <q-tooltip>Ver PDF</q-tooltip>
                  </q-btn>
                  <q-btn
                    icon="download"
                    color="primary"
                    size="sm"
                    label="Descargar"
                    outline
                    dense
                    no-caps
                    class="q-px-sm"
                    @click="descargarPdf(props.row)"
                  >
                    <q-tooltip>Descargar PDF</q-tooltip>
                  </q-btn>
                  <q-btn
                    icon="bi-whatsapp"
                    color="green"
                    size="sm"
                    label="WA"
                    outline
                    dense
                    no-caps
                    class="q-px-sm"
                    @click="enviarWebhookN8n(props.row)"
                  >
                    <q-tooltip>Enviar al WhatsApp del cliente</q-tooltip>
                  </q-btn>
                </q-td>
              </template>
            </q-table>

            <div
              v-else-if="!cargandoBusqueda"
              class="multibanco-empty-state text-center q-py-xl"
            >
              <q-icon name="search_off" size="48px" color="blue-grey-6" />
              <div class="text-body2 text-blue-grey-5 q-mt-sm">
                Sin resultados. Usa el buscador para encontrar reportes
                generados.
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Conteo de reportes por asesor -->
    <q-dialog v-model="mostrarConteoAsesores">
      <q-card class="multibanco-conteo-card q-pa-md">
        <div class="row items-center q-mb-md">
          <div class="text-subtitle1 text-bold col">Reportes por asesor</div>
          <q-btn icon="close" flat round dense v-close-popup />
        </div>

        <q-input
          v-model="fechaConteo"
          mask="####-##-##"
          label="Fecha"
          outlined
          dense
          class="q-mb-md"
          @update:model-value="consultarConteoAsesores"
        >
          <template #append>
            <q-icon name="event" class="cursor-pointer">
              <q-popup-proxy cover>
                <q-date
                  v-model="fechaConteo"
                  mask="YYYY-MM-DD"
                  @update:model-value="consultarConteoAsesores"
                />
              </q-popup-proxy>
            </q-icon>
          </template>
        </q-input>

        <q-table
          :rows="conteoAsesores"
          :columns="columnasConteo"
          :loading="cargandoConteo"
          row-key="user_id"
          dense
          flat
          hide-bottom
          :rows-per-page-options="[0]"
          :pagination="{ rowsPerPage: 0 }"
          no-data-label="Ningún asesor generó reportes en esta fecha."
        >
          <template #bottom-row>
            <q-tr v-if="conteoAsesores.length">
              <q-td class="text-bold">Total</q-td>
              <q-td class="text-right text-bold">{{
                totalConteoAsesores
              }}</q-td>
            </q-tr>
          </template>
        </q-table>
      </q-card>
    </q-dialog>

    <!-- Visor PDF -->
    <q-dialog
      v-model="mostrarVisorPdf"
      maximized
      transition-show="slide-up"
      transition-hide="slide-down"
    >
      <q-card class="column bg-grey-10">
        <q-bar class="bg-grey-9 text-white">
          <q-icon name="picture_as_pdf" color="red-4" class="q-mr-sm" />
          <div class="text-subtitle2">Visor de Reporte</div>
          <q-space />
          <q-btn dense flat icon="close" v-close-popup>
            <q-tooltip class="bg-grey-8 text-white">Cerrar</q-tooltip>
          </q-btn>
        </q-bar>
        <q-card-section class="col q-pa-none">
          <iframe
            v-if="urlPdfActual"
            :src="urlPdfActual"
            class="full-width full-height"
            style="border: none"
          ></iframe>
          <div v-else class="flex flex-center full-height">
            <q-spinner-rings color="cyan" size="4em" />
          </div>
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useQuasar } from 'quasar'
import { useRoute } from 'vue-router'
import { AxiosHttpRepository } from 'shared/http/infraestructure/AxiosHttpRepository'
import { useNotificaciones } from 'shared/notificaciones'
import { useRangoFechas } from 'shared/filtros/useRangoFechas'
import { useForzarEquifax } from 'shared/equifax/useForzarEquifax'
import { formatearFechaBarra } from 'pages/revisionCreditos/domain/formato'
import { useAuthenticationStore } from 'stores/authentication'
import { useConfiguracionGeneralStore } from 'stores/configuracion_general'
import { endpoints } from 'config/api'

interface ReporteGenerado {
  id: number
  nombre: string
  identificacion: string
  tipoReporte: string
  fecha: string
  fecha_generado?: string
  ruta_archivo: string // Agregado para almacenar la ruta
  telefono_cliente: string
}

interface ConteoAsesor {
  user_id: number | null
  asesor: string
  total: number
}

type FiltrosBusqueda = {
  identificacion: string
  celular: string
  nombre: string
  fecha_desde: string
  fecha_hasta: string
}

// Fecha de hoy (YYYY-MM-DD) en la zona horaria del negocio
const hoy = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil' }).format(
    new Date()
  )

const $q = useQuasar()
const route = useRoute()
const { notificarCorrecto, notificarError, notificarAdvertencia } =
  useNotificaciones()
const { rangoValido } = useRangoFechas()
const axios = AxiosHttpRepository.getInstance()
const authenticationStore = useAuthenticationStore()
const configuracionGeneralStore = useConfiguracionGeneralStore()

// Estados del Formulario
const tipoIdentificacion = ref<'cedula' | 'ruc'>('cedula')
const identificacion = ref('')
const tipoReporte = ref('normal')
const ws = ref('')
const compraId = ref('')
const informacionPersonal = ref<File | null>(null)
const categoria = ref<string | null>(null)
const motivo = ref('')
const codigoVerificacion = ref('')
// Se muestra si el backend lo exige aunque la configuración cargada diga lo contrario
const forzarCampoCodigo = ref(false)
const { puedeForzar, confirmarForzar } = useForzarEquifax()
const forzarEquifax = ref(false)
const cargandoEnvio = ref(false)
const animacionGeneracion = ref(false)

// Estados de la animación de generación
const pasosGeneracion = [
  { label: 'Validando datos', icon: 'fact_check' },
  { label: 'Consultando información crediticia', icon: 'travel_explore' },
  { label: 'Analizando historial crediticio', icon: 'analytics' },
  { label: 'Calculando indicadores de riesgo', icon: 'insights' },
  { label: 'Redactando y generando el PDF', icon: 'picture_as_pdf' },
]

// Mensajes que rotan por paso para que se vea actividad continua
const mensajesPorPaso = [
  ['Verificando la identificación...', 'Preparando la solicitud...'],
  [
    'Buscando registros del cliente...',
    'Revisando operaciones vigentes y vencidas...',
    'Recopilando datos de las entidades...',
  ],
  [
    'Leyendo el historial de pagos...',
    'Detectando patrones de comportamiento...',
    'Comparando con perfiles similares...',
  ],
  [
    'Calculando el score crediticio...',
    'Evaluando nivel de endeudamiento...',
    'Ponderando alertas y riesgos...',
  ],
  [
    'Redactando conclusiones y recomendaciones...',
    'Dando formato al documento...',
    'Últimos retoques al PDF...',
  ],
]

const DURACION_PASO_MS = 9000
const ROTACION_MENSAJE_MS = 3200

const pasoActual = ref(0)
const indiceMensaje = ref(0)
const progresoGeneracion = ref(0)
const segundosTranscurridos = ref(0)
const generacionCompleta = ref(false)
let temporizadoresGeneracion: ReturnType<typeof setInterval>[] = []

const mensajeActual = computed(() => {
  if (generacionCompleta.value) return 'Mostrando el reporte generado...'
  const mensajes = mensajesPorPaso[pasoActual.value]
  return mensajes[indiceMensaje.value % mensajes.length]
})

const tiempoTranscurrido = computed(() => {
  const min = Math.floor(segundosTranscurridos.value / 60)
  const seg = segundosTranscurridos.value % 60
  return `${min}:${seg.toString().padStart(2, '0')}`
})

const demoraLarga = computed(() => segundosTranscurridos.value >= 60)

// Estados de carga de archivos
const cargandoInfoPersonal = ref(false)
const infoPersonalLista = ref(false)

// Estados de Búsqueda
const filtrosVacios = (): FiltrosBusqueda => ({
  identificacion: '',
  celular: '',
  nombre: '',
  fecha_desde: '',
  fecha_hasta: '',
})
const filtros = reactive<FiltrosBusqueda>(filtrosVacios())
const camposFecha: { clave: 'fecha_desde' | 'fecha_hasta'; label: string }[] = [
  { clave: 'fecha_desde', label: 'Fecha desde' },
  { clave: 'fecha_hasta', label: 'Fecha hasta' },
]
const cargandoBusqueda = ref(false)
const reportesGenerados = ref<ReporteGenerado[]>([])

// Estados del Visor PDF
const mostrarVisorPdf = ref(false)
const urlPdfActual = ref<string | null>(null)

// Estados del contador de reportes
const conteoPropio = ref<number | null>(null)
const mostrarConteoAsesores = ref(false)
const fechaConteo = ref(hoy())
const conteoAsesores = ref<ConteoAsesor[]>([])
const cargandoConteo = ref(false)
const columnasConteo: Array<{
  name: string
  label: string
  field: string
  align: 'left' | 'right'
}> = [
  { name: 'asesor', label: 'Asesor', field: 'asesor', align: 'left' },
  { name: 'total', label: 'Reportes', field: 'total', align: 'right' },
]

const puedeVerConteoAsesores = computed(() =>
  authenticationStore.can('ver.conteo_reportes_asesores')
)
const totalConteoAsesores = computed(() =>
  conteoAsesores.value.reduce((total, fila) => total + fila.total, 0)
)

const mostrarCampoCodigo = computed(
  () =>
    forzarCampoCodigo.value ||
    (configuracionGeneralStore.configuracion?.requiere_codigo_verificacion ??
      true)
)

// Opciones
const buscarPorOptionsIdentificacion = [
  { label: 'Cédula', value: 'cedula' },
  { label: 'RUC', value: 'ruc' },
]

const categoriaOptions = [
  { label: 'Compra de reporte', value: 'compra_reporte' },
  { label: 'Revisión de crédito', value: 'revision_credito' },
  { label: 'Otro', value: 'otro' },
]

const tipoReporteOptions = computed(() => {
  if (tipoIdentificacion.value === 'ruc') {
    return [{ label: 'Empresa', value: 'empresa' }]
  }
  return [
    { label: 'Normal', value: 'normal' },
    { label: 'Gold', value: 'gold' },
    { label: 'Premium', value: 'premium' },
  ]
})

const identificacionLabel = computed(() =>
  tipoIdentificacion.value === 'ruc'
    ? 'Ingrese RUC de la empresa'
    : 'Ingrese cédula de la persona'
)

// Configuración de Tabla
const columnasReporte: Array<{
  name: string
  label: string
  field: string | ((row: any) => any)
  align: 'left' | 'center' | 'right'
}> = [
  { name: 'nombre', label: 'Nombre / Empresa', field: 'nombre', align: 'left' },
  {
    name: 'identificacion',
    label: 'Identificación',
    field: 'identificacion',
    align: 'left',
  },
  { name: 'tipoReporte', label: 'Tipo', field: 'tipoReporte', align: 'left' },
  { name: 'fecha', label: 'Fecha generado', field: 'fecha', align: 'left' },
  {
    name: 'enviado_wa',
    label: 'Enviado por WhatsApp',
    field: 'enviado_wa',
    align: 'left',
  },
  {
    name: 'telefono_cliente',
    label: 'Reporte enviado a',
    field: 'telefono_cliente',
    align: 'left',
  },
  {
    name: 'fecha_envio_wa',
    label: 'Fecha envío WA',
    field: 'fecha_envio_wa',
    align: 'left',
  },
  { name: 'acciones', label: 'Acciones', field: 'acciones', align: 'center' }, // Movido al centro por estética
]

// Observadores
watch(tipoIdentificacion, (value) => {
  if (value === 'ruc') {
    tipoReporte.value = 'empresa'
  } else if (tipoReporte.value === 'empresa') {
    tipoReporte.value = 'normal'
  }
})

watch(informacionPersonal, (nuevo) => {
  if (nuevo) {
    infoPersonalLista.value = false
    cargandoInfoPersonal.value = true
    setTimeout(() => {
      cargandoInfoPersonal.value = false
      infoPersonalLista.value = true
    }, 800)
  } else {
    cargandoInfoPersonal.value = false
    infoPersonalLista.value = false
  }
})

onMounted(() => {
  const {
    identificacion: identificacionQuery,
    tipo: tipoQuery,
    ws: wsQuery,
    compra_id: compraIdQuery,
  } = route.query

  let esRuc = typeof tipoQuery === 'string' && tipoQuery.trim() === 'empresa'

  if (typeof identificacionQuery === 'string' && identificacionQuery.trim()) {
    let identificacionValor = identificacionQuery.trim()

    if (identificacionValor.length === 13) {
      esRuc = true
    } else if (esRuc && identificacionValor.length === 10) {
      identificacionValor += '001'
    }

    tipoIdentificacion.value = esRuc ? 'ruc' : 'cedula'
    identificacion.value = identificacionValor
  }

  if (esRuc) {
    tipoReporte.value = 'empresa'
  } else if (typeof tipoQuery === 'string' && tipoQuery.trim()) {
    tipoReporte.value = tipoQuery.trim()
  }

  if (typeof wsQuery === 'string') {
    ws.value = wsQuery
  }

  if (typeof compraIdQuery === 'string') {
    compraId.value = compraIdQuery
  }

  // Refresca la configuración por si cambió el requisito del código
  configuracionGeneralStore.consultarConfiguracion()
  consultarConteoPropio()
})

// --- MÉTODOS ---

function detenerAnimacionGeneracion() {
  temporizadoresGeneracion.forEach(clearInterval)
  temporizadoresGeneracion = []
}

function iniciarAnimacionGeneracion() {
  detenerAnimacionGeneracion()
  pasoActual.value = 0
  indiceMensaje.value = 0
  progresoGeneracion.value = 0
  segundosTranscurridos.value = 0
  generacionCompleta.value = false
  animacionGeneracion.value = true

  temporizadoresGeneracion.push(
    setInterval(() => segundosTranscurridos.value++, 1000),
    setInterval(() => indiceMensaje.value++, ROTACION_MENSAJE_MS),
    setInterval(() => {
      // El último paso se queda activo hasta que responda el servidor
      if (pasoActual.value < pasosGeneracion.length - 1) {
        pasoActual.value++
        indiceMensaje.value = 0
      }
    }, DURACION_PASO_MS),
    // Avance asintótico: se acerca a 95% sin llegar nunca a completarse
    setInterval(() => {
      progresoGeneracion.value += (95 - progresoGeneracion.value) * 0.03
    }, 400)
  )
}

async function finalizarAnimacionGeneracion(exito: boolean) {
  detenerAnimacionGeneracion()
  if (exito) {
    pasoActual.value = pasosGeneracion.length
    progresoGeneracion.value = 100
    generacionCompleta.value = true
    await new Promise((resolve) => setTimeout(resolve, 1200))
  }
  animacionGeneracion.value = false
}

onBeforeUnmount(detenerAnimacionGeneracion)

function limpiarInfoPersonal() {
  informacionPersonal.value = null
  // Los watchers se encargan de resetear cargandoInfoPersonal e infoPersonalLista
}

function validarFormulario() {
  if (!identificacion.value.trim()) {
    notificarAdvertencia(`Falta llenar: ${identificacionLabel.value}.`)
    return false
  }
  if (!tipoReporte.value) {
    notificarAdvertencia('Debe seleccionar el tipo de reporte.')
    return false
  }
  if (!categoria.value) {
    notificarAdvertencia('Debe seleccionar la categoría.')
    return false
  }
  if (categoria.value === 'otro' && !motivo.value.trim()) {
    notificarAdvertencia('Debe ingresar el motivo.')
    return false
  }
  if (mostrarCampoCodigo.value && !codigoVerificacion.value.trim()) {
    notificarAdvertencia('Debe ingresar el código de verificación.')
    return false
  }
  return true
}

function obtenerMensajeError(error: any, porDefecto: string): string {
  const errores = error?.response?.data?.errors
  if (errores) return (Object.values(errores)[0] as string[])[0]
  return error?.response?.data?.message || porDefecto
}

const DIGITOS = { cedula: 10, ruc: 13 }

/**
 * Un número incompleto (p. ej. sin el 0 inicial) se consulta en Equifax sin
 * obtener un reporte. Con otra cantidad de dígitos solo se acepta si es un
 * documento extranjero, y se confirma.
 *
 * @return null si no se debe continuar
 */
async function confirmarIdentificacion(): Promise<{
  extranjero: boolean
} | null> {
  const digitos = identificacion.value.trim().length
  if (digitos === DIGITOS[tipoIdentificacion.value]) return { extranjero: false }

  if (tipoIdentificacion.value === 'ruc') {
    notificarAdvertencia(
      `El RUC debe tener ${DIGITOS.ruc} dígitos y tiene ${digitos}.`
    )
    return null
  }

  return new Promise((resolve) =>
    $q
      .dialog({
        title: 'Revise la identificación',
        message: `Una cédula tiene ${DIGITOS.cedula} dígitos y la ingresada tiene ${digitos}. Puede faltar el 0 inicial. ¿Es un documento extranjero?`,
        cancel: { label: 'Corregir', flat: true, noCaps: true },
        ok: {
          label: 'Es un documento extranjero',
          color: 'primary',
          unelevated: true,
          noCaps: true,
        },
      })
      .onOk(() => resolve({ extranjero: true }))
      .onCancel(() => resolve(null))
  )
}

async function enviarReporte() {
  if (!validarFormulario()) return
  const documento = await confirmarIdentificacion()
  if (!documento) return
  if (
    forzarEquifax.value &&
    !documento.extranjero &&
    !(await confirmarForzar(identificacion.value.trim()))
  ) {
    return
  }

  const formData = new FormData()
  if (informacionPersonal.value) {
    formData.append(
      'informacionPersonal',
      informacionPersonal.value,
      informacionPersonal.value.name
    )
  }

  formData.append('tipoReporte', tipoReporte.value)
  formData.append('identificacion', identificacion.value.trim())
  formData.append('ws', ws.value)
  formData.append('documento_extranjero', documento.extranjero ? '1' : '0')
  formData.append('forzar_equifax', forzarEquifax.value ? '1' : '0')

  if (compraId.value) {
    formData.append('compra_id', compraId.value)
  }

  formData.append('categoria', categoria.value as string)
  if (categoria.value === 'otro') {
    formData.append('motivo', motivo.value.trim())
  }

  if (mostrarCampoCodigo.value) {
    formData.append('codigo_verificacion', codigoVerificacion.value.trim())
  }

  cargandoEnvio.value = true
  iniciarAnimacionGeneracion()
  const enviadoEn = Date.now()

  try {
    const response: any = await axios.post(
      axios.getEndpoint(endpoints.reportes_multibanco_generar),
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )

    // Si el reporte falla después, volver a generarlo usa la consulta ya pagada
    forzarEquifax.value = false
    const equifax = response.data.equifax

    // La generación continúa en segundo plano: se espera su resultado
    const resultado = await esperarGeneracion(response.data.generacion_id)

    if (resultado.estado === 'error') {
      await finalizarAnimacionGeneracion(false)
      notificarError(resultado.mensaje || 'No se pudo generar el reporte.')
      return
    }

    if (resultado.estado !== 'completado') {
      await finalizarAnimacionGeneracion(false)
      notificarAdvertencia(
        'No se recibió confirmación del reporte. Búscalo en unos minutos antes de volver a generarlo.'
      )
      Object.assign(filtros, filtrosVacios(), {
        identificacion: identificacion.value.trim(),
      })
      return
    }

    await finalizarAnimacionGeneracion(true)
    notificarCorrecto(
      equifax?.reutilizada
        ? `El reporte se generó con la consulta de Equifax guardada del ${formatearFechaBarra(equifax.consultado_at)}, sin costo.`
        : 'El reporte se ha generado exitosamente.'
    )

    // Buscar automáticamente el reporte recién generado
    Object.assign(filtros, filtrosVacios(), {
      identificacion: identificacion.value.trim(),
    })

    informacionPersonal.value = null
    identificacion.value = ''
    codigoVerificacion.value = ''
    categoria.value = null
    motivo.value = ''

    buscarReportes()
    consultarConteoPropio()
  } catch (error: any) {
    console.error(error)
    await finalizarAnimacionGeneracion(false)

    if (esConexionInterrumpida(error)) {
      const identificacionEnviada = identificacion.value.trim()
      notificarAdvertencia(
        'La conexión se interrumpió, pero el reporte puede seguir generándose. Te avisaremos cuando aparezca; no lo vuelvas a generar mientras tanto.'
      )
      clearTimeout(temporizadorVerificacion)
      verificarReporteGenerado(identificacionEnviada, enviadoEn)
      return
    }

    if (error?.response?.data?.errors?.codigo_verificacion) {
      forzarCampoCodigo.value = true
    }
    notificarError(obtenerMensajeError(error, 'Error al generar el reporte.'))
  } finally {
    cargandoEnvio.value = false
  }
}

// Mapeo seguro asegurando que tomamos la ruta del archivo del JSON
function mapearReporte(item: any): ReporteGenerado {
  return {
    id: item.id,
    nombre: item.nombre_cliente || '',
    identificacion: item.identificacion,
    fecha_generado: item.fecha_generado,
    tipoReporte: item.tipo_reporte?.toUpperCase() || '',
    enviado_wa: item.enviado_wa ? 'Sí' : 'No',
    telefono_cliente: item.telefono_cliente || '',
    fecha_envio_wa: item.fecha_envio_wa
      ? new Date(item.fecha_envio_wa).toLocaleDateString()
      : 'No enviado',
    fecha: item.fecha_generado
      ? new Date(item.fecha_generado).toLocaleDateString()
      : '',
    ruta_archivo: item.ruta_archivo || '', // Asignación de la ruta para el PDF
  } as ReporteGenerado
}

/**
 * El hosting puede cortar la conexión antes de que n8n termine (reportes que
 * tardan varios minutos), pero el servidor sigue generando el reporte. Se
 * reconoce porque no llega respuesta de Laravel o llega un error de pasarela.
 */
function esConexionInterrumpida(error: any): boolean {
  const estado = error?.response?.status
  if (!error?.response) return true
  if ([502, 503, 504, 524].includes(estado)) return true
  // Página de error HTML del servidor web en lugar del JSON de Laravel
  return typeof error.response.data === 'string'
}

const INTERVALO_VERIFICACION_MS = 20 * 1000
const MAX_VERIFICACIONES = 18 // ~6 minutos
let temporizadorVerificacion: ReturnType<typeof setTimeout> | undefined

/**
 * Consulta periódicamente si apareció un reporte de esa identificación
 * generado después del envío, y lo muestra en la tabla.
 */
function verificarReporteGenerado(
  identificacionConsultada: string,
  enviadoEn: number,
  intento = 1
) {
  temporizadorVerificacion = setTimeout(async () => {
    try {
      const response: any = await axios.get(
        axios.getEndpoint(endpoints.reportes_multibanco_buscar),
        { params: { identificacion: identificacionConsultada } }
      )
      const resultados = response.data.resultados || []
      // Margen de un minuto por diferencias de reloj entre servidores
      const nuevo = resultados.find(
        (item: any) =>
          item.fecha_generado &&
          new Date(item.fecha_generado).getTime() >= enviadoEn - 60 * 1000
      )

      if (nuevo) {
        Object.assign(filtros, filtrosVacios(), {
          identificacion: identificacionConsultada,
        })
        reportesGenerados.value = resultados.map(mapearReporte)
        consultarConteoPropio()
        notificarCorrecto(
          `El reporte de ${identificacionConsultada} se generó correctamente.`
        )
        return
      }
    } catch (error) {
      console.error('Error al verificar el reporte:', error)
    }

    if (intento < MAX_VERIFICACIONES) {
      verificarReporteGenerado(identificacionConsultada, enviadoEn, intento + 1)
    } else {
      notificarAdvertencia(
        `No se encontró el reporte de ${identificacionConsultada}. Búscalo más tarde antes de volver a generarlo.`
      )
    }
  }, INTERVALO_VERIFICACION_MS)
}

onBeforeUnmount(() => clearTimeout(temporizadorVerificacion))

const INTERVALO_ESTADO_MS = 4000
// Algo más que la espera del backend (15 min), que es quien decide expirar
const LIMITE_ESPERA_MS = 16 * 60 * 1000
let generacionCancelada = false
onBeforeUnmount(() => (generacionCancelada = true))

const pausa = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Consulta el estado de la generación hasta que termine. Los fallos
 * puntuales de red (p. ej. el celular cambió de red) no la interrumpen.
 */
async function esperarGeneracion(
  generacionId: string
): Promise<{ estado: string; mensaje?: string | null }> {
  const ruta =
    axios.getEndpoint(endpoints.reportes_multibanco_generaciones) +
    `/${generacionId}`
  const limite = Date.now() + LIMITE_ESPERA_MS

  while (!generacionCancelada && Date.now() < limite) {
    await pausa(INTERVALO_ESTADO_MS)
    try {
      const response: any = await axios.get(ruta)
      if (response.data.estado !== 'en_proceso') return response.data
    } catch (error: any) {
      // 401/403/404 no se van a resolver reintentando
      if ([401, 403, 404].includes(error?.response?.status)) throw error
    }
  }

  return { estado: 'sin_respuesta' }
}

function limpiarFiltros() {
  Object.assign(filtros, filtrosVacios())
  reportesGenerados.value = []
}

async function buscarReportes() {
  const parametros = Object.fromEntries(
    Object.entries(filtros)
      .map(([clave, valor]) => [clave, (valor ?? '').trim()])
      .filter(([, valor]) => valor)
  )

  if (!Object.keys(parametros).length) {
    notificarAdvertencia('Ingrese al menos un filtro para buscar reportes.')
    return
  }

  if (!rangoValido(parametros.fecha_desde, parametros.fecha_hasta)) return

  cargandoBusqueda.value = true
  reportesGenerados.value = []

  try {
    const response: any = await axios.get(
      axios.getEndpoint(endpoints.reportes_multibanco_buscar),
      { params: parametros }
    )

    reportesGenerados.value = (response.data.resultados || []).map(
      mapearReporte
    )

    notificarCorrecto(
      `Búsqueda completada: ${reportesGenerados.value.length} resultados encontrados.`
    )
  } catch (error: any) {
    console.error(error)
    notificarError(
      obtenerMensajeError(error, 'Error al consultar los reportes.')
    )
  } finally {
    cargandoBusqueda.value = false
  }
}

// Lógica para Abrir y descargar PDF
async function obtenerPdfBlob(id: number): Promise<Blob> {
  const response: any = await axios.get(
    axios.getEndpoint(endpoints.reportes_multibanco) + `/${id}/pdf`,
    { responseType: 'blob' } // Indispensable para manejar binarios
  )
  return new Blob([response.data], { type: 'application/pdf' })
}

function guardarArchivo(url: string, nombre: string) {
  const link = document.createElement('a')
  link.href = url
  link.target = '_blank'
  link.download = nombre
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  setTimeout(() => window.URL.revokeObjectURL(url), 1000)
}

async function abrirVisorPdf(id: number) {
  try {
    $q.loading.show({ message: 'Obteniendo documento...' })

    const url = window.URL.createObjectURL(await obtenerPdfBlob(id))

    if ($q.platform.is.mobile) {
      // En móviles, forzamos la descarga o apertura en nueva pestaña
      guardarArchivo(url, `Reporte_${id}.pdf`)
    } else {
      // Asignar al ref que usa tu iframe en el q-dialog
      urlPdfActual.value = url
      mostrarVisorPdf.value = true
    }
  } catch (error) {
    console.error('Error al cargar PDF:', error)
    notificarError('No se pudo recuperar el archivo del servidor.')
  } finally {
    $q.loading.hide()
  }
}

async function descargarPdf(fila: ReporteGenerado) {
  try {
    $q.loading.show({ message: 'Descargando reporte...' })

    const url = window.URL.createObjectURL(await obtenerPdfBlob(fila.id))
    const fecha = (fila.fecha_generado ?? '').slice(0, 10) || hoy()
    guardarArchivo(url, `Reporte_${fila.identificacion}_${fecha}.pdf`)
  } catch (error) {
    console.error('Error al descargar PDF:', error)
    notificarError('No se pudo descargar el reporte.')
  } finally {
    $q.loading.hide()
  }
}

// Contador de reportes generados por asesor
async function consultarConteo(fecha: string) {
  const response: any = await axios.get(
    axios.getEndpoint(endpoints.reportes_multibanco_conteo_diario),
    { params: { fecha } }
  )
  return response.data
}

async function consultarConteoPropio() {
  try {
    const { propio } = await consultarConteo(hoy())
    conteoPropio.value = propio
  } catch (error) {
    console.error('Error al consultar el contador:', error)
    conteoPropio.value = 0
  }
}

async function consultarConteoAsesores() {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaConteo.value ?? '')) return

  cargandoConteo.value = true
  try {
    const { asesores } = await consultarConteo(fechaConteo.value)
    conteoAsesores.value = asesores ?? []
  } catch (error: any) {
    console.error(error)
    notificarError(
      obtenerMensajeError(error, 'No se pudo consultar el conteo por asesor.')
    )
  } finally {
    cargandoConteo.value = false
  }
}

function abrirConteoAsesores() {
  fechaConteo.value = hoy()
  mostrarConteoAsesores.value = true
  consultarConteoAsesores()
}

async function enviarWebhookN8n(fila: ReporteGenerado) {
  let telefonoCliente: string | null = null

  telefonoCliente = await new Promise<string | null>((resolve) => {
    $q.dialog({
      html: true,
      title: 'Teléfono requerido',
      message:
        'Ingresa el número para enviar el reporte por WhatsApp. Si es extranjero, inclúyelo con el código de país (ej.: +1 346 542 0460).',
      prompt: {
        model: fila.telefono_cliente || '',
        type: 'tel',
        label: 'Teléfono cliente',
        placeholder: 'Ej: 0999999999 o +1 346 542 0460',
        isValid: (val: string) => (val || '').replace(/\D/g, '').length >= 8,
      },
      cancel: true,
      persistent: true,
    })
      .onOk((value: string) => resolve(value))
      .onCancel(() => resolve(null))
  })

  telefonoCliente = telefonoCliente ? telefonoCliente.trim() : null

  if (!telefonoCliente || telefonoCliente.replace(/\D/g, '').length < 8) {
    notificarAdvertencia('Envío cancelado. Debes ingresar un teléfono válido.')
    return
  }

  try {
    $q.loading.show({ message: 'Enviando petición a n8n...' })

    await axios.post(
      axios.getEndpoint(endpoints.reportes_multibanco_enviar_wa),
      {
        id: fila.id,
        telefono_cliente: telefonoCliente,
      }
    )

    notificarCorrecto(`Reporte de ${fila.nombre} enviado con éxito desde n8n.`)
  } catch (error: any) {
    console.error(error)
    // n8n explica el motivo (número sin WhatsApp, sin código de país…)
    notificarError(
      error?.response?.data?.mensaje ||
        'Hubo un problema al solicitar el envío desde n8n.'
    )
  } finally {
    $q.loading.hide()
  }
}

const logoClaro = computed(
  () => configuracionGeneralStore.configuracion?.logo_claro
)

const logoOscuro = computed(
  () => configuracionGeneralStore.configuracion?.logo_oscuro
)
</script>

<style scoped>
/* === Cards futuristas === */
.multibanco-form-card,
.multibanco-results-card {
  background-color: #f5f5fa;

  border-color: #ddd !important;
  border-radius: 12px;
}

/* === Tabla === */
.multibanco-table {
  background: transparent;
  border-radius: 8px;
  overflow: hidden;
}
.multibanco-table .q-table__top,
.multibanco-table thead tr th {
  background: #0d2137;
  color: #90caf9;
  font-size: 0.7rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.multibanco-table tbody tr:hover td {
  background: rgba(0, 188, 212, 0.06);
}

/* === Empty state === */
.multibanco-empty-state {
  opacity: 0.7;
}

/* === Encabezado de reportes generados === */
.multibanco-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
.multibanco-header__titulo {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1 1 260px;
  min-width: 0;
}
.multibanco-header__texto {
  min-width: 0;
}
.multibanco-header__acciones {
  display: flex;
  align-items: center;
  gap: 8px;
}
/* En móvil el contador baja a su propia línea y ocupa todo el ancho */
@media (max-width: 599px) {
  .multibanco-header__acciones {
    width: 100%;
  }
  .multibanco-header__acciones .multibanco-contador {
    flex: 1;
  }
}

/* === Contador de reportes === */
.multibanco-contador {
  gap: 2px;
  padding: 6px 12px;
  border-radius: 10px;
  background: rgba(33, 186, 69, 0.1);
}
.multibanco-contador__label {
  font-size: 11px;
  line-height: 1;
  color: #607d8b;
}
.multibanco-contador__valor {
  font-size: 18px;
  font-weight: 700;
  line-height: 1.2;
  min-height: 22px;
}

.multibanco-conteo-card {
  width: 420px;
  max-width: 92vw;
  border-radius: 16px;
}

/* === Loader de generación === */
.multibanco-loader-card {
  width: 420px;
  max-width: 92vw;
  border-radius: 20px;
}

.multibanco-loader-orb {
  position: relative;
  width: 96px;
  height: 96px;
}
.multibanco-loader-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 3px solid transparent;
}
.multibanco-loader-ring--1 {
  border-top-color: var(--q-primary);
  border-right-color: var(--q-primary);
  animation: multibanco-spin 1.4s linear infinite;
}
.multibanco-loader-ring--2 {
  inset: 10px;
  border-bottom-color: var(--q-positive);
  border-left-color: var(--q-positive);
  animation: multibanco-spin 2s linear infinite reverse;
}
.multibanco-loader-core {
  position: absolute;
  inset: 22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--q-primary);
  box-shadow: 0 0 0 0 rgba(25, 118, 210, 0.5);
  animation: multibanco-core-pulse 1.8s ease-out infinite;
  transition: background 0.4s ease;
}
.multibanco-loader-orb.is-done .multibanco-loader-ring {
  animation: none;
  opacity: 0;
  transition: opacity 0.3s ease;
}
.multibanco-loader-orb.is-done .multibanco-loader-core {
  background: var(--q-positive);
  animation: multibanco-core-done 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes multibanco-spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes multibanco-core-pulse {
  0% {
    box-shadow: 0 0 0 0 rgba(25, 118, 210, 0.45);
  }
  70% {
    box-shadow: 0 0 0 16px rgba(25, 118, 210, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(25, 118, 210, 0);
  }
}
@keyframes multibanco-core-done {
  0% {
    transform: scale(0.7);
  }
  100% {
    transform: scale(1);
  }
}

.multibanco-loader-message {
  min-height: 24px;
  margin-top: 4px;
}

.multibanco-loader-progress {
  transition: all 0.4s ease;
}

.multibanco-loader-step {
  border-radius: 8px;
  min-height: 34px;
  color: #90a4ae;
  transition: background-color 0.3s ease, color 0.3s ease;
}
.multibanco-loader-step__icon {
  min-width: 32px;
}
.multibanco-loader-step.is-active {
  color: var(--q-primary);
  font-weight: 600;
  background: rgba(25, 118, 210, 0.08);
}
.multibanco-loader-step.is-done {
  color: #455a64;
}

.multibanco-loader-hint {
  border-radius: 10px;
  background: rgba(25, 118, 210, 0.08);
}

/* Transición de mensajes dinámicos */
.msg-slide-enter-active,
.msg-slide-leave-active {
  transition: all 0.3s ease;
}
.msg-slide-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.msg-slide-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* === Animación campos de archivo === */
.file-field-wrapper {
  position: relative;
  border-radius: 8px;
  transition: box-shadow 0.3s ease, border-color 0.3s ease;
}

/* Estado: cargando archivo */
.file-field--loading {
  box-shadow: 0 0 0 2px rgba(25, 118, 210, 0.4);
  animation: file-loading-pulse 1s ease-in-out infinite;
}

@keyframes file-loading-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 2px rgba(25, 118, 210, 0.25);
  }
  50% {
    box-shadow: 0 0 0 3px rgba(25, 118, 210, 0.55);
  }
}

/* Estado: archivo listo */
.file-field--ready {
  box-shadow: 0 0 0 2px rgba(33, 150, 83, 0.45);
  animation: file-ready-glow 0.4s ease-out forwards;
}

@keyframes file-ready-glow {
  0% {
    box-shadow: 0 0 0 4px rgba(33, 150, 83, 0.7);
  }
  100% {
    box-shadow: 0 0 0 2px rgba(33, 150, 83, 0.45);
  }
}

/* Icono de check animado */
.file-check-icon {
  animation: check-pop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

@keyframes check-pop {
  0% {
    transform: scale(0) rotate(-20deg);
    opacity: 0;
  }
  100% {
    transform: scale(1) rotate(0deg);
    opacity: 1;
  }
}

/* Badge listo */
.file-ready-badge {
  animation: badge-slide-in 0.3s ease-out forwards;
}

@keyframes badge-slide-in {
  0% {
    opacity: 0;
    transform: translateX(-6px);
  }
  100% {
    opacity: 1;
    transform: translateX(0);
  }
}

/* Transición fade-scale para spinner/check */
.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.25s ease;
}
.fade-scale-enter-from,
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.6);
}

/* Botón de eliminar archivo */
.file-remove-btn {
  opacity: 0.7;
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.file-remove-btn:hover {
  opacity: 1;
  transform: scale(1.15);
}
</style>
