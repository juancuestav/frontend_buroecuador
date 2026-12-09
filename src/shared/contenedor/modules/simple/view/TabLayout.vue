<template>
  <q-page padding>
    <transition name="scale" mode="out-in">
      <slot name="modales" />
    </transition>

    <!-- <div class="text-center q-mb-md q-pa-sm bg-grey-2 border-bottom"> -->
    <!-- <small class="block text-bold"> {{ tituloTabla }}</small> -->
    <!-- <q-icon name="bi-app-indicator" class="q-mr-sm"></q-icon> -->
    <!-- <small class="text-grey-9 text-bold">{{ subtituloPagina }}</small> -->
    <!-- </div> -->
    <div v-if="tituloPagina" class="text-h5 text-bold q-mb-md">
      {{ tituloPagina }}
    </div>

    <slot name="encabezado" />

    <!-- Tabs -->
    <q-tabs
      v-model="tabs"
      align="left"
      active-class="tab-active"
      indicator-color="primary"
      dense
      class="border-bottom"
    >
      <q-tab
        v-if="mostrarFormulario"
        name="formulario"
        :label="labelFormulario"
        :class="{ 'tab-inactive': tabs !== 'formulario' }"
        no-caps
      />
      <!-- Pestaña opcional: solo si la pantalla usa el slot "dashboard" -->
      <q-tab
        v-if="$slots.dashboard"
        name="dashboard"
        :label="labelDashboard"
        :class="{ 'tab-inactive': tabs !== 'dashboard' }"
        no-caps
      />
      <q-tab
        v-if="mostrarListado"
        name="listado"
        :label="labelListado"
        :class="{ 'tab-inactive': tabs !== 'listado' }"
        no-caps
      />
      <q-tab
        v-if="mostrarCustomListado"
        name="custom-listado"
        :label="labelCustomListado"
        :class="{ 'tab-inactive': tabs !== 'custom-listado' }"
        no-caps
      />
    </q-tabs>

    <!-- Tab content -->
    <q-tab-panels
      v-model="tabs"
      animated
      transition-prev="scale"
      transition-next="scale"
      class="q-mt-lg glass-layer glass-layer--tabla"
      keep-alive
    >
      <!-- Formulario -->
      <!-- :class="{ 'q-pa-none': full }" -->
      <q-tab-panel name="formulario" class="z-index-10-menos q-pa-none">
        <div class="glass-layer glass-layer--inputs q-pa-md">
          <slot name="formulario" />
        </div>
        <!-- <div :class="{ 'q-pa-md': full }"> -->
        <div
          v-if="mostrarButtonSubmits"
          class="row justify-end q-col-gutter-x-xs q-pa-md"
        >
          <button-submits
            :accion="accion"
            :permitirGuardar="puedeCrear"
            :disabled="storeCargando.cargando"
            :labelGuardar="labelGuardar"
            @cancelar="reestablecer()"
            @editar="editar(entidad, resetFormularioOnUpdate)"
            @eliminar="eliminar(entidad, cbEliminar)"
            @guardar="guardar(entidad)"
          />
        </div>
        <!-- </div> -->
      </q-tab-panel>

      <!-- Dashboard (opcional) -->
      <q-tab-panel v-if="$slots.dashboard" name="dashboard">
        <slot name="dashboard" />
      </q-tab-panel>

      <!-- Listado: essential-table(-pagination) ya se renderiza dentro
      de su propio q-card, que ahora es de vidrio globalmente; no se
      envuelve en otro glass-panel para no anidar dos cards. -->
      <q-tab-panel name="listado">
        <!-- Contenido propio de la pantalla sobre la tabla (p. ej. un resumen) -->
        <slot name="antes-listado" />

        <essential-table-pagination
          v-if="paginate"
          ref="refTabla"
          :titulo="tituloTabla"
          :configuracionColumnas="columnas"
          :datos="listado"
          :permitirConsultar="puedeVer"
          :permitirEditar="puedeEditar"
          :permitirEliminar="puedeEliminar"
          :accion1="accion1"
          :accion2="accion2"
          :accion3="accion3"
          :accion4="accion4"
          :accion5="accion5"
          :accion6="accion6"
          :accion7="accion7"
          :accion8="accion8"
          :accion9="accion9"
          :accion10="accion10"
          :accion1Header="accion1Header"
          :accion2Header="accion2Header"
          :accion3Header="accion3Header"
          :accion4Header="accion4Header"
          :permitirFiltrar="puedeFiltrar"
          :mostrarExportar="puedeExportar"
          :ajustarCeldas="ajustarCeldas"
          @consultar="accionTabla.consultar"
          @editar="accionTabla.editar"
          @eliminar="accionTabla.eliminar"
          @filtrar="filtrarTodos"
          :mixin="mixin"
        >
          <template v-if="$slots['filtros-listado']" #filtros="scope">
            <slot name="filtros-listado" v-bind="scope" />
          </template>
        </essential-table-pagination>

        <essential-table
          v-else
          :titulo="tituloTabla"
          :configuracionColumnas="columnas"
          :datos="listado"
          :permitirConsultar="puedeVer"
          :permitirEditar="puedeEditar"
          :permitirEliminar="puedeEliminar"
          :accion1="accion1"
          :accion2="accion2"
          :accion3="accion3"
          :accion4="accion4"
          :accion5="accion5"
          :accion6="accion6"
          :accion7="accion7"
          :accion8="accion8"
          :accion9="accion9"
          :accion10="accion10"
          :accion1Header="accion1Header"
          :accion2Header="accion2Header"
          :accion3Header="accion3Header"
          :accion4Header="accion4Header"
          :permitirFiltrar="puedeFiltrar"
          :mostrarExportar="puedeExportar"
          :ajustarCeldas="ajustarCeldas"
          @consultar="accionTabla.consultar"
          @editar="accionTabla.editar"
          @eliminar="accionTabla.eliminar"
          @filtrar="filtrarTodos"
        ></essential-table>
      </q-tab-panel>

      <!-- Custom listado -->
      <q-tab-panel name="custom-listado">
        <slot name="custom-listado" />
      </q-tab-panel>
    </q-tab-panels>
  </q-page>
</template>

<script src="./TabLayout.ts"></script>
