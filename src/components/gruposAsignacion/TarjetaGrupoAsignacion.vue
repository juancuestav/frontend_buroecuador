<template>
  <!-- Resumen del grupo de WhatsApp y del turno de asesores de un uso, con el
       acceso a administrarlos. Solo lo ve quien puede administrarlos
       (ADMINISTRADOR); para el resto no ocupa espacio. -->
  <div v-if="puedeAdministrar" class="glass-layer glass-layer--inputs row items-center no-wrap q-pa-md tarjeta-asignacion">
    <q-icon name="bi-whatsapp" size="24px" :color="estado.color" class="q-mr-md" />
    <div class="col">
      <div class="text-bold">Avisos por WhatsApp y turno de asesores</div>
      <div v-if="cargando && !detalle" class="q-mt-xs"><q-skeleton type="text" width="55%" /></div>
      <div v-else class="text-caption" :class="estado.clase">{{ estado.texto }}</div>
    </div>
    <q-btn
      :icon="grupo ? 'bi-sliders' : 'bi-plus-lg'"
      :label="grupo ? 'Administrar' : 'Configurar'"
      color="primary"
      no-caps
      :outline="!!grupo && estado.color !== 'warning'"
      :unelevated="!grupo || estado.color === 'warning'"
      @click="dialogo = true"
    />
    <dialogo-grupo-asignacion v-model="dialogo" :uso="uso" @cambio="cargar" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAuthenticationStore } from 'stores/authentication'
import {
  asesoresEnTurno,
  DetalleAsignacion,
  PERMISO_ADMINISTRAR_ASIGNACION,
  UsoAsignacion,
} from 'shared/gruposAsignacion/GrupoAsignacion'
import { gruposAsignacionApi } from 'shared/gruposAsignacion/gruposAsignacionApi'
import DialogoGrupoAsignacion from './DialogoGrupoAsignacion.vue'

const props = defineProps<{ uso: UsoAsignacion }>()

const puedeAdministrar = useAuthenticationStore().can(PERMISO_ADMINISTRAR_ASIGNACION)

const detalle = ref<DetalleAsignacion | null>(null)
const cargando = ref(false)
const error = ref(false)
const dialogo = ref(false)

const grupo = computed(() => detalle.value?.grupo ?? null)

/** Una línea con lo importante: a dónde van los avisos y a quién le toca */
const estado = computed(() => {
  if (error.value) return { texto: 'No se pudo cargar el turno.', color: 'grey-6', clase: 'text-grey-7' }
  const g = grupo.value
  if (!g) {
    return { texto: 'Sin grupo: los avisos no se envían ni se asignan.', color: 'warning', clase: 'text-orange-9' }
  }
  if (!g.activo) {
    return { texto: `Grupo «${g.nombre}» inactivo: los avisos no se envían.`, color: 'warning', clase: 'text-orange-9' }
  }
  const activos = asesoresEnTurno(g)
  if (!activos.length) {
    return { texto: `Grupo «${g.nombre}» sin asesores en turno: los avisos no se asignan.`, color: 'warning', clase: 'text-orange-9' }
  }
  const proximo = g.asesores.find((a) => a.id === g.proximo_asesor_id)
  const cuantos = activos.length === 1 ? '1 asesor en turno' : `${activos.length} asesores en turno`
  return {
    texto: `Grupo «${g.nombre}» · ${cuantos} · Próximo: ${proximo?.nombre ?? '—'}`,
    color: 'positive',
    clase: 'text-blue-grey-7',
  }
})

async function cargar() {
  cargando.value = true
  error.value = false
  try {
    detalle.value = await gruposAsignacionApi.obtener(props.uso)
  } catch {
    error.value = true
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  if (puedeAdministrar) cargar()
})
</script>

<style scoped>
.tarjeta-asignacion {
  gap: 8px;
}
</style>
