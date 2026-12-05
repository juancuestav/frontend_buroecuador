/** Estilo de una etiqueta (q-chip / badge) de un color: texto, fondo suave y borde */
export function estiloChip(color: string) {
  return {
    color,
    backgroundColor: color + '1f',
    border: `1px solid ${color}55`,
  }
}

/** Color neutro para un estado desconocido */
export const COLOR_NEUTRO = '#78909c'
