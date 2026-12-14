<template>
  <!-- Elige un grupo de WhatsApp de los que tiene el número de Buró. Los ya
       registrados se ven pero no se pueden elegir. Cada pantalla pasa su propia
       función de carga (marca los registrados según sus tablas). -->
  <div>
    <q-select
      :model-value="modelValue || null"
      :options="opciones"
      option-value="jid"
      :option-label="etiqueta"
      option-disable="registrado"
      :loading="cargando"
      :placeholder="modelValue ? undefined : 'Buscar por nombre del grupo'"
      :hint="modelValue ? `Identificador: ${modelValue}` : hint"
      use-input
      input-debounce="0"
      emit-value
      map-options
      clearable
      dense
      outlined
      @filter="filtrar"
      @update:model-value="elegir"
    >
      <template #option="{ itemProps, opt }">
        <q-item v-bind="itemProps">
          <q-item-section avatar>
            <q-icon name="bi-whatsapp" :color="opt.registrado ? 'grey-6' : 'positive'" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ etiqueta(opt) }}</q-item-label>
            <q-item-label caption>
              {{ opt.participantes != null ? `${opt.participantes} participantes` : opt.jid }}
            </q-item-label>
          </q-item-section>
          <q-item-section v-if="opt.registrado" side>
            <q-badge color="grey-6" :label="`Ya registrado: ${opt.nombre_registrado}`" />
          </q-item-section>
        </q-item>
      </template>
      <template #no-option>
        <q-item>
          <q-item-section class="text-grey-7">
            {{ cargando ? 'Cargando grupos…' : 'No hay grupos con ese nombre.' }}
          </q-item-section>
        </q-item>
      </template>
      <template #after>
        <q-btn icon="bi-arrow-clockwise" flat round dense :disable="cargando" @click="cargar(true)">
          <q-tooltip class="bg-dark">Actualizar la lista de grupos</q-tooltip>
        </q-btn>
      </template>
    </q-select>
    <div v-if="aviso" class="text-caption text-orange-9 q-mt-xs">{{ aviso }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { obtenerMensajeError } from 'shared/http/obtenerMensajeError'
import { GrupoWhatsappDisponible, ListaGruposWhatsapp, nombreGrupoWhatsapp } from 'shared/whatsapp/gruposWhatsapp'

const props = withDefaults(
  defineProps<{
    // JID del grupo elegido
    modelValue?: string | null
    // Trae la lista (actualizar: vuelve a pedirla a WhatsApp)
    cargarGrupos: (actualizar: boolean) => Promise<ListaGruposWhatsapp>
    hint?: string
  }>(),
  { hint: 'Grupos en los que está el número de Buró.' }
)
const emit = defineEmits<{
  (e: 'update:modelValue', jid: string | null): void
  // Grupo elegido completo (para tomar su nombre), o null al limpiar
  (e: 'elegir', grupo: GrupoWhatsappDisponible | null): void
  // Algún grupo registrado cambió de nombre en WhatsApp: la pantalla recarga
  (e: 'renombrados'): void
}>()

const grupos = ref<GrupoWhatsappDisponible[]>([])
const cargando = ref(false)
const aviso = ref<string | null>(null)
const busqueda = ref('')

const opciones = computed(() => {
  const texto = busqueda.value.trim().toLowerCase()
  if (!texto) return grupos.value
  return grupos.value.filter((g) => `${g.nombre ?? ''} ${g.jid}`.toLowerCase().includes(texto))
})

function etiqueta(g: GrupoWhatsappDisponible | string): string {
  return typeof g === 'string' ? g : nombreGrupoWhatsapp(g)
}

async function cargar(actualizar = false) {
  cargando.value = true
  aviso.value = null
  try {
    const respuesta = await props.cargarGrupos(actualizar)
    grupos.value = respuesta.grupos
    if (respuesta.renombrados) emit('renombrados')
    if (respuesta.incompleto) aviso.value = 'La lista puede estar incompleta. Actualícela en unos minutos.'
  } catch (error) {
    grupos.value = []
    aviso.value = obtenerMensajeError(error, 'No se pudo obtener la lista de grupos de WhatsApp.')
  } finally {
    cargando.value = false
  }
}

function filtrar(valor: string, actualizar: (fn: () => void) => void) {
  actualizar(() => (busqueda.value = valor))
}

function elegir(jid: string | null) {
  emit('update:modelValue', jid)
  emit('elegir', grupos.value.find((g) => g.jid === jid) ?? null)
}

onMounted(() => cargar())
</script>
