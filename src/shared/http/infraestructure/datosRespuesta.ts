/**
 * Devuelve el cuerpo de una respuesta de axios ya tipado. Lo usan los módulos
 * `*Api.ts` para las llamadas que no pasan por el controlador genérico.
 */
export async function datos<T>(promesa: Promise<any>): Promise<T> {
  const response = await promesa
  return response.data as T
}
