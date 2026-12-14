// Grupos de asignación por WhatsApp (GrupoAsignacionWhatsappController del
// backend): el grupo que recibe los avisos de un uso y su turno de asesores.
// n8n le pide a Buró el asesor de turno al avisar.

/** Usos con grupo de asignación (config/asignaciones_whatsapp.php del backend) */
export type UsoAsignacion = 'compras_reportes' | 'solicitudes_credito_en_linea'

/** Permiso para administrar el grupo y el turno (ADMINISTRADOR) */
export const PERMISO_ADMINISTRAR_ASIGNACION = 'administrar.grupos_asignacion'

export interface AsesorAsignacion {
  id: number
  user_id: number
  nombre: string
  cedula: string | null
  numero: string
  orden: number
  // false: en pausa, el turno lo salta sin quitarlo
  activo: boolean
  // Usuario dado de baja en Buró: el turno lo salta
  usuario_eliminado: boolean
}

export interface GrupoAsignacion {
  id: number
  nombre: string
  jid: string
  activo: boolean
  // Quien recibe el próximo aviso
  proximo_asesor_id: number | null
  asesores: AsesorAsignacion[]
}

export interface DetalleAsignacion {
  uso: { clave: UsoAsignacion; nombre: string; descripcion: string | null }
  // null: todavía no se registró el grupo
  grupo: GrupoAsignacion | null
}

/** Participante del grupo en WhatsApp, para sumarlo al turno */
export interface ParticipanteAsignacion {
  numero: string
  admin: boolean
  // Nombre si ya está en el turno
  asesor: string | null
  // Usuario de Buró cuyo celular coincide
  user_id: number | null
  usuario: string | null
}

export interface UsuarioAsignable {
  id: number
  nombre: string
  cedula: string | null
}

/** Asesores que reciben trabajo (activos y con usuario vigente) */
export function asesoresEnTurno(grupo: GrupoAsignacion): AsesorAsignacion[] {
  return grupo.asesores.filter((a) => a.activo && !a.usuario_eliminado)
}
