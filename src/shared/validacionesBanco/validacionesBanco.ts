// Validador en bancos (ValidadorBancos y ResumenValidacionesBanco del backend):
// las cédulas que califican en un grupo de consultas con "Reenviar a bancos" se
// reenvían al grupo validador de cada banco; el asesor responde con "Responder".
import { endpoints } from 'config/api'
import { AxiosHttpRepository } from 'shared/http/infraestructure/AxiosHttpRepository'
import { datos } from 'shared/http/infraestructure/datosRespuesta'

export type EstadoValidacionBanco = 'pendiente' | 'sin_respuesta' | 'respondida'

/** Banco con columna propia en Revisión de créditos */
export interface BancoValidador {
  clave: string
  nombre: string
  columna: string
}

/** Último reenvío de una cédula a un banco (celda de la columna del banco) */
export interface CeldaValidacionBanco {
  estado: EstadoValidacionBanco
  // Todas las respuestas del asesor, una por línea (null si no respondió)
  texto: string | null
  fecha: string | null
  respuestas: number
}

/** Un reenvío con todas sus respuestas (historial de la cédula) */
export interface ValidacionBancoHistorial {
  banco: string
  banco_nombre: string
  grupo: string | null
  enviada_at: string | null
  estado: EstadoValidacionBanco
  respuestas: { texto: string; asesor: string | null; fecha: string | null }[]
}

export const ETIQUETAS_ESTADO_BANCO: Record<EstadoValidacionBanco, string> = {
  pendiente: 'Pendiente',
  sin_respuesta: 'Sin respuesta',
  respondida: 'Respondida',
}

const axios = AxiosHttpRepository.getInstance()

export const validacionesBancoApi = {
  historial: (identificacion: string) =>
    datos<{ validaciones: ValidacionBancoHistorial[] }>(
      axios.get(axios.getEndpoint(endpoints.revision_creditos_validaciones_banco), { params: { identificacion } })
    ),
}
