<template>
  <!-- Suma participantes del grupo en WhatsApp al turno. Cada asesor es un
       usuario de Buró: se sugiere el que tiene ese celular y, si no hay, se elige. -->
  <div class="agregar-asesores q-pa-md">
    <div class="row items-center q-mb-sm">
      <div class="text-subtitle2 text-bold">Participantes del grupo en WhatsApp</div>
      <q-space />
      <q-btn icon="bi-arrow-clockwise" flat round dense :disable="cargando" @click="cargar(true)">
        <q-tooltip class="bg-dark">Actualizar participantes</q-tooltip>
      </q-btn>
    </div>

    <!-- Alto fijo mientras carga: el panel no salta al llegar la lista -->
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
        El número de Buró no está en este grupo de WhatsApp.
      </div>
      <div v-else-if="!pendientes.length && participantes.length" class="text-grey-7 q-py-sm">
        Todos los participantes ya están en el turno.
      </div>

      <q-list v-if="participantes.length" class="lista" separator>
        <q-item v-for="p in participantes" :key="p.numero" dense :class="{ 'text-grey-6': p.asesor }">
          <q-item-section side>
            <q-icon v-if="p.asesor" name="bi-check-circle-fill" color="positive" size="20px" class="q-px-xs">
              <q-tooltip class="bg-dark">Ya está en el turno</q-tooltip>
            </q-icon>
            <q-checkbox v-else v-model="seleccion[p.numero]" dense />
          </q-item-section>
          <q-item-section class="col-4">
            <q-item-label>{{ formatearNumero(p.numero) }}</q-item-label>
            <q-item-label caption>
              <span v-if="p.asesor">En el turno: {{ p.asesor }}</span>
              <span v-else-if="p.usuario">Usuario sugerido por su celular</span>
              <span v-else>Ningún usuario tiene este celular</span>
              <span v-if="p.admin"> · Admin. del grupo</span>
            </q-item-label>
          </q-item-section>
          <q-item-section>
            <q-select
              v-if="!p.asesor"
              v-model="usuarioDe[p.numero]"
              :options="opcionesUsuarios"
              option-value="id"
              option-label="nombre"
              :placeholder="usuarioDe[p.numero] ? undefined : 'Elija el usuario de Buró'"
              :disable="!seleccion[p.numero]"
              :error="!!seleccion[p.numero] && !usuarioDe[p.numero]"
              emit-value
              map-options
              use-input
              input-debounce="0"
              hide-bottom-space
              dense
              outlined
              @filter="filtrarUsuarios"
            >
              <template #option="{ itemProps, opt }">
                <q-item v-bind="itemProps">
                  <q-item-section>
                    <q-item-label>{{ opt.nombre }}</q-item-label>
                    <q-item-label caption>{{ opt.cedula || 'Sin cédula' }}</q-item-label>
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </q-item-section>
        </q-item>
      </q-list>

      <div v-if="sinNumero" class="text-caption text-grey-7 q-mt-sm">
        {{ sinNumero === 1 ? '1 participante no muestra' : `${sinNumero} participantes no muestran` }}
        su número en WhatsApp y no se {{ sinNumero === 1 ? 'puede' : 'pueden' }} agregar.
      </div>
    </template>

    <div class="row justify-end q-gutter-sm q-mt-md">
      <q-btn label="Cancelar" no-caps flat @click="emit('cerrar')" />
      <q-btn
        color="primary"
        :label="marcados.length > 1 ? `Agregar ${marcados.length} asesores` : 'Agregar asesor'"
        :disable="!marcados.length || faltanUsuarios"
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
import { formatearNumero } from 'shared/whatsapp/gruposWhatsapp'
import { ParticipanteAsignacion, UsoAsignacion, UsuarioAsignable } from 'shared/gruposAsignacion/GrupoAsignacion'
import { gruposAsignacionApi } from 'shared/gruposAsignacion/gruposAsignacionApi'

const props = defineProps<{ uso: UsoAsignacion; usuarios: UsuarioAsignable[] }>()
const emit = defineEmits<{
  (e: 'cerrar'): void
  // Se sumaron asesores: el diálogo recarga el turno
  (e: 'agregados'): void
}>()

const { notificarCorrecto, notificarError } = useNotificaciones()

const participantes = ref<ParticipanteAsignacion[]>([])
const sinNumero = ref(0)
const encontrado = ref(true)
const cargando = ref(false)
const guardando = ref(false)
const error = ref<string | null>(null)
const seleccion = reactive<Record<string, boolean>>({})
const usuarioDe = reactive<Record<string, number | null>>({})
const busqueda = ref('')

const pendientes = computed(() => participantes.value.filter((p) => !p.asesor))
const marcados = computed(() => pendientes.value.filter((p) => seleccion[p.numero]))
const faltanUsuarios = computed(() => marcados.value.some((p) => !usuarioDe[p.numero]))

const opcionesUsuarios = computed(() => {
  const texto = busqueda.value.trim().toLowerCase()
  if (!texto) return props.usuarios
  return props.usuarios.filter((u) => `${u.nombre} ${u.cedula ?? ''}`.toLowerCase().includes(texto))
})

function filtrarUsuarios(valor: string, actualizar: (fn: () => void) => void) {
  actualizar(() => (busqueda.value = valor))
}

async function cargar(actualizar = false) {
  cargando.value = true
  error.value = null
  try {
    const respuesta = await gruposAsignacionApi.participantesWhatsapp(props.uso, actualizar)
    participantes.value = respuesta.participantes
    sinNumero.value = respuesta.sin_numero
    encontrado.value = respuesta.encontrado
    for (const p of respuesta.participantes) {
      if (usuarioDe[p.numero] === undefined) usuarioDe[p.numero] = p.user_id
      if (seleccion[p.numero] === undefined) seleccion[p.numero] = false
    }
  } catch (e) {
    error.value = obtenerMensajeError(e, 'No se pudo obtener los participantes del grupo en WhatsApp.')
  } finally {
    cargando.value = false
  }
}

async function guardar() {
  guardando.value = true
  try {
    const { mensaje } = await gruposAsignacionApi.agregarAsesores(
      props.uso,
      marcados.value.map((p) => ({ numero: p.numero, user_id: usuarioDe[p.numero] as number }))
    )
    notificarCorrecto(mensaje)
    emit('agregados')
  } catch (e) {
    notificarError(obtenerMensajeError(e, 'No se pudieron agregar los asesores.'))
  } finally {
    guardando.value = false
  }
}

onMounted(() => cargar())
</script>

<style scoped>
.agregar-asesores {
  border: 1px solid rgba(128, 128, 128, 0.3);
  border-radius: 8px;
}

.lista {
  min-height: 160px;
  max-height: 320px;
  overflow-y: auto;
}
</style>
