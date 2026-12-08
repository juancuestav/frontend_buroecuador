import { COLOR_NEUTRO, estiloChip } from 'shared/estiloChip'
import { EstadoCreditoEnLinea } from './CreditoEnLinea'

/** Texto, color e ícono de cada estado (pestañas, tabla y modal) */
export const ESTADOS: Record<EstadoCreditoEnLinea, { texto: string; color: string; icono: string }> = {
  califica: { texto: 'Califica', color: '#43a047', icono: 'bi-check-circle' },
  no_califica: { texto: 'No califica', color: '#e53935', icono: 'bi-x-circle' },
  no_elegible: { texto: 'No elegible', color: '#fb8c00', icono: 'bi-slash-circle' },
  pendiente_equifax: { texto: 'Pendiente Equifax', color: '#1e88e5', icono: 'bi-hourglass-split' },
}

export function estiloEstado(estado: string | null | undefined) {
  return estiloChip(ESTADOS[estado as EstadoCreditoEnLinea]?.color ?? COLOR_NEUTRO)
}
