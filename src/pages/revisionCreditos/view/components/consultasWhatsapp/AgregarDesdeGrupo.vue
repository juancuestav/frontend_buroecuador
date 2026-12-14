<template>
  <!-- Alta de varios integrantes a la vez, marcando participantes del grupo en
       WhatsApp. Los que ya son integrantes se muestran sin poder marcarlos. -->
  <div class="agregar-desde-grupo q-pa-md">
    <div class="row items-center q-mb-sm">
      <div class="text-subtitle2 text-bold">Participantes del grupo en WhatsApp</div>
      <q-space />
      <q-btn icon="bi-arrow-clockwise" flat round dense :disable="cargando" @click="cargar(true)">
        <q-tooltip class="bg-dark">Actualizar participantes</q-tooltip>
      </q-btn>
    </div>

    <!-- Altura fija mientras carga: el panel no salta al llegar la lista -->
    <div v-if="cargando" class="lista">
      <q-item v-for="n in 4" :key="n" dense>
        <q-item-section side><q-skeleton type="QCheckbox" size="20px" /></q-item-section>
        <q-item-section><q-skeleton type="text" width="45%" /></q-item-section>
        <q-item-section><q-skeleton type="QInput" height="32px" /></q-item-section>
      </q-item>
    </div>

    <div v-else-if="error" class="text-negative q-py-md">{{ error }}</div>

    <template v-else>
      <div v-if="!encontrado" class="text-orange-9 q-py-sm">
        El número que responde las consultas no está en este grupo de WhatsApp.
      </div>
      <div v-else-if="!pendientes.length && participantes.length" class="text-grey-7 q-py-sm">
        Todos los participantes ya son integrantes del grupo.
      </div>

      <template v-if="participantes.length">
        <q-checkbox
          v-if="pendientes.length"
          class="q-mb-xs"
          :model-value="todos"
          :label="pendientes.length === 1 ? 'Seleccionar el que falta' : `Seleccionar los ${pendientes.length} que faltan`"
          dense
          @update:model-value="marcarTodos"
        />
        <q-list class="lista" separator>
          <q-item v-for="p in participantes" :key="p.numero" dense :class="{ 'text-grey-6': p.integrante }">
            <q-item-section side>
              <q-icon v-if="p.integrante" name="bi-check-circle-fill" color="positive" size="20px" class="q-px-xs">
                <q-tooltip class="bg-dark">Ya es integrante</q-tooltip>
              </q-icon>
              <q-checkbox v-else v-model="seleccion[p.numero]" dense />
            </q-item-section>
            <q-item-section class="col-4">
              <q-item-label>{{ formatearNumero(p.numero) }}</q-item-label>
              <q-item-label caption>
                <span v-if="p.integrante">Ya es integrante: {{ p.integrante }}</span>
                <span v-else-if="p.usuario">Usuario de Buró: {{ p.usuario }}</span>
                <span v-if="p.admin"> · Administrador del grupo</span>
              </q-item-label>
            </q-item-section>
            <q-item-section>
              <q-input
                v-if="!p.integrante"
                v-model="nombres[p.numero]"
                placeholder="Nombre"
                :disable="!seleccion[p.numero]"
                :error="!!seleccion[p.numero] && !nombres[p.numero]?.trim()"
                hide-bottom-space
                dense
                outlined
              />
            </q-item-section>
          </q-item>
        </q-list>
      </template>

      <div v-if="sinNumero" class="text-caption text-grey-7 q-mt-sm">
        {{ sinNumero === 1 ? '1 participante no muestra' : `${sinNumero} participantes no muestran` }}
        su número en WhatsApp y no se {{ sinNumero === 1 ? 'puede' : 'pueden' }} agregar.
      </div>
    </template>

    <div class="row justify-end q-gutter-sm q-mt-md">
      <q-btn label="Cancelar" no-caps flat @click="emit('cerrar')" />
      <q-btn
        color="primary"
        :label="marcados.length > 1 ? `Agregar ${marcados.length} integrantes` : 'Agregar integrante'"
        :disable="!marcados.length || faltanNombres"
        :loading="guardando"
        no-caps
        unelevated
        @click="guardar"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useNotificaciones } from 'shared/notificaciones'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import { formatearNumero, ParticipanteWhatsapp } from '../../../domain/ConsultaWhatsapp'
import { consultasWhatsappApi } from '../../../infraestructure/consultasWhatsappApi'

const props = defineProps<{ grupoId: number }>()
const emit = defineEmits<{
  (e: 'cerrar'): void
  // Se dieron de alta integrantes: el diálogo recarga el grupo
  (e: 'agregados'): void
}>()

const { notificarCorrecto, notificarError } = useNotificaciones()

const participantes = ref<ParticipanteWhatsapp[]>([])
const sinNumero = ref(0)
const encontrado = ref(true)
const cargando = ref(false)
const guardando = ref(false)
const error = ref<string | null>(null)
const seleccion = reactive<Record<string, boolean>>({})
const nombres = reactive<Record<string, string>>({})

const pendientes = computed(() => participantes.value.filter((p) => !p.integrante))
const marcados = computed(() => pendientes.value.filter((p) => seleccion[p.numero]))
const todos = computed(() => pendientes.value.length > 0 && marcados.value.length === pendientes.value.length)
const faltanNombres = computed(() => marcados.value.some((p) => !nombres[p.numero]?.trim()))

async function cargar(actualizar = false) {
  cargando.value = true
  error.value = null
  try {
    const respuesta = await consultasWhatsappApi.participantesWhatsapp(props.grupoId, actualizar)
    participantes.value = respuesta.participantes
    sinNumero.value = respuesta.sin_numero
    encontrado.value = respuesta.encontrado
    // El nombre sugerido es el del usuario de Buró con ese celular
    for (const p of respuesta.participantes) {
      if (nombres[p.numero] === undefined) nombres[p.numero] = p.usuario ?? ''
      if (seleccion[p.numero] === undefined) seleccion[p.numero] = false
    }
  } catch (e) {
    error.value = obtenerMensajeError(e, 'No se pudo obtener los participantes del grupo en WhatsApp.')
  } finally {
    cargando.value = false
  }
}

function marcarTodos(valor: boolean) {
  for (const p of pendientes.value) seleccion[p.numero] = valor
}

async function guardar() {
  guardando.value = true
  try {
    const { mensaje } = await consultasWhatsappApi.guardarIntegrantes(
      props.grupoId,
      marcados.value.map((p) => ({ nombre: nombres[p.numero].trim(), numero: p.numero, user_id: p.user_id }))
    )
    notificarCorrecto(mensaje)
    emit('agregados')
  } catch (e) {
    notificarError(obtenerMensajeError(e, 'No se pudieron agregar los integrantes.'))
  } finally {
    guardando.value = false
  }
}

onMounted(() => cargar())
</script>

<style scoped>
.agregar-desde-grupo {
  border: 1px solid rgba(128, 128, 128, 0.3);
  border-radius: 8px;
}

.lista {
  min-height: 160px;
  max-height: 320px;
  overflow-y: auto;
}
</style>
