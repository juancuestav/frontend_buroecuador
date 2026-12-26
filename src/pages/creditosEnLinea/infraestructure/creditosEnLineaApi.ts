import { endpoints } from 'config/api'
import { AxiosHttpRepository } from 'shared/http/infraestructure/AxiosHttpRepository'
import { datos } from 'shared/http/infraestructure/datosRespuesta'
import { RevisionCredito } from 'pages/revisionCreditos/domain/RevisionCredito'
import { ConfiguracionCreditosEnLinea, CreditoEnLinea } from '../domain/CreditoEnLinea'

/** Llamadas de Créditos en línea que no son el listado. */
const axios = AxiosHttpRepository.getInstance()

const base = () => axios.getEndpoint(endpoints.creditos_en_linea)
const de = (id: number) => `${base()}/${id}`

export const creditosEnLineaApi = {
  obtener: (id: number) => datos<{ modelo: CreditoEnLinea }>(axios.get(de(id))),
  /** Única edición: el asesor (solo con permiso; no vuelve a evaluar) */
  asignarAsesor: (id: number, asesorId: number | null) =>
    datos<{ modelo: CreditoEnLinea; mensaje: string }>(axios.patch(`${de(id)}/asesor`, { asesor_id: asesorId })),
  revision: (id: number) => datos<{ modelo: RevisionCredito }>(axios.get(`${de(id)}/revision`)),
  /** Continúa una revisión no elegible (con permiso) o reintenta Equifax a mano */
  continuar: (id: number, otrosBancos = false) =>
    datos<{ modelo: RevisionCredito; mensaje: string }>(axios.post(`${de(id)}/continuar`, { otros_bancos: otrosBancos })),
  configuracion: () =>
    datos<ConfiguracionCreditosEnLinea>(axios.get(axios.getEndpoint(endpoints.creditos_en_linea_configuracion))),
  actualizarConfiguracion: (cambios: Partial<ConfiguracionCreditosEnLinea>) =>
    datos<ConfiguracionCreditosEnLinea & { mensaje: string }>(
      axios.put(axios.getEndpoint(endpoints.creditos_en_linea_configuracion), cambios)
    ),
}
