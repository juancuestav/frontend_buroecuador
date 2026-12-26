// Dependencias
import { computed, defineComponent, reactive, ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { endpoints } from 'config/api'
import { useAuthenticationStore } from 'stores/authentication'

// Componentes
import TabLayout from 'shared/contenedor/modules/simple/view/TabLayout.vue'
import DetalleRevision from './components/DetalleRevision.vue'
import DialogoRevisionDetenida from './components/DialogoRevisionDetenida.vue'
import DashboardRevisiones from './components/DashboardRevisiones.vue'
import PestanasConteo, { OpcionPestana } from 'components/filtros/PestanasConteo.vue'
import FiltroRangoFechas from 'components/filtros/FiltroRangoFechas.vue'
import ConfiguracionOtrosBancos from './components/ConfiguracionOtrosBancos.vue'
import ConsultasWhatsapp from './components/consultasWhatsapp/ConsultasWhatsapp.vue'

// Logica y controladores
import { ContenedorSimpleMixin } from 'shared/contenedor/modules/simple/application/ContenedorSimpleMixin'
import { StatusEssentialLoading } from 'components/loading/application/StatusEssentialLoading'
import { AxiosHttpRepository } from 'shared/http/infraestructure/AxiosHttpRepository'
import { useNotificaciones } from 'shared/notificaciones'
import { useRangoFechas } from 'shared/filtros/useRangoFechas'
import { useAsesores } from 'shared/asesores/useAsesores'
import { useForzarEquifax } from 'shared/equifax/useForzarEquifax'
import { configuracionColumnasRevisionesCredito } from '../domain/configuracionColumnasRevisionesCredito'
import { RevisionCreditoController } from '../infraestructure/RevisionCreditoController'
import { RevisionCreditoHistorial } from '../domain/RevisionCreditoHistorial'
import { resultadoRevision, RevisionCredito } from '../domain/RevisionCredito'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import { COLORES_RESULTADO, EstadoResultado } from '../domain/ResumenRevisiones'
import {
  MOSTRAR_CHECKS_PARAMETROS,
  OPCIONES_EDAD,
  OPCIONES_MESES_IESS,
  OPCIONES_MESES_RUC,
  OPCIONES_SCORE,
  PARAMETROS_OTROS_BANCOS,
  PARAMETROS_PREDETERMINADOS,
  ParametrosRevision,
  sonPredeterminados,
  textoMeses,
} from '../domain/ParametrosRevision'

export default defineComponent({
  components: {
    TabLayout,
    DetalleRevision,
    DialogoRevisionDetenida,
    DashboardRevisiones,
    PestanasConteo,
    FiltroRangoFechas,
    ConfiguracionOtrosBancos,
    ConsultasWhatsapp,
  },
  setup() {
    const mixin = new ContenedorSimpleMixin(
      RevisionCreditoHistorial,
      new RevisionCreditoController()
    )
    const { tabs, filtros } = mixin.useReferencias()
    const { listar } = mixin.useComportamiento()
    const { onConsultado, onListado } = mixin.useHooks()

    const axios = AxiosHttpRepository.getInstance()
    const cargando = new StatusEssentialLoading()
    const {
      notificarCorrecto,
      notificarAdvertencia,
      notificarError,
      notificarInformacion,
    } = useNotificaciones()
    const { rangoValido } = useRangoFechas()

    // Permisos de la pantalla: ver todas las revisiones y elegir "Pertenece a"
    const autenticacion = useAuthenticationStore()
    const puedeVerTodas = autenticacion.can('ver.revision_creditos_todas')
    const puedeAsignarAsesor = autenticacion.can(
      'asignar.asesor_revision_creditos'
    )
    const puedeConfigurar = autenticacion.can('configurar.revision_creditos')
    // Un permiso por cada check de parámetros (hoy ocultos)
    const puedeValidarOtrosBancos = MOSTRAR_CHECKS_PARAMETROS && autenticacion.can(
      'validar.otros_bancos_revision_creditos'
    )
    const puedeEditarParametros = MOSTRAR_CHECKS_PARAMETROS && autenticacion.can(
      'editar.parametros_revision_creditos'
    )
    const usuarioActual = {
      id: autenticacion.user?.id as number,
      nombre: autenticacion.nombreUsuario as string,
    }

    // Asesores para "Pertenece a" y el filtro del historial (solo con permiso)
    const { asesores } = useAsesores(
      endpoints.revision_creditos_asesores,
      puedeVerTodas || puedeAsignarAsesor
    )
    const asesorId = ref<number>(usuarioActual.id)
    const opcionesPerteneceA = computed(() =>
      puedeAsignarAsesor && asesores.value.length
        ? asesores.value
        : [usuarioActual]
    )


    const cedula = ref<string | null>('')
    const { puedeForzar, confirmarForzar } = useForzarEquifax()
    const forzarEquifax = ref(false)
    // Se confirmó forzar pero el perfil no es elegible: se aplica al autorizarlo
    let forzarAlContinuar = false

    // Parámetros de validación de la próxima consulta: "Validar otros bancos"
    // los fija en PARAMETROS_OTROS_BANCOS y "Editar parámetros" permite
    // cambiarlos partiendo de esos valores (o de los predeterminados)
    const editarParametros = ref(false)
    const validarOtrosBancos = ref(false)
    const parametrosBase = () =>
      validarOtrosBancos.value ? PARAMETROS_OTROS_BANCOS : PARAMETROS_PREDETERMINADOS
    const parametros = reactive<ParametrosRevision>({ ...PARAMETROS_PREDETERMINADOS })
    const parametrosPredeterminados = computed(() => sonPredeterminados(parametros))
    const opcionesEdadMinima = computed(() =>
      OPCIONES_EDAD.filter((edad) => edad <= parametros.edad_maxima)
    )
    const opcionesEdadMaxima = computed(() =>
      OPCIONES_EDAD.filter((edad) => edad >= parametros.edad_minima)
    )
    const claseParametro = (clave: keyof ParametrosRevision) =>
      parametros[clave] !== PARAMETROS_PREDETERMINADOS[clave] ? 'parametro-modificado' : ''
    function restablecerParametros() {
      Object.assign(parametros, parametrosBase())
    }
    // Al marcar o desmarcar un check se parte de los valores que le corresponden
    watch(validarOtrosBancos, restablecerParametros)
    watch(editarParametros, (editar) => {
      if (!editar) restablecerParametros()
    })
    const parametrosSinCambios = computed(() =>
      (Object.keys(parametros) as (keyof ParametrosRevision)[]).every(
        (clave) => parametros[clave] === parametrosBase()[clave]
      )
    )
    const revision = ref<RevisionCredito | null>(null)
    const procesando = ref(false)
    const dialogoDetenida = ref(false)
    const errorContinuar = ref<string | null>(null)

    // TabLayout carga el historial la primera vez que se abre su pestaña
    // (listado-diferido) y el resumen se carga al abrir la pestaña Dashboard.
    // Después solo se recargan si hubo revisiones nuevas.
    let historialAbierto = false
    let historialDesactualizado = false
    let resumenDesactualizado = false

    watch(dialogoDetenida, (abierto) => {
      if (abierto) errorContinuar.value = null
    })

    /*************
     * Revisión
     *************/
    async function ejecutar(accion: () => Promise<any>) {
      procesando.value = true
      cargando.activar()
      try {
        const response = await accion()
        mostrarResultado(response.data.modelo, response.data.mensaje)
        historialDesactualizado = true
        resumenDesactualizado = true
        return true
      } finally {
        cargando.desactivar()
        procesando.value = false
      }
    }

    async function revisar() {
      if (procesando.value) return
      if (!/^\d{10}$/.test(cedula.value ?? '')) {
        notificarAdvertencia('Ingrese una identificación de 10 dígitos.')
        return
      }

      // Con los valores predeterminados es una consulta normal (sin copia)
      const usaParametros = editarParametros.value || validarOtrosBancos.value
      const conParametros = usaParametros && !parametrosPredeterminados.value
      if (usaParametros && !conParametros) {
        notificarInformacion(
          'Los parámetros son los predeterminados: se hará una consulta normal.'
        )
      }

      const identificacion = cedula.value as string
      const forzar = forzarEquifax.value
      if (forzar && !(await confirmarForzar(identificacion))) return

      // Sin la revisión anterior en pantalla: mientras se consulta, o si la
      // nueva consulta falla, se veía la cédula nueva con datos del cliente
      // anterior
      limpiarResultado()

      try {
        await ejecutar(() =>
          axios.post(axios.getEndpoint(endpoints.revision_creditos), {
            identificacion,
            forzar_equifax: forzar,
            asesor_id: asesorId.value,
            parametros: conParametros
              ? { ...parametros, otros_bancos: validarOtrosBancos.value }
              : undefined,
          })
        )
        forzarEquifax.value = false
        forzarAlContinuar = forzar && revision.value?.estado === 'no_elegible'
      } catch (error: any) {
        notificarError(
          obtenerMensajeError(error, 'No se pudo realizar la revisión.')
        )
      }
    }

    /**
     * Continúa una revisión no elegible (solo con permiso; el backend lo indica
     * en puede_continuar) o reintenta la consulta a Equifax (con otrosBancos, la
     * de Revisión otros bancos).
     */
    async function continuar(otrosBancos = false) {
      if (!revision.value) return
      const id = revision.value.id
      errorContinuar.value = null

      try {
        await ejecutar(() =>
          axios.post(
            axios.getEndpoint({ endpoint: endpoints.revision_creditos, id }) +
              '/continuar',
            { forzar_equifax: !otrosBancos && forzarAlContinuar, otros_bancos: otrosBancos }
          )
        )
        forzarAlContinuar = false
      } catch (error: any) {
        const mensaje =
          error?.response?.status === 429
            ? 'Demasiados intentos. Espere un minuto antes de volver a intentar.'
            : obtenerMensajeError(error, 'No se pudo continuar la revisión.')
        if (dialogoDetenida.value) errorContinuar.value = mensaje
        else notificarError(mensaje)
      }
    }

    /** Quita de pantalla la revisión mostrada y el diálogo de perfil no elegible */
    function limpiarResultado() {
      revision.value = null
      forzarAlContinuar = false
      dialogoDetenida.value = false
      errorContinuar.value = null
    }

    /** Botón "Limpiar": deja el formulario como al abrir la pantalla */
    function limpiar() {
      if (procesando.value) return
      cedula.value = ''
      forzarEquifax.value = false
      editarParametros.value = false
      validarOtrosBancos.value = false
      restablecerParametros()
      asesorId.value = usuarioActual.id
      limpiarResultado()
    }

    function mostrarResultado(modelo: RevisionCredito, mensaje: string) {
      revision.value = modelo
      // El de las dos revisiones juntas: si califica en otros bancos, no se avisa
      // que no es elegible en bancos convenio
      const resultado = resultadoRevision(modelo)
      dialogoDetenida.value = resultado === 'no_elegible'

      if (resultado === 'no_elegible') notificarAdvertencia(mensaje)
      else if (resultado === 'pendiente_equifax') notificarError(mensaje)
      else if (resultado === 'califica') notificarCorrecto(mensaje)
      else notificarInformacion(mensaje)
    }

    // "Consultar" en el historial abre la revisión guardada (sin consultar de nuevo)
    onConsultado((modelo: RevisionCredito) => {
      limpiarResultado()
      revision.value = modelo
      cedula.value = modelo.identificacion
    })

    /** "Ver la revisión" de una consulta por WhatsApp: la abre en la pestaña Revisión */
    async function abrirRevision(id: number) {
      cargando.activar()
      try {
        const response: any = await axios.get(
          axios.getEndpoint({ endpoint: endpoints.revision_creditos, id })
        )
        limpiarResultado()
        revision.value = response.data.modelo
        cedula.value = response.data.modelo.identificacion
        tabs.value = 'formulario'
      } catch (error: any) {
        notificarError(obtenerMensajeError(error, 'No se pudo abrir la revisión.'))
      } finally {
        cargando.desactivar()
      }
    }

    // Las consultas por WhatsApp llegan sin pasar por esta pantalla: la
    // pestaña se actualiza cada vez que se vuelve a ella
    const consultasWhatsapp = ref<InstanceType<typeof ConsultasWhatsapp> | null>(null)

    /*************
     * Historial
     *************/
    // El listado trae la cantidad de cada pestaña (con los demás filtros aplicados)
    const conteos = ref<Record<string, number>>({})
    onListado((respuesta) => {
      historialDesactualizado = false
      if (respuesta?.conteos) conteos.value = respuesta.conteos
    })

    /** Pestañas sobre la tabla: una por resultado, con su color del dashboard */
    const $q = useQuasar()
    const grupo = ref('todos')
    const pestanas = computed<OpcionPestana[]>(() => {
      const colores = COLORES_RESULTADO[$q.dark.isActive ? 'oscuro' : 'claro']
      return [
        { valor: 'todos', etiqueta: 'Todos', color: colores.equifax, icono: 'bi-list-ul' },
        { valor: 'califica', etiqueta: 'Califica', color: colores.califica, icono: 'bi-check-circle' },
        { valor: 'no_califica', etiqueta: 'No califica', color: colores.no_califica, icono: 'bi-x-circle' },
        { valor: 'no_elegible', etiqueta: 'No elegible', color: colores.no_elegible, icono: 'bi-slash-circle' },
        { valor: 'pendiente_equifax', etiqueta: 'Pendiente Equifax', color: colores.pendiente_equifax, icono: 'bi-cloud-slash' },
      ].map((p) => ({ ...p, total: conteos.value[p.valor] ?? null }))
    })

    function cambiarGrupo(valor: string) {
      grupo.value = valor
      filtrar(async () => {
        await listar({ ...filtros.fields, paginate: 1 })
      })
    }

    // El resumen se carga al montarse (primera apertura de su pestaña)
    const dashboard = ref<InstanceType<typeof DashboardRevisiones> | null>(null)

    watch(tabs, (tab) => {
      if (tab === 'custom-listado') {
        consultasWhatsapp.value?.cargar()
        return
      }
      if (tab === 'dashboard') {
        if (resumenDesactualizado && dashboard.value) dashboard.value.cargar()
        resumenDesactualizado = false
        return
      }
      if (tab !== 'listado') return
      if (!historialAbierto) {
        historialAbierto = true
        return
      }
      if (historialDesactualizado) listar({ ...filtros.fields, paginate: 1 })
    })

    // Asesor que hizo la consulta y asesor al que pertenece
    const filtroAsesor = ref<number | null>(null)
    const filtroPerteneceA = ref<number | null>(null)
    const filtroResultado = ref<string | null>(null)
    const filtroDesde = ref<string | null>(null)
    const filtroHasta = ref<string | null>(null)
    const opcionesResultado = [
      { label: 'Califica', value: 'califica' },
      { label: 'No califica', value: 'no_califica' },
      { label: 'Perfil no elegible', value: 'no_elegible' },
      { label: 'Pendiente Equifax', value: 'pendiente_equifax' },
    ]

    function filtrar(recargar: () => Promise<void>) {
      if (!rangoValido(filtroDesde.value, filtroHasta.value)) return
      filtros.fields = {
        ...filtros.fields,
        grupo: grupo.value === 'todos' ? undefined : grupo.value,
        resultado: filtroResultado.value ?? undefined,
        usuario_id: filtroAsesor.value ?? undefined,
        pertenece_a_id: filtroPerteneceA.value ?? undefined,
        fecha_desde: filtroDesde.value ?? undefined,
        fecha_hasta: filtroHasta.value ?? undefined,
      }
      recargar()
    }

    /**
     * Clic en una cifra del resumen: aplica los filtros que la reproducen
     * (resultado y desde el inicio del periodo, sin filtros de asesor) para
     * contrastarla con las filas del historial.
     */
    function verEnHistorial(filtro: {
      resultado: EstadoResultado | null
      desde: string | null
    }) {
      grupo.value = 'todos'
      filtroAsesor.value = null
      filtroPerteneceA.value = null
      filtroResultado.value = filtro.resultado
      filtroDesde.value = filtro.desde
      filtroHasta.value = null
      // Primera apertura del historial: TabLayout lo carga con estos filtros
      const yaAbierto = historialAbierto
      filtrar(async () => {
        if (yaAbierto) await listar({ ...filtros.fields, paginate: 1 })
      })
      tabs.value = 'listado'
    }


    return {
      mixin,
      configuracionColumnasRevisionesCredito,
      cedula,
      puedeForzar,
      forzarEquifax,
      editarParametros,
      validarOtrosBancos,
      parametrosSinCambios,
      parametros,
      parametrosPredeterminados,
      opcionesEdadMinima,
      opcionesEdadMaxima,
      claseParametro,
      restablecerParametros,
      textoMeses,
      PREDETERMINADOS: PARAMETROS_PREDETERMINADOS,
      OTROS_BANCOS: PARAMETROS_OTROS_BANCOS,
      OPCIONES_MESES_IESS,
      OPCIONES_MESES_RUC,
      OPCIONES_SCORE,
      revision,
      procesando,
      dialogoDetenida,
      errorContinuar,
      revisar,
      limpiar,
      continuar,
      filtroResultado,
      filtroAsesor,
      filtroPerteneceA,
      puedeVerTodas,
      puedeAsignarAsesor,
      puedeConfigurar,
      puedeValidarOtrosBancos,
      puedeEditarParametros,
      asesores,
      asesorId,
      opcionesPerteneceA,
      filtroDesde,
      filtroHasta,
      opcionesResultado,
      grupo,
      pestanas,
      cambiarGrupo,
      filtrar,
      dashboard,
      verEnHistorial,
      consultasWhatsapp,
      abrirRevision,
    }
  },
})
