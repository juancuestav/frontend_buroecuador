// Dependencias
import { computed, defineComponent, reactive, ref, watch } from 'vue'
import { gestionarNotificacionError } from 'shared/utils'
import { useNotificaciones } from 'shared/notificaciones'
import loginJson from 'src/assets/lottie/login_work.json' // trabajos ecuador
import { useRoute, useRouter } from 'vue-router'
import { required, email } from '@vuelidate/validators'
import useVuelidate from '@vuelidate/core'

// Componentes
import { Vue3Lottie } from 'vue3-lottie'
import 'vue3-lottie/dist/style.css'

// Logica y controladores
import { RegisterController } from '../infraestructure/RegisterController'
import { Usuario } from 'pages/usuarios/domain/Usuario'
import { loginRedirect } from 'shared/authentication/shared/utils'
import { useConfiguracionGeneralStore } from 'stores/configuracion_general'
import { UsuarioController } from 'pages/usuarios/infraestructure/UsuarioController'
import { ContenedorSimpleMixin } from 'shared/contenedor/modules/simple/application/ContenedorSimpleMixin'
import { ProvinciaController } from 'shared/ubicacion/provincia/infraestructure/ProvinciaController'
import { TipoIdentificacionController } from 'pages/sistema/tiposIdentificaciones/infraestructure/TipoIdentificacionController'
import { useFiltrosGenerales } from 'shared/filtrosGenerales'
import { CantonController } from 'shared/ubicacion/canton/infraestructure/CantonController'
import { tiposClientes } from 'config/utils'
import { AxiosHttpRepository } from 'shared/http/infraestructure/AxiosHttpRepository'
import { endpoints } from 'config/api'
import { ApiError } from 'shared/error/domain/ApiError'

export default defineComponent({
  components: {
    LottiePlayer: Vue3Lottie,
  },
  setup() {
    /*********
     * Stores
     *********/
    const configuracionGeneralStore = useConfiguracionGeneralStore()

    /********
     * Mixin
     ********/
    const mixin = new ContenedorSimpleMixin(Usuario, new UsuarioController())
    const { obtenerListados, cargarVista } = mixin.useComportamiento()
    const { listadosAuxiliares } = mixin.useReferencias()

    cargarVista(async () => {
      await obtenerListados({
        tiposIdentificaciones: new TipoIdentificacionController(),
        provincias: new ProvinciaController(),
      })
    })

    /************
     * Variables
     ************/
    const appName = ref()
    const usuario = reactive(new Usuario())

    const registerController = new RegisterController()
    const notificaciones = useNotificaciones()

    const tiposIdentificaciones = ref([])

    const enviando = ref(false)
    const router = useRouter()
    const route = useRoute()
    const servicioId = route.query.servicio_id
    let servicio

    // El sitio público envía la identificación después de "#". Se asigna
    // antes del watch de tipo_identificacion, que la limpiaría al cambiar.
    const datosCompra = new URLSearchParams(route.hash.slice(1))
    const identificacionPrecargada =
      !!servicioId &&
      !!datosCompra.get('identificacion') &&
      !!Number(datosCompra.get('tipo_identificacion'))
    if (identificacionPrecargada) {
      usuario.tipo_identificacion = Number(
        datosCompra.get('tipo_identificacion')
      )
      usuario.identificacion = datosCompra.get('identificacion')
    }

    // Compra sin crear una cuenta: el formulario solo pide los datos básicos
    const sinRegistro = ref(false)

    const dirigirLoginBuroCreditoEcuador = process.env.APP_ID === '1'
    const dirigirLoginTrabajosEcuador = process.env.APP_ID === '2'

    // Reglas de validacion
    const reglas = {
      name: { required },
      apellidos: { required },
      // edad: { required },
      // direccion: { required },
      celular: { required },
      email: { required, email },
      identificacion: { required },
      tipo_identificacion: { required },
      password: { required },
      password_confirmation: { required },
      tipo_cliente: { required },
    }

    const v$ = useVuelidate(reglas, usuario)

    /*************
     * Funciones
     *************/
    const { provincias, filtrarProvincias, cantones, filtrarCantones } =
      useFiltrosGenerales(listadosAuxiliares)

    const obtenerCantones = (idProvincia: number) => {
      cargarVista(async () => {
        await obtenerListados({
          cantones: {
            controller: new CantonController(),
            params: { provincia: idProvincia },
          },
        })
      })
    }

    const registrar = async () => {
      if (!(await v$.value.$validate())) {
        return notificaciones.notificarAdvertencia('Verifique el formulario')
      }
      registerController
        .registrarUsuario(usuario)
        .then((user: any) => {
          notificaciones.notificarCorrecto(
            'El usuario ha sido registrado con éxito!'
          )

          if (dirigirLoginBuroCreditoEcuador) loginRedirect([user.rol], router)
          if (dirigirLoginTrabajosEcuador)
            router.replace({ name: 'verifica_cuenta' })
        })
        .catch((error: any) => {
          // const mensajes: string[] = error.erroresValidacion
          gestionarNotificacionError(error, notificaciones)
        })
      // .finally(() => (enviando.value = false))
    }

    const registrarPagar = async () => {
      if (!(await v$.value.$validate())) {
        return notificaciones.notificarAdvertencia('Verifique el formulario')
      }
      registerController
        // Con servicio_id el backend también crea el pedido
        .registrarUsuario(
          Object.assign({}, usuario, { servicio_id: servicioId })
        )
        .then(() => {
          notificaciones.notificarCorrecto(
            'Su cuenta ha sido registrada exitosamente!'
          )
          window.location.href = servicio.url_destino
        })
        .catch((error: any) => {
          gestionarNotificacionError(error, notificaciones)
        })
    }

    const cambiarSinRegistro = (valor: boolean) => {
      sinRegistro.value = valor
      v$.value.$reset()
    }

    const continuarSinRegistro = async () => {
      if (enviando.value) return

      const validos = await Promise.all([
        v$.value.tipo_identificacion.$validate(),
        v$.value.identificacion.$validate(),
        v$.value.celular.$validate(),
        v$.value.email.$validate(),
      ])
      if (validos.includes(false)) {
        return notificaciones.notificarAdvertencia('Verifique el formulario')
      }

      enviando.value = true
      try {
        const axios = AxiosHttpRepository.getInstance()
        const response: any = await axios.post(
          axios.getEndpoint(endpoints.compra_sin_registro),
          {
            servicio_id: servicioId,
            tipo_identificacion: usuario.tipo_identificacion,
            identificacion: usuario.identificacion,
            correo: usuario.email,
            celular: usuario.celular,
          }
        )
        window.location.href = response.data.redirect_url
      } catch (error: any) {
        gestionarNotificacionError(
          error.response ? new ApiError(error) : error,
          notificaciones
        )
      } finally {
        enviando.value = false
      }
    }

    const obtenerServicio = async () => {
      const axios = AxiosHttpRepository.getInstance()
      const response: any = await axios.get(
        axios.getEndpoint(endpoints.public_servicios) + '/' + servicioId
      )

      servicio = response.data.modelo
    }

    const enableLoginButton = computed(
      () =>
        usuario.name !== '' &&
        usuario.apellidos !== '' &&
        usuario.email !== '' &&
        usuario.password !== '' &&
        usuario.password === usuario.password_confirmation
    )

    // Cédula = 10 dígitos, RUC = 13 dígitos, Pasaporte = sin límite ni máscara
    const tipoIdentificacionSeleccionado = computed(() =>
      listadosAuxiliares.tiposIdentificaciones?.find(
        (tipo: any) => tipo.id === usuario.tipo_identificacion
      )
    )

    const identificacionMask = computed(() => {
      const descripcion =
        tipoIdentificacionSeleccionado.value?.descripcion?.toUpperCase()
      if (descripcion === 'CEDULA') return '##########'
      if (descripcion === 'RUC') return '#############'
      return undefined
    })

    const identificacionInputType = computed(() =>
      identificacionMask.value ? 'tel' : 'text'
    )

    watch(
      () => usuario.tipo_identificacion,
      () => {
        usuario.identificacion = ''
      }
    )

    /*******
     * Init
     *******/
    const cargarConfiguracion = async () => {
      await configuracionGeneralStore.consultarConfiguracion()
      configuracionGeneralStore.cambiarFavicon()
      appName.value = configuracionGeneralStore.configuracion?.nombre_empresa
    }

    cargarConfiguracion()
    // Solo existe un servicio que consultar cuando se llega desde el
    // flujo de compra (/register-pay/:servicio_id); en el registro
    // normal servicioId es undefined y no debe golpear el backend.
    if (servicioId) {
      obtenerServicio()
    }

    return {
      logoClaro: computed(
        () => configuracionGeneralStore.configuracion?.logo_claro
      ),
      logoOscuro: computed(
        () => configuracionGeneralStore.configuracion?.logo_oscuro
      ),
      appName,
      v$,
      isPwd: ref(true),
      usuario,
      enviando,
      loginJson,
      tiposIdentificaciones,
      // computed
      enableLoginButton,
      identificacionMask,
      identificacionInputType,
      // functions
      registrar,
      provincias,
      filtrarProvincias,
      cantones,
      filtrarCantones,
      obtenerCantones,
      listadosAuxiliares,
      tiposClientes,
      mostrarRegistrarPagar: !!servicioId,
      registrarPagar,
      sinRegistro,
      identificacionPrecargada,
      cambiarSinRegistro,
      continuarSinRegistro,
    }
  },
})
