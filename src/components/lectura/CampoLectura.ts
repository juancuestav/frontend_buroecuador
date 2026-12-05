/** Campo de solo lectura de CamposLectura: etiqueta y valor */
export interface CampoLectura {
  etiqueta: string
  valor: string | number | null | undefined
  // Columnas que ocupa (por defecto col-12 col-sm-6 col-md-4)
  clase?: string
  resaltar?: boolean
}
