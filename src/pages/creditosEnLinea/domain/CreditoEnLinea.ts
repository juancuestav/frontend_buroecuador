import { EntidadAuditable } from 'shared/entidad/domain/entidadAuditable'

/**
 * Crédito en línea: copia de una solicitud del formulario público
 * (CreditoEnLineaResource del backend). Solo se edita el asesor.
 */
export class CreditoEnLinea extends EntidadAuditable {
  id: number | null
  created_at: string | null
  identificacion: string | null
  nombres: string | null
  celular: string | null
  correo: string | null
  ciudad: string | null
  monto: number | null
  monto_texto: string | null
  fecha_solicitud: string | null
  formulario_completo: boolean
  estado_clave: EstadoCreditoEnLinea | null
  estado_texto: string | null
  motivo: string | null
  motivo_no_elegible: string | null
  puntaje: number | null
  revision_credito_id: number | null
  asesor_id: number | null
  asesor: string | null
  asignacion_manual: boolean
  asesor_origen_nombre: string | null
  asesor_origen_numero: string | null
  asignado_at: string | null

  constructor() {
    super()
    this.id = null
    this.created_at = null
    this.identificacion = null
    this.nombres = null
    this.celular = null
    this.correo = null
    this.ciudad = null
    this.monto = null
    this.monto_texto = null
    this.fecha_solicitud = null
    this.formulario_completo = false
    this.estado_clave = null
    this.estado_texto = null
    this.motivo = null
    this.motivo_no_elegible = null
    this.puntaje = null
    this.revision_credito_id = null
    this.asesor_id = null
    this.asesor = null
    this.asignacion_manual = false
    this.asesor_origen_nombre = null
    this.asesor_origen_numero = null
    this.asignado_at = null
  }
}

export type EstadoCreditoEnLinea =
  | 'califica'
  | 'no_califica'
  | 'no_elegible'
  | 'pendiente_equifax'

export interface ConfiguracionCreditosEnLinea {
  validar_equifax: boolean
  validar_equifax_nacional: boolean
}

/** Checks de configuración que ve el Administrador (uno por clave) */
export const OPCIONES_CONFIGURACION: {
  clave: keyof ConfiguracionCreditosEnLinea
  titulo: string
  descripcion: string
  icono: string
}[] = [
  {
    clave: 'validar_equifax',
    titulo: 'Habilitar Validaciones Equifax Guayaquil',
    descripcion:
      'Solo aplica a Guayaquil (también se consulta si está activo el check de todas las ciudades). Activo: usa la consulta de Equifax guardada (de cualquier fecha) y, si no hay, hace una consulta nueva (con costo). Inactivo: usa solo la consulta guardada; si no hay, queda "Pendiente Equifax" y el asesor consulta a mano con "Reintentar".',
    icono: 'bi-shield-check',
  },
  {
    clave: 'validar_equifax_nacional',
    titulo: 'Habilitar Validaciones Equifax en todas las ciudades (incluida Guayaquil)',
    descripcion:
      'Aplica a todas las ciudades, incluida Guayaquil. Activo: usa la consulta de Equifax guardada (de cualquier fecha) y, si no hay, hace una consulta nueva (con costo). Inactivo: usa solo la consulta guardada; si no hay, queda "Pendiente Equifax" y el asesor consulta a mano con "Reintentar".',
    icono: 'bi-globe-americas',
  },
]
