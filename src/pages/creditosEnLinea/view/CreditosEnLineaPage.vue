<template>
  <tab-layout
    :mixin="mixin"
    :configuracionColumnas="configuracionColumnasCreditosEnLinea"
    titulo-pagina="Créditos en línea"
    label-listado="Créditos en línea"
    :mostrar-formulario="false"
    :mostrar-button-submits="false"
    :permitir-consultar="false"
    :permitir-editar="false"
    :permitir-eliminar="false"
    :puede-exportar="false"
    :accion1="accionConsultar"
    :accion2="accionEditar"
    :accion3="accionRevision"
    paginate
  >
    <!-- Grupo y turno de asesores de los avisos, y checks de Créditos en línea
         (solo el Administrador) -->
    <template #encabezado>
      <tarjeta-grupo-asignacion uso="solicitudes_credito_en_linea" class="q-mb-md" />
      <div v-if="puedeConfigurar" class="glass-layer glass-layer--inputs q-pa-md q-mb-md q-gutter-y-sm">
        <div v-for="opcion in OPCIONES_CONFIGURACION" :key="opcion.clave" class="row items-center no-wrap">
          <q-icon :name="opcion.icono" size="24px" class="q-mr-md" />
          <div class="col">
            <div class="text-bold">{{ opcion.titulo }}</div>
            <div class="text-caption text-blue-grey-7">{{ opcion.descripcion }}</div>
          </div>
          <q-toggle
            :model-value="configuracion[opcion.clave]"
            :disable="guardandoConfiguracion || opcionDeshabilitada(opcion.clave, configuracion)"
            color="positive"
            @update:model-value="cambiarConfiguracion(opcion.clave, $event)"
          />
        </div>
      </div>
    </template>

    <template #antes-listado>
      <div class="row justify-end q-mb-md">
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="bi-file-earmark-excel"
          label="Exportar a Excel"
          :loading="exportando"
          @click="exportar"
        />
      </div>
      <pestanas-conteo class="q-mb-md" :model-value="grupo" :opciones="pestanas" @update:model-value="cambiarGrupo" />
    </template>

    <template #filtros-listado="{ recargar }">
      <template v-if="puedeVerTodos">
        <div class="col-12 col-sm-6 col-md">
          <label class="q-mb-sm block">Asesor</label>
          <q-select
            v-model="filtroAsesor"
            :options="asesores"
            option-value="id"
            option-label="nombre"
            :display-value="filtroAsesor ? undefined : 'Todos'"
            :disable="filtroSinAsesor"
            emit-value
            map-options
            clearable
            dense
            outlined
            @update:model-value="filtrar(recargar)"
          />
        </div>
        <div class="col-12 col-sm-6 col-md-auto column justify-end">
          <q-checkbox v-model="filtroSinAsesor" label="Sin asesor" dense @update:model-value="filtrar(recargar)" />
        </div>
      </template>
      <div class="col-12 col-sm-6 col-md">
        <label class="q-mb-sm block">Ciudad</label>
        <q-input
          v-model="filtroCiudad"
          placeholder="Todas"
          clearable
          dense
          outlined
          debounce="400"
          @update:model-value="filtrar(recargar)"
        />
      </div>
      <filtro-rango-fechas v-model:desde="filtroDesde" v-model:hasta="filtroHasta" @cambio="filtrar(recargar)" />
    </template>

    <template #modales>
      <!-- TabLayout envuelve este slot en un <transition>, que solo admite un hijo -->
      <div>
        <dialogo-credito-en-linea
          v-model="dialogoCredito"
          :credito="creditoAbierto"
          :editable="modoEditar"
          :asesores="asesores"
          @guardado="alGuardar"
        />
        <dialogo-revision-credito-en-linea
          v-model="dialogoRevision"
          :credito-id="creditoAbierto?.id ?? null"
          @actualizada="recargarListado"
        />
      </div>
    </template>
  </tab-layout>
</template>

<script src="./CreditosEnLineaPage.ts"></script>

<!-- Global (sin scoped): colores de la columna Calificación en la tabla -->
<style lang="scss">
.estado-credito-linea {
  font-weight: 600;
}
.estado-credito-linea--califica { color: #43a047; }
.estado-credito-linea--no_califica { color: #e53935; }
.estado-credito-linea--no_elegible { color: #fb8c00; }
.estado-credito-linea--pendiente_equifax { color: #1e88e5; }
/* Texto de varias palabras: que se ajuste en lugar de ensanchar la tabla */
.motivo-no-elegible {
  white-space: normal !important;
  min-width: 220px;
  max-width: 320px;
}
</style>
