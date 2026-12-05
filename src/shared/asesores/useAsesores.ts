import { onMounted, ref } from 'vue'
import { Endpoint } from 'shared/http/domain/Endpoint'
import { AxiosHttpRepository } from 'shared/http/infraestructure/AxiosHttpRepository'

export interface Asesor {
  id: number
  nombre: string
}

/**
 * Lista de asesores de un módulo (endpoints que responden `{ asesores }`),
 * cargada al montar el componente. Con `habilitado` en false no se pide: la
 * lista solo la ve quien puede filtrar o asignar. Si falla, queda vacía.
 */
export function useAsesores(origen: Endpoint | string, habilitado = true) {
  const asesores = ref<Asesor[]>([])

  async function cargar() {
    if (!habilitado) return
    const axios = AxiosHttpRepository.getInstance()
    const url = typeof origen === 'string' ? origen : axios.getEndpoint(origen)
    try {
      const response: any = await axios.get(url)
      asesores.value = response.data.asesores
    } catch {
      // Sin la lista, cada pantalla usa su alternativa (sin filtro, usuario actual…)
    }
  }

  onMounted(cargar)

  return { asesores, cargar }
}
