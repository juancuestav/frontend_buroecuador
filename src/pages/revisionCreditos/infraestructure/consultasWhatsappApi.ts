import { endpoints } from 'config/api'
import { AxiosHttpRepository } from 'shared/http/infraestructure/AxiosHttpRepository'
import { datos } from 'shared/http/infraestructure/datosRespuesta'
import { BancoValidador } from 'shared/validacionesBanco/validacionesBanco'
import {
  GrupoWhatsapp,
  GrupoWhatsappDisponible,
  IntegranteWhatsapp,
  ParticipanteWhatsapp,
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
    datos<{ grupos: GrupoWhatsapp[]; administra: boolean; bancos?: BancoValidador[] }>(axios.get(`${base()}/grupos`)),
  /** Grupos de WhatsApp del número, para elegir el identificador de un grupo nuevo */
  gruposWhatsapp: (actualizar = false) =>
    datos<{ grupos: GrupoWhatsappDisponible[]; incompleto: boolean; renombrados?: number }>(
      axios.get(`${base()}/grupos-whatsapp`, { params: actualizar ? { actualizar: 1 } : {} })
    ),
  guardarGrupo: (grupo: GrupoWhatsapp) =>
    datos<{ mensaje: string; modelo: { id: number } }>(
      grupo.id
        ? axios.put(`${base()}/grupos/${grupo.id}`, grupo)
        : axios.post(`${base()}/grupos`, grupo)
    ),
  /** Participantes del grupo en WhatsApp, para dar de alta varios integrantes */
  participantesWhatsapp: (grupoId: number, actualizar = false) =>
    datos<{ participantes: ParticipanteWhatsapp[]; sin_numero: number; encontrado: boolean }>(
      axios.get(`${base()}/grupos/${grupoId}/participantes-whatsapp`, {
        params: actualizar ? { actualizar: 1 } : {},
      })
    ),
  guardarIntegrantes: (
    grupoId: number,
    integrantes: { nombre: string; numero: string; user_id: number | null }[]
  ) =>
    datos<{ mensaje: string; agregados: number }>(
      axios.post(`${base()}/grupos/${grupoId}/integrantes/lote`, { integrantes })
    ),
  guardarIntegrante: (grupoId: number, integrante: IntegranteWhatsapp) =>
    datos<{ mensaje: string; modelo: IntegranteWhatsapp }>(
      integrante.id
        ? axios.put(`${base()}/grupos/${grupoId}/integrantes/${integrante.id}`, integrante)
        : axios.post(`${base()}/grupos/${grupoId}/integrantes`, integrante)
    ),
}
