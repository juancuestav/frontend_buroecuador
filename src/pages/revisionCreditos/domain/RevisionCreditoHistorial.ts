import { EntidadAuditable } from 'shared/entidad/domain/entidadAuditable'

/**
 * Fila del historial de revisiones (RevisionCreditoListadoResource del
 * backend). Solo trae lo necesario para el listado: el detalle se consulta
 * con GET revision-creditos/{id}.
 */
export class RevisionCreditoHistorial extends EntidadAuditable {
  id: number | null
  created_at: string | null
  identificacion: string | null
  nombres: string | null
  resultado: string | null
  // Copia evaluada con parámetros modificados (etiqueta "Modificadas")
  modificada: boolean
  // Copia del check "Validar otros bancos" (etiqueta "Otros Bancos")
  otros_bancos: boolean
  score: number | null
  equifax: string | null
  asesor: string | null
  pertenece_a: string | null
  // Validador en bancos: respuestas del asesor de cada banco, una por línea ("Pendiente" o
  // "Sin respuesta" si no respondió); null si no se reenvió
  banco_pichincha: string | null
  banco_guayaquil: string | null

  constructor() {
    super()
    this.id = null
    this.created_at = null
    this.identificacion = null
    this.nombres = null
    this.resultado = null
    this.modificada = false
    this.otros_bancos = false
    this.score = null
    this.equifax = null
    this.asesor = null
    this.pertenece_a = null
    this.banco_pichincha = null
    this.banco_guayaquil = null
  }
}
