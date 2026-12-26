import { EstadoRevision, RevisionCredito } from './RevisionCredito'

/** Las dos revisiones de cada consulta */
export type ClaveRevision = 'convenio' | 'otros_bancos'

export const NOMBRE_REVISION: Record<ClaveRevision, string> = {
  convenio: 'Revisión bancos convenio',
  otros_bancos: 'Revisión otros bancos',
}

export interface ConfiguracionOtrosBancos {
  otros_bancos: boolean
  otros_bancos_equifax: boolean
}

/** Botones de Revisión otros bancos (uno por clave), en Revisión de créditos y en Créditos en línea */
export const OPCIONES_OTROS_BANCOS: {
  clave: keyof ConfiguracionOtrosBancos
  titulo: string
  descripcion: string
  icono: string
}[] = [
  {
    clave: 'otros_bancos',
    titulo: 'Activar Revisión otros bancos',
    descripcion:
      'Evalúa cada consulta también con los parámetros de otros bancos. Desactivada, se muestra "Revisión otros bancos no disponible".',
    icono: 'bi-bank',
  },
  {
    clave: 'otros_bancos_equifax',
    titulo: 'Consultar Equifax en Revisión otros bancos',
    descripcion:
      'Permite pagar una consulta a Equifax si no hay una guardada. Desactivado, solo usa la de Revisión bancos convenio o una guardada.',
    icono: 'bi-shield-check',
  },
]

/** Consultar Equifax solo cuenta con la revisión activa */
export const opcionDeshabilitada = (
  clave: string,
  configuracion: ConfiguracionOtrosBancos
): boolean => clave === 'otros_bancos_equifax' && !configuracion.otros_bancos

/** La consulta vista desde Revisión otros bancos; null si no se evaluó */
export function revisionOtrosBancos(revision: RevisionCredito): RevisionCredito | null {
  return revision.otros_bancos ? { ...revision, ...revision.otros_bancos } : null
}

const RESULTADOS: Record<EstadoRevision, string> = {
  no_elegible: 'No elegible',
  pendiente_equifax: 'Pendiente Equifax',
  sin_score: 'Score no consultado',
  finalizada: 'No califica',
}

export function textoResultado(revision: { estado: EstadoRevision; califica: boolean } | null): string {
  if (!revision) return 'No disponible'
  return revision.califica ? 'Califica' : RESULTADOS[revision.estado]
}
