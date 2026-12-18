import { ColumnConfig } from 'components/tables/domain/ColumnConfig'
import { RevisionCreditoHistorial } from './RevisionCreditoHistorial'
import { COLOR_MODIFICADAS, COLOR_OTROS_BANCOS } from './ParametrosRevision'

// Validador en bancos: sin respuesta del asesor, en gris; con respuestas, todas (una por línea) tal cual
const claseBanco = (valor: string | null) =>
  valor === 'Pendiente' || valor === 'Sin respuesta' ? 'text-grey-7 text-italic' : ''

const CLASES_RESULTADO: Record<string, string> = {
  CALIFICA: 'text-positive text-bold',
  'NO CALIFICA': 'text-negative text-bold',
  'PERFIL NO ELEGIBLE': 'text-orange-9 text-bold',
  'PENDIENTE EQUIFAX': 'text-blue-grey-7 text-bold',
}

export const configuracionColumnasRevisionesCredito: ColumnConfig<RevisionCreditoHistorial>[] =
  [
    {
      name: 'created_at',
      field: 'created_at',
      label: 'Fecha',
      align: 'left',
    },
    {
      name: 'identificacion',
      field: 'identificacion',
      label: 'Identificación',
      align: 'left',
    },
    {
      name: 'nombres',
      field: 'nombres',
      label: 'Nombres',
      align: 'left',
    },
    {
      name: 'resultado',
      field: 'resultado',
      label: 'Resultado',
      align: 'left',
      classes: (fila: RevisionCreditoHistorial) =>
        CLASES_RESULTADO[fila.resultado ?? ''] ?? '',
      // Consulta evaluada con parámetros de validación editados
      etiqueta: (fila: RevisionCreditoHistorial) => {
        if (fila.otros_bancos) return { texto: 'Otros Bancos', color: COLOR_OTROS_BANCOS }
        return fila.modificada ? { texto: 'Modificadas', color: COLOR_MODIFICADAS } : null
      },
    },
    {
      name: 'score',
      field: 'score',
      label: 'Score',
      align: 'left',
    },
    {
      name: 'equifax',
      field: 'equifax',
      label: 'Equifax',
      align: 'left',
    },
    {
      name: 'asesor',
      field: 'asesor',
      label: 'Asesor',
      align: 'left',
    },
    {
      name: 'pertenece_a',
      field: 'pertenece_a',
      label: 'Pertenece a',
      align: 'left',
    },
    {
      name: 'banco_pichincha',
      field: 'banco_pichincha',
      label: 'Pichincha',
      align: 'left',
      style: 'max-width: 260px; white-space: pre-line',
      classes: (fila: RevisionCreditoHistorial) => claseBanco(fila.banco_pichincha),
    },
    {
      name: 'banco_guayaquil',
      field: 'banco_guayaquil',
      label: 'Guayaquil',
      align: 'left',
      style: 'max-width: 260px; white-space: pre-line',
      classes: (fila: RevisionCreditoHistorial) => claseBanco(fila.banco_guayaquil),
    },
  ]
