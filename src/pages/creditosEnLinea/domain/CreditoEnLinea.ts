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
  | 'detenida'
  | 'pendiente_equifax'

export interface ConfiguracionCreditosEnLinea {
  validar_equifax: boolean
  guayaquil_debe_completar: boolean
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
    titulo: 'Habilitar Validaciones Equifax',
    descripcion:
      'Activo: las solicitudes de Guayaquil consultan Equifax (consulta pagada). Inactivo: no se hacen consultas nuevas; se usa la consulta guardada de los últimos 30 días y, si no hay, queda "Pendiente Equifax". Fuera de Guayaquil siempre se usa solo la consulta guardada; se puede consultar a mano con "Reintentar".',
    icono: 'bi-shield-check',
  },
  {
    clave: 'guayaquil_debe_completar',
    titulo: 'Guayaquil debe completar el formulario',
    descripcion:
      'Activo: las de Guayaquil se evalúan al terminar el formulario. Apagado: al guardar Contacto, como las demás (Equifax se consultaría antes del código de verificación).',
    icono: 'bi-ui-checks',
  },
]
