/**
 * Parámetros de validación de una revisión (ParametrosRevision del backend).
 * Los predeterminados son las reglas vigentes; en Revisión de créditos se
 * pueden editar para una consulta, que se guarda además como copia
 * "Modificadas" en el historial.
 */
export interface ParametrosRevision {
  edad_minima: number
  edad_maxima: number
  meses_iess: number
  meses_ruc: number
  score_minimo: number
}

export const PARAMETROS_PREDETERMINADOS: ParametrosRevision = {
  edad_minima: 23,
  edad_maxima: 60,
  meses_iess: 12,
  meses_ruc: 24,
  score_minimo: 750,
}

/**
 * Check "Validar otros bancos": parámetros fijos para revisar al cliente con
 * las reglas de otros bancos (se guarda como copia "Modificadas").
 */
export const PARAMETROS_OTROS_BANCOS: ParametrosRevision = {
  edad_minima: 21,
  edad_maxima: 60,
  meses_iess: 12,
  meses_ruc: 12,
  score_minimo: 750,
}

// Mismos rangos y opciones que valida el backend
const EDAD_DESDE = 18
const EDAD_HASTA = 75

export const OPCIONES_EDAD = Array.from(
  { length: EDAD_HASTA - EDAD_DESDE + 1 },
  (_, i) => EDAD_DESDE + i
)

export const OPCIONES_MESES_IESS = [
  { label: '3 meses', value: 3 },
  { label: '6 meses', value: 6 },
  { label: '1 año', value: 12 },
  { label: '2+ años', value: 24 },
]

export const OPCIONES_MESES_RUC = [
  { label: '1 año', value: 12 },
  { label: '2 años', value: 24 },
  { label: '3+ años', value: 36 },
]

export const OPCIONES_SCORE = Array.from(
  { length: (950 - 450) / 50 + 1 },
  (_, i) => 450 + i * 50
)

/**
 * Checks "Validar otros bancos" y "Editar parámetros": ocultos porque cada
 * consulta ya incluye Revisión otros bancos. Su función se conserva por si se
 * vuelven a necesitar: con true se muestran a quien tenga el permiso de cada uno.
 */
export const MOSTRAR_CHECKS_PARAMETROS: boolean = false

/** "3 meses", "1 año", "2 años" */
export function textoMeses(meses: number): string {
  if (meses % 12 !== 0) return `${meses} ${meses === 1 ? 'mes' : 'meses'}`
  const anios = meses / 12
  return `${anios} ${anios === 1 ? 'año' : 'años'}`
}

export function sonPredeterminados(p: ParametrosRevision): boolean {
  return (Object.keys(PARAMETROS_PREDETERMINADOS) as (keyof ParametrosRevision)[]).every(
    (clave) => p[clave] === PARAMETROS_PREDETERMINADOS[clave]
  )
}

/** Resumen corto: "Edad 25–65 · IESS 6 meses · RUC 1 año · Score 700" */
export function resumenParametros(p: ParametrosRevision): string {
  return [
    `Edad ${p.edad_minima}–${p.edad_maxima} años`,
    `IESS ${textoMeses(p.meses_iess)}`,
    `RUC ${textoMeses(p.meses_ruc)}`,
    `Score ${p.score_minimo}`,
  ].join(' · ')
}
