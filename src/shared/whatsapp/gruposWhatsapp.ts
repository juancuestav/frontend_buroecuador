// Grupos de WhatsApp en los que está el número de Buró (flujo de n8n "Evolution
// API - Grupos de WhatsApp para Buró"). Los usan las pantallas que registran
// grupos: Consultas Whatsapp y los grupos de asignación.

/** Grupo de WhatsApp del número, para elegirlo al registrar un grupo */
export interface GrupoWhatsappDisponible {
  jid: string
  // null: el grupo no tiene asunto en WhatsApp
  nombre: string | null
  participantes: number | null
  // Ya está registrado en esta pantalla (no se puede elegir de nuevo)
  registrado: boolean
  // Con qué nombre o para qué está registrado
  nombre_registrado: string | null
}

export interface ListaGruposWhatsapp {
  grupos: GrupoWhatsappDisponible[]
  // Alguna instancia no respondió: la lista puede estar incompleta
  incompleto: boolean
  // Grupos registrados cuyo nombre se tomó de nuevo de WhatsApp
  renombrados?: number
}

/** Nombre con el que se muestra (y se registra) un grupo de WhatsApp */
export function nombreGrupoWhatsapp(grupo: Pick<GrupoWhatsappDisponible, 'nombre'>): string {
  return grupo.nombre || 'Grupo sin nombre'
}

/** 593991234567 → +593 99 123 4567 */
export function formatearNumero(numero: string): string {
  const m = /^593(\d{2})(\d{3})(\d{4})$/.exec(numero)
  return m ? `+593 ${m[1]} ${m[2]} ${m[3]}` : `+${numero}`
}
