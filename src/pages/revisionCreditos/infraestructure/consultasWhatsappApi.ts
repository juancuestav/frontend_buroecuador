import { endpoints } from 'config/api'
import { AxiosHttpRepository } from 'shared/http/infraestructure/AxiosHttpRepository'
import { datos } from 'shared/http/infraestructure/datosRespuesta'
import {
  GrupoWhatsapp,
  IntegranteWhatsapp,
  ListadoConsultasWhatsapp,
} from '../domain/ConsultaWhatsapp'

/** Llamadas de la pestaña "Consultas Whatsapp" de Revisión de créditos. */
const axios = AxiosHttpRepository.getInstance()

const base = () => axios.getEndpoint(endpoints.revision_creditos_consultas_whatsapp)

export const consultasWhatsappApi = {
  listar: (filtros: Record<string, any>) =>
    datos<ListadoConsultasWhatsapp>(axios.get(base(), { params: filtros })),
  /** Grupos con sus integrantes (solo nombres sin permiso para administrar) */
  grupos: () =>
    datos<{ grupos: GrupoWhatsapp[]; administra: boolean }>(axios.get(`${base()}/grupos`)),
  guardarGrupo: (grupo: GrupoWhatsapp) =>
    datos<{ mensaje: string; modelo: { id: number } }>(
      grupo.id
        ? axios.put(`${base()}/grupos/${grupo.id}`, grupo)
        : axios.post(`${base()}/grupos`, grupo)
    ),
  guardarIntegrante: (grupoId: number, integrante: IntegranteWhatsapp) =>
    datos<{ mensaje: string; modelo: IntegranteWhatsapp }>(
      integrante.id
        ? axios.put(`${base()}/grupos/${grupoId}/integrantes/${integrante.id}`, integrante)
        : axios.post(`${base()}/grupos/${grupoId}/integrantes`, integrante)
    ),
}
