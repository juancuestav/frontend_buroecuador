// Dependencias
import { computed, defineComponent, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthenticationStore } from 'stores/authentication'

// Componentes
import TabLayout from 'shared/contenedor/modules/simple/view/TabLayout.vue'
import PestanasConteo, { OpcionPestana } from 'components/filtros/PestanasConteo.vue'
import FiltroRangoFechas from 'components/filtros/FiltroRangoFechas.vue'
import DialogoCreditoEnLinea from './components/DialogoCreditoEnLinea.vue'
import DialogoRevisionCreditoEnLinea from './components/DialogoRevisionCreditoEnLinea.vue'
import TarjetaGrupoAsignacion from 'components/gruposAsignacion/TarjetaGrupoAsignacion.vue'

// Logica y controladores
import { ContenedorSimpleMixin } from 'shared/contenedor/modules/simple/application/ContenedorSimpleMixin'
import { CustomActionTable } from 'components/tables/domain/CustomActionTable'
import { useNotificaciones } from 'shared/notificaciones'
import { useRangoFechas } from 'shared/filtros/useRangoFechas'
import { useAsesores } from 'shared/asesores/useAsesores'
import { endpoints } from 'config/api'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import { configuracionColumnasCreditosEnLinea } from '../domain/configuracionColumnasCreditosEnLinea'
import { ConfiguracionCreditosEnLinea, CreditoEnLinea, OPCIONES_CONFIGURACION } from '../domain/CreditoEnLinea'
import { ESTADOS } from '../domain/estados'
import { CreditoEnLineaController } from '../infraestructure/CreditoEnLineaController'
import { creditosEnLineaApi } from '../infraestructure/creditosEnLineaApi'
import { opcionDeshabilitada } from 'pages/revisionCreditos/domain/OtrosBancos'

export default defineComponent({
  components: {
    TabLayout,
    PestanasConteo,
    FiltroRangoFechas,
    DialogoCreditoEnLinea,
    DialogoRevisionCreditoEnLinea,
    TarjetaGrupoAsignacion,
  },
  setup() {
    const mixin = new ContenedorSimpleMixin(CreditoEnLinea, new CreditoEnLineaController())
    const { filtros } = mixin.useReferencias()
    const { listar } = mixin.useComportamiento()
    const { onListado } = mixin.useHooks()

    const { notificarCorrecto, notificarError, notificarAdvertencia } = useNotificaciones()
    const { rangoValido } = useRangoFechas()
    const autenticacion = useAuthenticationStore()
    const puedeVerTodos = autenticacion.can('ver.creditos_en_linea_todos')
    const puedeAsignar = autenticacion.can('asignar.asesor_creditos_en_linea')
    const puedeConfigurar = autenticacion.can('configurar.creditos_en_linea')

    const recargarListado = () => listar({ ...filtros.fields, paginate: 1 })

    /*************
     * Modales (Consultar / Editar / Revisión de crédito)
     *************/
    const creditoAbierto = ref<CreditoEnLinea | null>(null)
    const dialogoCredito = ref(false)
    const dialogoRevision = ref(false)
    const modoEditar = ref(false)

    async function abrir(fila: CreditoEnLinea, editar: boolean) {
      if (!fila.id) return
      try {
        creditoAbierto.value = (await creditosEnLineaApi.obtener(fila.id)).modelo
        modoEditar.value = editar
        dialogoCredito.value = true
      } catch (error: any) {
        notificarError(obtenerMensajeError(error, 'No se pudo abrir el crédito.'))
      }
    }

    const accionConsultar: CustomActionTable<CreditoEnLinea> = {
      titulo: 'Consultar',
      icono: 'bi-eye',
      color: 'primary',
      accion: ({ entidad }) => abrir(entidad, false),
    }

    // Solo se edita el asesor, y solo el Administrador
    const accionEditar: CustomActionTable<CreditoEnLinea> = {
      titulo: 'Editar',
      icono: 'bi-pencil-square',
      color: 'primary',
      visible: () => puedeAsignar,
      accion: ({ entidad }) => abrir(entidad, true),
    }

    const accionRevision: CustomActionTable<CreditoEnLinea> = {
      titulo: 'Revisión de crédito',
      icono: 'bi-clipboard-check',
      color: 'primary',
      visible: ({ entidad }) => !!entidad.revision_credito_id,
      accion: ({ entidad }) => {
        creditoAbierto.value = entidad
        dialogoRevision.value = true
      },
    }

    /**
     * Enlace del WhatsApp de asignación: /creditos-en-linea?revision=<id del crédito>
     * abre su revisión. Si el crédito es de otro asesor, el backend responde 403.
     */
    const route = useRoute()
    async function abrirRevisionDesdeRuta() {
      const id = Number(route.query.revision)
      if (!id) return
      try {
        const credito = (await creditosEnLineaApi.obtener(id)).modelo
        if (!credito.revision_credito_id) {
          notificarAdvertencia('Este crédito todavía no tiene revisión.')
          return
        }
        creditoAbierto.value = credito
        dialogoRevision.value = true
      } catch (error: any) {
        notificarError(obtenerMensajeError(error, 'No se pudo abrir la revisión.'))
      }
    }
    onMounted(abrirRevisionDesdeRuta)
    watch(() => route.query.revision, abrirRevisionDesdeRuta)

    function alGuardar(modelo: CreditoEnLinea) {
      creditoAbierto.value = modelo
      dialogoCredito.value = false
      recargarListado()
    }

    /*************
     * Checks (Administrador)
     *************/
    const configuracion = reactive<ConfiguracionCreditosEnLinea>({
      validar_equifax: true,
      validar_equifax_nacional: false,
      evaluar_en_cedula: false,
      otros_bancos: false,
      otros_bancos_equifax: false,
    })
    const guardandoConfiguracion = ref(false)

    onMounted(async () => {
      if (!puedeConfigurar) return
      try {
        Object.assign(configuracion, await creditosEnLineaApi.configuracion())
      } catch {
        // Sin la configuración se muestran los valores por defecto
      }
    })

    async function cambiarConfiguracion(clave: keyof ConfiguracionCreditosEnLinea, valor: boolean) {
      guardandoConfiguracion.value = true
      try {
        const { mensaje, ...valores } = await creditosEnLineaApi.actualizarConfiguracion({ [clave]: valor })
        Object.assign(configuracion, valores)
        notificarCorrecto(mensaje)
      } catch (error: any) {
        notificarError(obtenerMensajeError(error, 'No se pudo guardar la configuración.'))
      } finally {
        guardandoConfiguracion.value = false
      }
    }

    /*************
     * Listado
     *************/
    // Para el filtro por asesor y la asignación (Editar)
    const { asesores } = useAsesores(endpoints.creditos_en_linea_asesores, puedeVerTodos || puedeAsignar)

    // El listado trae la cantidad de cada pestaña (con los demás filtros aplicados)
    const conteos = ref<Record<string, number>>({})
    onListado((respuesta) => {
      if (respuesta?.conteos) conteos.value = respuesta.conteos
    })

    const grupo = ref('todos')
    const pestanas = computed<OpcionPestana[]>(() =>
      [
        { valor: 'todos', etiqueta: 'Todos', color: '#4f52b3', icono: 'bi-list-ul' },
        ...(Object.keys(ESTADOS) as (keyof typeof ESTADOS)[]).map((e) => ({
          valor: e,
          etiqueta: ESTADOS[e].texto,
          color: ESTADOS[e].color,
          icono: ESTADOS[e].icono,
        })),
      ].map((p) => ({ ...p, total: conteos.value[p.valor] ?? null }))
    )

    function cambiarGrupo(valor: string) {
      grupo.value = valor
      filtrar(async () => {
        await recargarListado()
      })
    }

    const filtroAsesor = ref<number | null>(null)
    const filtroSinAsesor = ref(false)
    const filtroCiudad = ref<string | null>(null)
    const filtroDesde = ref<string | null>(null)
    const filtroHasta = ref<string | null>(null)

    function filtrar(recargar: () => Promise<void>) {
      if (!rangoValido(filtroDesde.value, filtroHasta.value)) return
      filtros.fields = {
        ...filtros.fields,
        grupo: grupo.value === 'todos' ? undefined : grupo.value,
        asesor_id: filtroSinAsesor.value ? undefined : filtroAsesor.value ?? undefined,
        sin_asesor: filtroSinAsesor.value ? 1 : undefined,
        ciudad: filtroCiudad.value || undefined,
        fecha_desde: filtroDesde.value ?? undefined,
        fecha_hasta: filtroHasta.value ?? undefined,
      }
      recargar()
    }

    /** Excel con todos los registros filtrados (no solo la página), generado en el backend */
    const exportando = ref(false)
    async function exportar() {
      exportando.value = true
      try {
        await listar({ ...filtros.fields, export: 'xlsx', titulo: 'creditos-en-linea' })
      } finally {
        exportando.value = false
      }
    }

    return {
      mixin,
      configuracionColumnasCreditosEnLinea,
      puedeVerTodos,
      puedeConfigurar,
      accionConsultar,
      accionEditar,
      accionRevision,
      creditoAbierto,
      dialogoCredito,
      dialogoRevision,
      modoEditar,
      alGuardar,
      recargarListado,
      configuracion,
      OPCIONES_CONFIGURACION,
      opcionDeshabilitada,
      guardandoConfiguracion,
      cambiarConfiguracion,
      asesores,
      grupo,
      pestanas,
      cambiarGrupo,
      filtroAsesor,
      filtroSinAsesor,
      filtroCiudad,
      filtroDesde,
      filtroHasta,
      filtrar,
      exportando,
      exportar,
    }
  },
})
