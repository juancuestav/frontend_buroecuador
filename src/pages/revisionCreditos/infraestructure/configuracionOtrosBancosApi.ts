import { endpoints } from 'config/api'
import { AxiosHttpRepository } from 'shared/http/infraestructure/AxiosHttpRepository'
import { datos } from 'shared/http/infraestructure/datosRespuesta'
import { ConfiguracionOtrosBancos } from '../domain/OtrosBancos'

/** Botones de Revisión otros bancos de Revisión de créditos (web y WhatsApp) */
const axios = AxiosHttpRepository.getInstance()

const ruta = () => axios.getEndpoint(endpoints.revision_creditos_configuracion)

export const configuracionOtrosBancosApi = {
  obtener: () => datos<ConfiguracionOtrosBancos>(axios.get(ruta())),
  actualizar: (cambios: Partial<ConfiguracionOtrosBancos>) =>
    datos<ConfiguracionOtrosBancos & { mensaje: string }>(axios.put(ruta(), cambios)),
}
