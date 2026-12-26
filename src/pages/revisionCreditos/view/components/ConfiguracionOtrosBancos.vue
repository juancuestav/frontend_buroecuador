<template>
  <!-- Botones de Revisión otros bancos para las consultas web y de WhatsApp
       (solo con permiso para configurar) -->
  <div class="q-gutter-y-sm q-py-md no-imprimir">
    <div v-for="opcion in OPCIONES_OTROS_BANCOS" :key="opcion.clave" class="row items-center no-wrap">
      <q-icon :name="opcion.icono" size="24px" class="q-mr-md" />
      <div class="col">
        <div class="text-bold">{{ opcion.titulo }}</div>
        <div class="text-caption text-blue-grey-7">{{ opcion.descripcion }}</div>
      </div>
      <q-toggle
        :model-value="configuracion[opcion.clave]"
        :disable="!cargada || guardando || opcionDeshabilitada(opcion.clave, configuracion)"
        :aria-label="opcion.titulo"
        color="positive"
        @update:model-value="cambiar(opcion.clave, $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useNotificaciones } from 'shared/notificaciones'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import {
  ConfiguracionOtrosBancos,
  OPCIONES_OTROS_BANCOS,
  opcionDeshabilitada,
} from '../../domain/OtrosBancos'
import { configuracionOtrosBancosApi } from '../../infraestructure/configuracionOtrosBancosApi'

const { notificarCorrecto, notificarError } = useNotificaciones()

const configuracion = reactive<ConfiguracionOtrosBancos>({
  otros_bancos: false,
  otros_bancos_equifax: false,
})
// Sin la configuración real no se puede cambiar
const cargada = ref(false)
const guardando = ref(false)

onMounted(async () => {
  try {
    Object.assign(configuracion, await configuracionOtrosBancosApi.obtener())
    cargada.value = true
  } catch (error: any) {
    notificarError(obtenerMensajeError(error, 'No se pudo cargar la configuración de Revisión otros bancos.'))
  }
})

async function cambiar(clave: keyof ConfiguracionOtrosBancos, valor: boolean) {
  guardando.value = true
  try {
    const { mensaje, ...valores } = await configuracionOtrosBancosApi.actualizar({ [clave]: valor })
    Object.assign(configuracion, valores)
    notificarCorrecto(mensaje)
  } catch (error: any) {
    notificarError(obtenerMensajeError(error, 'No se pudo guardar la configuración.'))
  } finally {
    guardando.value = false
  }
}
</script>
