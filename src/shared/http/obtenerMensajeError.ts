/**
 * Mensaje para el usuario a partir de un error de axios: el primer error de
 * validación de Laravel (422), o el `message` de la respuesta, o el texto por defecto.
 */
export function obtenerMensajeError(error: any, porDefecto: string): string {
  const errores = error?.response?.data?.errors
  if (errores) return (Object.values(errores)[0] as string[])[0]
  return error?.response?.data?.message || porDefecto
}
