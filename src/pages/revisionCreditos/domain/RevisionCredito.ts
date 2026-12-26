// Respuesta de GET/POST api/revision-creditos (RevisionCreditoResource del backend)
import { ParametrosRevision } from './ParametrosRevision'

// sin_score: solo Revisión otros bancos, cuando no puede pagar una consulta a Equifax
export type EstadoRevision = 'no_elegible' | 'pendiente_equifax' | 'finalizada' | 'sin_score'
export type ResultadoRevision = 'califica' | 'no_califica' | 'no_elegible' | 'pendiente_equifax'
export type PasoRevision = 'ed' | 'laboral'
export type ClaveValidacion = 'ed' | 'instruccion' | 'iess' | 'ruc' | 'n'
export type EstadoValidacion =
  | 'cumple'
  | 'no_cumple'
  | 'autorizada'
  | 'no_evaluada'
  // Instrucción distinta de superior: no cambia el RUC mínimo
  | 'no_aplica'

export interface Validacion {
  clave: ClaveValidacion
  titulo: string
  estado: EstadoValidacion
  cumple: boolean
  detalle: string | null
}

export interface Autorizacion {
  paso: PasoRevision
  usuario: string | null
  fecha: string | null
  // Revisión en la que se autorizó, si se recordó de otra
  revision_id?: number | null
}

export interface ClienteRevision {
  cedula: string
  nombres: string | null
  fecha_nacimiento: string | null
  edad: number | null
  estado_civil: string | null
  es_casado: boolean
  conyuge: { nombres: string | null; cedula: string | null } | null
}

// Tipo de afiliación deducido del tipo de empleador y del cargo (solo 'general' pasa)
export type TipoAfiliacion =
  | 'general'
  | 'campesino'
  | 'voluntario'
  | 'hogar'
  | 'sin_dependencia'
  | 'ruc_propio'

export interface AfiliacionIess {
  empresa: string | null
  ruc_empleador: string | null
  tipo_empresa: string | null
  cargo: string | null
  sueldo: number | null
  fecha_ingreso: string | null
  // La base del IESS solo trae afiliaciones vigentes: casi siempre viene vacía
  fecha_salida: string | null
  // Último día del mes de corte de la base del IESS
  fecha_corte: string | null
  vigente: boolean
  tipo_afiliacion: TipoAfiliacion
  tipo_afiliacion_texto: string
  tiempo_completo: boolean
  // Por qué no califica por tipo o jornada (la antigüedad va aparte)
  motivo_no_califica: string | null
  // Años al corte (o a la fecha de la revisión si es anterior)
  anios: number | null
  // Meses completos, para antigüedades menores a un año
  meses?: number | null
  cumple_antiguedad: boolean
  califica: boolean
}

export interface RucCliente {
  numero: string | null
  razon_social: string | null
  estado: string
  vigente: boolean
  fecha_inicio_actividades: string | null
  fecha_reinicio_actividades: string | null
  fecha_base: string | null
  actividad: string | null
  anios: number | null
  meses?: number | null
  cumple_antiguedad: boolean
}

export interface RucEquifax {
  numero: string | null
  estado: string | null
  clase: string | null
  actividad: string | null
  codigo_ciiu: string | null
  fecha_inicio_actividades: string | null
  fecha_suspension_definitiva: string | null
  anios: number | null
}

export interface OperacionActiva {
  sistema: 'SB' | 'SEPS' | 'SICOM'
  institucion: string | null
  tipo_credito: string | null
  monto_original: number | null
  saldo: number | null
  por_vencer: number | null
  vencido: number
  ndi: number
  demanda_judicial: number
  cartera_castigada: number
  cuota_mensual: number | null
  // TITULAR, CODEUDOR o GARANTE (tipo_riesgo de Equifax)
  tipo_deudor: string | null
  fecha_apertura: string | null
  fecha_corte: string | null
  fecha_vencimiento: string | null
  dias_morosidad: number | null
  estado: string
}

export interface OperacionReciente {
  institucion: string | null
  tipo_credito: string | null
  estado: string | null
  valor: number | null
  titular: string | null
  codeudor: string | null
  garante: string | null
  fecha_concesion: string
  fecha_vencimiento: string | null
}

export interface DatosEquifax {
  transaction_id: string | null
  score: {
    valor: number | null
    minimo: number
    maximo: number
    tasa_malos: number | null
  }
  score_sobreendeudamiento: {
    valor: number | null
    segmentacion: string | null
    rango: string | null
    probabilidad: number | null
  }
  cuota_mensual: number
  deuda_total: number
  operaciones_activas: OperacionActiva[]
  ultimas_operaciones_12m: OperacionReciente[]
  consultas_buro: {
    total: number
    entidades: { institucion: string | null; consultas: number }[]
  }
  vencimientos: {
    vencido_actual: number
    operaciones_impagas: number
    monto_impago: number
    demanda_judicial: number
    cartera_castigada: number
    fecha_corte: string | null
    por_antiguedad: { rango: string; valor: number }[]
    meses_con_mora_12m: number
  }
}

/** Lo que cambia en Revisión otros bancos respecto de Revisión bancos convenio */
export type EvaluacionOtrosBancos = Pick<
  RevisionCredito,
  | 'estado'
  | 'califica'
  | 'analisis'
  | 'validaciones'
  | 'pasos_incumplidos'
  | 'parametros'
  | 'autorizaciones'
  | 'relacion_laboral'
  | 'puede_continuar'
>

// estado, califica, validaciones… son los de Revisión bancos convenio
export interface RevisionCredito {
  id: number
  identificacion: string
  estado: EstadoRevision
  // Lo que falta autorizar en una no elegible (una sola autorización para todo)
  pasos_incumplidos: PasoRevision[]
  califica: boolean
  analisis: string | null
  // Las dos revisiones juntas: califica si califica en alguna
  resultado?: ResultadoRevision
  calificado_en?: 'convenio' | 'otros_bancos' | 'ambos' | null
  // Nombre de cada revisión en la que calificó
  revisado_en?: string[]
  // Null: Revisión otros bancos no disponible en esta consulta
  otros_bancos?: EvaluacionOtrosBancos | null
  validaciones: Validacion[]
  // Parámetros con los que se evaluó; modificados = copia "Modificadas"
  parametros?: ParametrosRevision & { modificados: boolean; otros_bancos: boolean }
  // Revisión con los parámetros predeterminados de la que se hizo la copia
  revision_base?: { id: number; resultado: string } | null
  autorizaciones: Autorizacion[]
  // Asesor que hizo la consulta
  asesor: string | null
  asesor_id: number | null
  // Asesor al que pertenece ("Pertenece a")
  pertenece_a: string | null
  pertenece_a_id: number | null
  created_at: string
  // Canal de consulta (Web o WhatsApp); null en las de Créditos en línea
  canal?: string | null
  cliente: ClienteRevision
  relacion_laboral: {
    consultada: boolean
    iess: AfiliacionIess[]
    // Fecha de corte de la base del IESS (también cuando no hay afiliación)
    iess_fecha_corte: string | null
    ruc: RucCliente | null
    // RUC según Equifax (informativo, solo si ya se consultó en el paso 4)
    ruc_equifax: RucEquifax | null
  }
  equifax: DatosEquifax | null
  equifax_consultado_at: string | null
  // Usó una consulta guardada, sin costo
  equifax_reutilizada: boolean
  puede_continuar: boolean
}

export const NOMBRE_PASO: Record<PasoRevision, string> = {
  ed: 'Edad',
  laboral: 'Relación laboral (IESS / RUC)',
}

/** Cómo se muestra el estado de cada validación */
export const ESTADOS_VALIDACION: Record<
  EstadoValidacion,
  { icono: string; color: string; tono: string; texto: string }
> = {
  cumple: {
    icono: 'bi-check-circle-fill',
    color: 'positive',
    tono: 'verde',
    texto: 'Cumple',
  },
  no_cumple: {
    icono: 'bi-x-circle-fill',
    color: 'negative',
    tono: 'rojo',
    texto: 'No cumple',
  },
  autorizada: {
    icono: 'bi-person-check-fill',
    color: 'orange-8',
    tono: 'naranja',
    texto: 'Autorizada',
  },
  no_evaluada: {
    icono: 'bi-dash-circle',
    color: 'grey-6',
    tono: 'gris',
    texto: 'No evaluada',
  },
  no_aplica: {
    icono: 'bi-info-circle',
    color: 'grey-6',
    tono: 'gris',
    texto: 'No aplica',
  },
}

/** "Edad: se continuó con autorización (Ana, 2026-12-25 10:00)" */
export const textoAutorizacion = (a: Autorizacion): string => {
  const quien = a.usuario ? ` (${a.usuario}${a.fecha ? ', ' + a.fecha : ''})` : ''
  const origen = a.revision_id ? `, dada en la revisión #${a.revision_id}` : ''
  return `${NOMBRE_PASO[a.paso]}: se continuó con autorización${quien}${origen}`
}

/** Resultado de las dos revisiones juntas */
export const resultadoRevision = (r: RevisionCredito): ResultadoRevision => {
  if (r.resultado) return r.resultado
  if (r.estado === 'no_elegible' || r.estado === 'pendiente_equifax') return r.estado
  return r.califica ? 'califica' : 'no_califica'
}

/** "Edad y Relación laboral (IESS / RUC)" */
export const textoIncumplidos = (revision: RevisionCredito): string =>
  revision.pasos_incumplidos.map((paso) => NOMBRE_PASO[paso]).join(' y ')


// Reporte PDF generado con la respuesta de Equifax de la revisión
export type TipoReporte = 'normal' | 'gold' | 'premium' | 'empresa'

export interface ReporteDisponible {
  tipo_reporte: TipoReporte
  reporte_id: number
  generado_at: string
}

export interface EstadoGeneracionReporte {
  generacion_id: string
  estado: 'en_proceso' | 'completado' | 'error' | 'sin_respuesta'
  reporte_id: number | null
  tipo_reporte: TipoReporte
  reutilizado: boolean
  mensaje: string | null
}
