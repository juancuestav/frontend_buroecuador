// Pestaña "Consultas Whatsapp" de Revisión de créditos (ConsultaWhatsappController del backend)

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
  estado: 'pendiente' | 'evaluada' | 'error'
  score: number | null
  revision_credito_id: number | null
}

export interface ListadoConsultasWhatsapp {
  results: ConsultaWhatsapp[]
  meta: { current_page: number; last_page: number; per_page: number; total: number }
  conteos: Record<PestanaConsultaWhatsapp, number>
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
  integrantes?: IntegranteWhatsapp[]
}

/** Grupo de WhatsApp en el que está el número que responde las consultas */
export interface GrupoWhatsappDisponible {
  jid: string
  // null: el grupo no tiene asunto en WhatsApp
  nombre: string | null
  participantes: number | null
  registrado: boolean
  nombre_registrado: string | null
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

/** 593991234567 → +593 99 123 4567 */
export function formatearNumero(numero: string): string {
  const m = /^593(\d{2})(\d{3})(\d{4})$/.exec(numero)
  return m ? `+593 ${m[1]} ${m[2]} ${m[3]}` : `+${numero}`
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
