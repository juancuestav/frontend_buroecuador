import { ColumnConfig } from 'components/tables/domain/ColumnConfig'
import { CreditoEnLinea } from './CreditoEnLinea'

// "estado" y "observacion" tienen plantillas propias en EssentialTablePagination:
// por eso la columna usa estado_texto
export const configuracionColumnasCreditosEnLinea: ColumnConfig<CreditoEnLinea>[] = [
  { name: 'created_at', field: 'created_at', label: 'Fecha de creación', align: 'left' },
  { name: 'identificacion', field: 'identificacion', label: 'Cédula', align: 'left' },
  { name: 'nombres', field: 'nombres', label: 'Nombre', align: 'left' },
  { name: 'celular', field: 'celular', label: 'Celular', align: 'left' },
  { name: 'ciudad', field: 'ciudad', label: 'Ciudad', align: 'left' },
  {
    name: 'estado_texto',
    field: 'estado_texto',
    label: 'Calificación',
    align: 'left',
    // Colores en CreditosEnLineaPage.vue (estilos globales de la tabla)
    classes: (fila: CreditoEnLinea) => `estado-credito-linea estado-credito-linea--${fila.estado_clave}`,
  },
  { name: 'asesor', field: 'asesor', label: 'Asesor', align: 'left' },
  { name: 'puntaje', field: 'puntaje', label: 'Puntaje', align: 'center' },
]
