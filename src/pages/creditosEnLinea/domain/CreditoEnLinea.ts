import { EntidadAuditable } from 'shared/entidad/domain/entidadAuditable'
import {
  ConfiguracionOtrosBancos,
  OPCIONES_OTROS_BANCOS,
} from 'pages/revisionCreditos/domain/OtrosBancos'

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
  // En cuál revisión calificó, una por línea
  revisado_en: string | null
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
    this.revisado_en = null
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

export interface ConfiguracionCreditosEnLinea extends ConfiguracionOtrosBancos {
  validar_equifax: boolean
  validar_equifax_nacional: boolean
  evaluar_en_cedula: boolean
}

/** Checks de configuración que ve el Administrador (uno por clave) */
export const OPCIONES_CONFIGURACION: {
  clave: keyof ConfiguracionCreditosEnLinea
  titulo: string
  descripcion: string
  icono: string
}[] = [
  {
    clave: 'evaluar_en_cedula',
    titulo: 'Evaluar al ingresar la cédula (un solo WhatsApp)',
    descripcion:
      'Evalúa apenas el cliente ingresa su cédula y envía un solo mensaje con la asignación, la evaluación y el PDF. Apagado, evalúa al verificar el código y envía dos mensajes. Las consultas a Equifax siguen los botones de abajo.',
    icono: 'bi-whatsapp',
  },
  {
    clave: 'validar_equifax',
    titulo: 'Habilitar Validaciones Equifax Guayaquil',
    descripcion:
      'Consulta Equifax (con costo) a los clientes de Guayaquil que no tengan una consulta guardada.',
    icono: 'bi-shield-check',
  },
  {
    clave: 'validar_equifax_nacional',
    titulo: 'Habilitar Validaciones Equifax en todas las ciudades',
    descripcion:
      'Consulta Equifax (con costo) a los clientes de cualquier ciudad que no tengan una consulta guardada.',
    icono: 'bi-globe-americas',
  },
  ...OPCIONES_OTROS_BANCOS,
]
