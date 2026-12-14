import { endpoints } from 'config/api'
import { AxiosHttpRepository } from 'shared/http/infraestructure/AxiosHttpRepository'
import { datos } from 'shared/http/infraestructure/datosRespuesta'
import { ListaGruposWhatsapp } from 'shared/whatsapp/gruposWhatsapp'
import {
  DetalleAsignacion,
  ParticipanteAsignacion,
  UsoAsignacion,
  UsuarioAsignable,
} from './GrupoAsignacion'

/** Llamadas del grupo de asignación de un uso. */
const axios = AxiosHttpRepository.getInstance()

const base = () => axios.getEndpoint(endpoints.grupos_asignacion)

export const gruposAsignacionApi = {
  obtener: (uso: UsoAsignacion) => datos<DetalleAsignacion>(axios.get(`${base()}/${uso}`)),
  /** Grupos de WhatsApp del número, para elegir el de un uso */
  gruposWhatsapp: (actualizar = false) =>
    datos<ListaGruposWhatsapp>(
      axios.get(`${base()}/grupos-whatsapp`, { params: actualizar ? { actualizar: 1 } : {} })
    ),
  usuarios: () => datos<{ usuarios: UsuarioAsignable[] }>(axios.get(`${base()}/usuarios`)),
  /** Registra el grupo, lo cambia por otro grupo de WhatsApp o lo activa/desactiva */
  guardarGrupo: (uso: UsoAsignacion, cambios: { jid?: string; nombre?: string; activo?: boolean }) =>
    datos<{ mensaje: string }>(axios.put(`${base()}/${uso}`, cambios)),
  participantesWhatsapp: (uso: UsoAsignacion, actualizar = false) =>
    datos<{ participantes: ParticipanteAsignacion[]; sin_numero: number; encontrado: boolean }>(
      axios.get(`${base()}/${uso}/participantes-whatsapp`, { params: actualizar ? { actualizar: 1 } : {} })
    ),
  agregarAsesores: (uso: UsoAsignacion, asesores: { numero: string; user_id: number }[]) =>
    datos<{ mensaje: string }>(axios.post(`${base()}/${uso}/asesores`, { asesores })),
  pausarAsesor: (uso: UsoAsignacion, asesorId: number, activo: boolean) =>
    datos<{ mensaje: string }>(axios.put(`${base()}/${uso}/asesores/${asesorId}`, { activo })),
  ordenar: (uso: UsoAsignacion, ids: number[]) =>
    datos<{ mensaje: string }>(axios.put(`${base()}/${uso}/asesores/orden`, { ids })),
  quitarAsesor: (uso: UsoAsignacion, asesorId: number) =>
    datos<{ mensaje: string }>(axios.delete(`${base()}/${uso}/asesores/${asesorId}`)),
}
