import { useQuasar } from 'quasar'
import { endpoints } from 'config/api'
import { AxiosHttpRepository } from 'shared/http/infraestructure/AxiosHttpRepository'
import { useAuthenticationStore } from 'stores/authentication'
import { formatearFechaBarra } from 'pages/revisionCreditos/domain/formato'

/**
 * "Forzar nueva consulta": paga una consulta a Equifax aunque ya haya una
 * guardada. Solo con permiso, y siempre se confirma sabiendo el costo y de
 * cuándo es la guardada. Se usa en setup().
 */
export function useForzarEquifax() {
  const $q = useQuasar()
  const axios = AxiosHttpRepository.getInstance()
  const puedeForzar = useAuthenticationStore().can('forzar.consulta_equifax')

  /** Fecha de la consulta guardada; null si no hay, undefined si no se pudo saber */
  async function fechaGuardada(
    identificacion: string
  ): Promise<string | null | undefined> {
    try {
      const response: any = await axios.get(
        axios.getEndpoint(endpoints.consultas_equifax_guardada, {
          identificacion,
        })
      )
      return response.data.consultado_at
    } catch {
      return undefined
    }
  }

  async function confirmarForzar(identificacion: string): Promise<boolean> {
    const fecha = await fechaGuardada(identificacion)
    const guardada = fecha
      ? `Ya hay una consulta guardada del ${formatearFechaBarra(fecha)}, que se puede usar sin costo. `
      : fecha === null
        ? 'Esta identificación todavía no tiene una consulta guardada. '
        : ''

    return new Promise((resolve) =>
      $q
        .dialog({
          title: 'Nueva consulta a Equifax',
          message: `${guardada}La nueva consulta tiene costo y quedará registrada a su nombre. ¿Desea continuar?`,
          cancel: { label: 'Cancelar', flat: true, noCaps: true },
          ok: {
            label: 'Pagar nueva consulta',
            color: 'primary',
            unelevated: true,
            noCaps: true,
          },
        })
        .onOk(() => resolve(true))
        .onCancel(() => resolve(false))
    )
  }

  return { puedeForzar, confirmarForzar }
}
