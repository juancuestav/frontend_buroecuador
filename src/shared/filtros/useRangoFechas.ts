import { useNotificaciones } from 'shared/notificaciones'

/**
 * Valida un rango de fechas AAAA-MM-DD de los filtros. Avisa al usuario y
 * devuelve false si "desde" es posterior a "hasta". Se usa en setup().
 */
export function useRangoFechas() {
  const { notificarAdvertencia } = useNotificaciones()

  function rangoValido(desde?: string | null, hasta?: string | null): boolean {
    if (desde && hasta && desde > hasta) {
      notificarAdvertencia('La fecha desde no puede ser mayor a la fecha hasta.')
      return false
    }
    return true
  }

  return { rangoValido }
}
