// Pestaña "Consultas Whatsapp" de Revisión de créditos (ConsultaWhatsappController del backend)

// Compartidos con los grupos de asignación
export { formatearNumero } from 'shared/whatsapp/gruposWhatsapp'
import type { BancoValidador, CeldaValidacionBanco } from 'shared/validacionesBanco/validacionesBanco'
export type { GrupoWhatsappDisponible } from 'shared/whatsapp/gruposWhatsapp'

/** Resultado de la consulta; sin_resultado = no está en el Registro Civil o falló */
export type ResultadoConsultaWhatsapp =
  | 'califica'
  | 'no_califica'
  | 'no_elegible'
  | 'pendiente_equifax'
  | 'no_encontrada'

export type PestanaConsultaWhatsapp =
  | 'todos'
  | Exclude<ResultadoConsultaWhatsapp, 'no_encontrada'>
  | 'sin_resultado'

export interface ConsultaWhatsapp {
  id: number
  created_at: string
  grupo: string | null
  integrante: string | null
  numero: string | null
  identificacion: string
  nombres: string | null
  resultado: ResultadoConsultaWhatsapp | 'error' | null
  // Nombre de cada revisión en la que calificó
  revisado_en?: string[]
  estado: 'pendiente' | 'evaluada' | 'error'
  score: number | null
  revision_credito_id: number | null
  // Validador en bancos: última respuesta de cada banco a la cédula (por clave de banco)
  bancos?: Record<string, CeldaValidacionBanco | null> | null
}

export interface ListadoConsultasWhatsapp {
  results: ConsultaWhatsapp[]
  meta: { current_page: number; last_page: number; per_page: number; total: number }
  conteos: Record<PestanaConsultaWhatsapp, number>
  // Bancos con columna en la tabla
  bancos?: BancoValidador[]
}

export interface IntegranteWhatsapp {
  id: number | null
  nombre: string
  numero: string
  user_id: number | null
  usuario?: string | null
  bloqueado: boolean
  motivo_bloqueo: string | null
  consultas?: number
}

export interface GrupoWhatsapp {
  id: number | null
  nombre: string
  jid?: string
  activo?: boolean
  // consulta: sus integrantes consultan. validador: el asesor de un banco responde los reenvíos
  tipo?: 'consulta' | 'validador'
  banco?: string | null
  // Solo validadores: el integrante cuyas respuestas cuentan como respuesta del banco
  asesor_integrante_id?: number | null
  // Solo grupos de consulta: las cédulas que califican se reenvían a los bancos
  reenviar_a_bancos?: boolean
  integrantes?: IntegranteWhatsapp[]
}

/** Participante de un grupo en WhatsApp (para dar de alta integrantes) */
export interface ParticipanteWhatsapp {
  numero: string
  admin: boolean
  // Nombre si ya es integrante del grupo en Buró
  integrante: string | null
  // Usuario de Buró cuyo celular coincide
  user_id: number | null
  usuario: string | null
}


export const ETIQUETAS_RESULTADO: Record<string, string> = {
  califica: 'Califica',
  no_califica: 'No califica',
  no_elegible: 'Perfil no elegible',
  pendiente_equifax: 'Pendiente Equifax',
  no_encontrada: 'No está en el Registro Civil',
  error: 'No se pudo consultar',
}

export const CLASES_RESULTADO: Record<string, string> = {
  califica: 'text-positive text-bold',
  no_califica: 'text-negative text-bold',
  no_elegible: 'text-orange-9 text-bold',
  pendiente_equifax: 'text-blue-grey-7 text-bold',
}
