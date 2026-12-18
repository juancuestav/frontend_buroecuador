<template>
  <EditarTablaModal
    ref="refEditarModal"
    :configuracionColumnas="configuracionColumnas"
    :fila="fila"
    @limpiar="limpiarFila"
    @guardar="guardarFila"
    :modalMaximized="modalMaximized"
  ></EditarTablaModal>

  <q-table
    flat
    ref="refTable"
    :rows="listado"
    color="primary"
    :columns="configuracionColumnas"
    :grid="grid && $q.screen.xs"
    row-key="id"
    v-model:pagination="pagination"
    :loading="loading"
    :filter="filter"
    binary-state-sort
    no-data-label="Aún no se han agregado elementos"
    :wrap-cells="ajustarCeldas"
    :selection="tipoSeleccion"
    v-model:selected="selected"
    :visible-columns="visibleColumns"
    :separator="$q.screen.xs ? 'horizontal' : separador"
    :hide-bottom="!mostrarFooter"
    :style="[estilos, estiloAlto]"
    class="bg-body-table my-sticky-column-table my-sticky-header-column-table"
    :class="{
      'alto-fijo-desktop': !inFullscreen && altoFijo && !$q.screen.xs,
      'alto-fijo-mobile': !inFullscreen && altoFijo && $q.screen.xs,
      'my-sticky-dynamic2': !inFullscreen && altoFijo,
      'bg-body-table-dark-color': $q.screen.xs && $q.dark.isActive,
      'my-sticky-column-table-dark': $q.dark.isActive,
      'my-sticky-column-table-light': !$q.dark.isActive,
      'my-sticky-column-first-table': primeraColumnaFija,
      'rounded-header': $q.screen.xs,
      'bg-header-table': mostrarFiltros,
    }"
    @request="toSearch"
  >
    <!-- @update:pagination="onRequest" -->
    <!--  virtual-scroll
    :virtual-scroll-item-size="offset" -->
    <!--@virtual-scroll="onScroll" -->
    <template v-slot:no-data="{ message }">
      <div class="full-width row flex-center text-primary q-gutter-sm">
        <q-icon size="2em" name="bi-exclamation-triangle-fill" />
        <span> {{ message }} </span>
      </div>
    </template>

    <template #bottom>
      <!-- <botones-paginacion :scope="scope"> </botones-paginacion> -->
      <!-- <div
        class="row full-width justify-center bg-desenfoque q-py-xs text-center"
      >
        <q-pagination
          v-if="pagination.page"
          v-model="pagination.page"
          :max="pagination.last_page"
          @update:model-value="onRequest"
          input
        />
      </div> -->
      <div class="row full-width justify-center q-py-xs text-center">
        <q-pagination
          v-if="pagination.page && !mostrarFiltros"
          v-model="pagination.page"
          :max="pagination.last_page"
          @update:model-value="onRequest"
          class="border-white q-pa-xs rounded bg-solid"
          input
        />
      </div>
    </template>

    <!-- Editar celdas -->
    <template v-slot:body-cell="props">
      <q-td
        v-if="permitirEditarCeldas && props.col.editable"
        :key="props.col.name"
        :props="props"
        :class="{
          'text-bold': props.col.editable,
          'bg-body': $q.dark.isActive,
        }"
      >
        <!-- <q-popup-edit
          v-model="props.row[props.col.name]"
          v-slot="scope"
          auto-save
          @hide="guardarCeldaEditada(props.row)"
        >
        </q-popup-edit> -->

        <q-input
          v-if="
            props.col.editable &&
            (!props.col.type ||
              ['text', 'number', 'date', 'time'].includes(props.col.type))
          "
          v-model="props.row[props.col.name]"
          :bg-color="$q.dark.isActive ? 'grey-10' : 'grey-3'"
          :type="props.col.type ? props.col.type : 'text'"
          :hint="props.col.hint"
          :disable="disable"
          :placeholder="props.col.placeholder"
          dense
          outlined
        />
        <!-- @keyup.enter="scope.set" -->

        <q-select
          v-if="props.col.type === 'select'"
          v-model="props.row[props.col.name]"
          :options="props.col.options"
          :options-label="(v) => v.label"
          :options-value="(v) => v.value"
          options-dense
          outlined
          dense
          emit-value
          map-options
          :disable="disable"
        />

        <q-select
          v-if="props.col.type === 'select_multiple'"
          v-model="props.row[props.col.name]"
          :options="props.col.options"
          :options-label="(v) => v.label"
          :options-value="(v) => v.value"
          use-chips
          multiple
          options-dense
          outlined
          dense
          emit-value
          map-options
          :disable="disable"
        >
          <template v-slot:option="{ itemProps, opt, selected, toggleOption }">
            <q-item v-bind="itemProps">
              <q-item-section>
                {{ opt.label }}
              </q-item-section>
              <q-item-section side>
                <q-toggle
                  :model-value="selected"
                  @update:model-value="toggleOption(opt)"
                />
              </q-item-section>
            </q-item>
          </template>
        </q-select>

        <q-toggle
          v-if="props.col.type === 'boolean'"
          v-model="props.row[props.col.name]"
          :label="props.row[props.col.name] ? 'SI' : 'NO'"
          keep-color
          :disable="disable"
        />
      </q-td>

      <q-td v-else :props="props">
        <span
          v-if="!['select', 'boolean'].includes(props.col.type)"
          :class="{
            'text-white': $q.dark.isActive,
            'text-dark': !$q.dark.isActive,
          }"
          >{{ props.row[props.col.name] }}</span
        >
        <etiqueta-columna :columna="props.col" :fila="props.row" />
      </q-td>
    </template>

    <!-- Header table -->
    <template v-if="mostrarHeader" v-slot:top="props">
      <transition name="scale" mode="out-in">
        <div
          v-if="mostrarFiltros"
          class="text-bold text-center full-width rounded q-mb-md"
        >
          <q-chip class="bg-solid text-positive">
            <q-icon name="bi-funnel" class="q-mr-sm"></q-icon>
            Modo filtro activado: {{ titulo }}
          </q-chip>
        </div>
      </transition>

      <transition name="scale" mode="out-in">
        <div
          v-if="titulo && !mostrarFiltros"
          class="row text-primary text-subtitle2 q-mb-lg items-center justify-between col-12 text-black"
          :class="{
            'titulo-tabla2': !$q.screen.xs,
            'justify-center': $q.screen.xs,
          }"
        >
          <span>
            <q-icon
              v-if="!$q.screen.xs"
              name="bi-database"
              class="q-mr-sm"
            ></q-icon>
            <span>{{ titulo }}</span>
          </span>
          <span>
            <slot name="custom-header" />
          </span>
        </div>
      </transition>

      <div v-if="permitirBuscar && !mostrarFiltros" class="full-width q-mb-md">
        <!-- Buscar · Columnas · Filtros avanzados · Pantalla completa -->
        <div class="row q-col-gutter-sm items-center">
          <div class="col-12 col-md">
            <q-input
              v-model="filter"
              outlined
              dense
              clearable
              placeholder="Buscar..."
              debounce="300"
              color="primary"
            >
              <template v-slot:append>
                <q-icon name="search"></q-icon>
              </template>
            </q-input>
          </div>

          <!-- En móvil: Columnas y pantalla completa en una fila, filtros avanzados
               debajo a todo el ancho (antes se pisaban) -->
          <div v-if="mostrarColumnasVisibles" class="col col-md-auto">
            <q-select
              v-model="visibleColumns"
              multiple
              outlined
              dense
              options-dense
              :display-value="$q.lang.table.columns"
              emit-value
              map-options
              :options="configuracionColumnas"
              option-value="name"
              options-cover
              class="selector-columnas"
            />
          </div>

          <div
            v-if="$slots.filtros"
            class="col-12 col-sm-auto"
            :class="{ 'order-last': $q.screen.xs }"
          >
            <q-btn
              :class="{ 'full-width': $q.screen.xs }"
              :outline="!filtrosPropiosAbiertos"
              :unelevated="filtrosPropiosAbiertos"
              color="primary"
              no-caps
              icon="bi-sliders"
              :label="
                filtrosPropiosAbiertos
                  ? 'Ocultar filtros avanzados'
                  : 'Mostrar filtros avanzados'
              "
              class="boton-filtros-avanzados"
              :aria-expanded="filtrosPropiosAbiertos"
              @click="filtrosPropiosAbiertos = !filtrosPropiosAbiertos"
            >
              <q-badge
                v-if="filtrosActivos"
                floating
                rounded
                color="negative"
                :label="filtrosActivos"
              >
                <q-tooltip class="bg-dark">
                  {{
                    filtrosActivos === 1
                      ? '1 filtro aplicado'
                      : `${filtrosActivos} filtros aplicados`
                  }}
                </q-tooltip>
              </q-badge>
            </q-btn>
          </div>

          <div v-if="mostrarColumnasVisibles" class="col-auto">
            <q-btn
              flat
              round
              dense
              :icon="
                props.inFullscreen ? 'bi-fullscreen-exit' : 'bi-fullscreen'
              "
              @click="
                () => {
                  props.toggleFullscreen()
                  inFullscreen = !props.inFullscreen
                }
              "
            >
              <q-tooltip class="bg-dark">{{
                props.inFullscreen
                  ? 'Salir de pantalla completa'
                  : 'Abrir en pantalla completa'
              }}</q-tooltip>
            </q-btn>
          </div>
        </div>

        <!-- Filtros propios de cada listado (slot "filtros"), bajo el buscador;
        recargar aplica la búsqueda y filtros.fields -->
        <q-slide-transition v-if="$slots.filtros">
          <div v-show="filtrosPropiosAbiertos">
            <div class="q-pt-md">
              <div class="row q-col-gutter-sm">
                <slot name="filtros" :recargar="toSearch" />
              </div>
            </div>
          </div>
        </q-slide-transition>
      </div>

      <!-- Sin buscador, los filtros propios se muestran siempre -->
      <div
        v-else-if="$slots.filtros && !mostrarFiltros"
        class="row q-col-gutter-sm full-width q-mb-md"
      >
        <slot name="filtros" :recargar="toSearch" />
      </div>

      <div
        class="row full-width justify-between q-col-gutter-x-sm items-center q-mb-md"
      >
        <span class="row items-center text-black">
          {{ '# registros: ' }}
          <q-icon
            name="bi-check-circle-fill"
            color="primary"
            class="q-mx-sm"
          ></q-icon>
          <b>{{ pagination.total }}</b>
        </span>

        <div class="row q-gutter-xs justify-end q-mb-md">
          <transition name="scale" mode="out-in">
            <q-btn-group rounded unelevated>
              <q-btn
                v-if="mostrarFiltros"
                color="blue-grey-8"
                no-caps
                rounded
                unelevated
                @click="agregarFiltro()"
              >
                <q-icon name="bi-plus" size="xs" class="q-mr-sm"></q-icon>
                Agregar filtro</q-btn
              >

              <q-btn
                v-if="mostrarFiltros"
                color="blue-grey-10"
                no-caps
                rounded
                unelevated
                @click="establecerFiltros()"
              >
                <q-icon name="bi-funnel" class="q-mr-sm" size="xs"></q-icon>
                Buscar con filtros</q-btn
              >
            </q-btn-group>
          </transition>

          <!-- <q-btn
            v-if="mostrarFiltros"
            color="grey-8"
            no-caps
            push
            @click="resetearFiltros()"
          >
            <q-icon name="bi-eraser" class="q-mr-sm" size="xs"></q-icon>
            Resetear filtros</q-btn
          > -->
          <q-btn
            v-if="mostrarExportar"
            icon="archive"
            label="Exportar a csv"
            class="bg-body-table hite text-primary"
            no-caps
            rounded
            unelevated
            @click="exportTable"
          />
          <!--<q-btn-dropdown
            v-if="mostrarFiltros"
            split
            color="primary"
            push
            no-caps
            @click="consultarCien"
          >
            <template v-slot:label>
              <div class="row items-center no-wrap">
                <q-icon left name="bi-search" size="xs" />
                <div class="text-center">Consultar</div>
              </div>
            </template>

            <q-list>
              <q-item clickable v-close-popup @click="consultarTodos">
                <q-item-section avatar>
                  <q-icon name="bi-search" size="xs" />
                </q-item-section>
                <q-item-section>
                  <q-item-label>Consultar todos</q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-btn-dropdown> -->

          <!-- :color="mostrarFiltros ? 'negative' : 'white'" -->
          <q-btn
            v-if="permitirFiltrar"
            :class="{
              'text-primary bg-white': !mostrarFiltros,
              'text-negative bg-white': mostrarFiltros,
            }"
            no-caps
            rounded
            unelevated
            @click="toggleFiltros()"
          >
            <q-icon
              :name="mostrarFiltros ? 'bi-eye-slash' : 'bi-eye'"
              class="q-mr-sm"
              size="xs"
            ></q-icon>
            {{ tituloBotonFiltros }}</q-btn
          >
        </div>

        <div class="row full-width justify-center q-py-xs text-center">
          <q-pagination
            v-if="pagination.page && !mostrarFiltros"
            v-model="pagination.page"
            :max="pagination.last_page"
            @update:model-value="onRequest"
            class="border-white q-pa-xs rounded bg-solid"
            input
          />
        </div>
      </div>

      <!-- <q-separator color="red" class="q-py-sm q-my-sm" inset></q-separator>dd -->
      <!-- <q-separator color="grey-4" class=" block full-width q-mb-md" inset></q-separator> -->

      <!-- Filtros -->
      <div class="row col-12">
        <table-filters
          ref="refTableFilters"
          v-if="permitirFiltrar && mostrarFiltros"
          :configuracionColumnas="configuracionColumnas"
          @filtrar="filtrar"
        ></table-filters>
      </div>

      <!-- Botones Header -->
      <div class="row full-width q-gutter-xs">
        <!-- Boton 1 Header -->
        <q-btn
          v-if="extraerVisible(accion1Header, props)"
          :color="accion1Header?.color ?? 'primary'"
          :class="{ 'q-mb-sm': $q.screen.xs, 'full-width': $q.screen.xs }"
          push
          rounded
          no-caps
          @click="accion1Header.accion"
        >
          <q-icon
            :name="extraerIcono(accion1Header) ?? ''"
            size="xs"
            class="q-pr-sm"
          ></q-icon>
          <span>{{ accion1Header.titulo }}</span>
          <q-tooltip v-if="accion1Header.tooltip" class="bg-dark">{{
            accion1Header.tooltip
          }}</q-tooltip>
        </q-btn>

        <!-- Boton 2 Header -->
        <q-btn
          v-if="extraerVisible(accion2Header, props)"
          :color="accion2Header?.color ?? 'primary'"
          :class="{ 'q-mb-sm': $q.screen.xs, 'full-width': $q.screen.xs }"
          push
          rounded
          no-caps
          @click="accion2Header.accion"
        >
          <q-icon
            :name="extraerIcono(accion2Header) ?? ''"
            size="xs"
            class="q-pr-sm"
          ></q-icon>
          <span>{{ accion2Header.titulo }}</span>
          <q-tooltip v-if="accion2Header.tooltip" class="bg-dark">{{
            accion2Header.tooltip
          }}</q-tooltip>
        </q-btn>

        <!-- Boton 3 Header -->
        <q-btn
          v-if="extraerVisible(accion3Header, props)"
          :color="accion3Header?.color ?? 'primary'"
          :class="{ 'q-mb-sm': $q.screen.xs, 'full-width': $q.screen.xs }"
          push
          rounded
          no-caps
          @click="accion3Header.accion"
        >
          <q-icon
            :name="extraerIcono(accion3Header) ?? ''"
            size="xs"
            class="q-pr-sm"
          ></q-icon>
          <span>{{ accion3Header.titulo }}</span>
          <q-tooltip v-if="accion3Header.tooltip" class="bg-dark">{{
            accion3Header.tooltip
          }}</q-tooltip>
        </q-btn>

        <!-- Boton 4 Header -->
        <q-btn
          v-if="extraerVisible(accion4Header, props)"
          :color="accion4Header?.color ?? 'primary'"
          :class="{ 'q-mb-sm': $q.screen.xs, 'full-width': $q.screen.xs }"
          push
          rounded
          no-caps
          @click="accion4Header.accion"
        >
          <q-icon
            :name="extraerIcono(accion4Header) ?? ''"
            size="xs"
            class="q-pr-sm"
          ></q-icon>
          <span>{{ accion4Header.titulo }}</span>
          <q-tooltip v-if="accion4Header.tooltip" class="bg-dark">{{
            accion4Header.tooltip
          }}</q-tooltip>
        </q-btn>

        <!-- Boton 5 Header -->
        <q-btn
          v-if="extraerVisible(accion5Header, props)"
          :color="accion5Header?.color ?? 'primary'"
          :class="{ 'q-mb-sm': $q.screen.xs, 'full-width': $q.screen.xs }"
          push
          rounded
          no-caps
          @click="accion5Header.accion"
        >
          <q-icon
            :name="extraerIcono(accion5Header) ?? ''"
            size="xs"
            class="q-pr-sm"
          ></q-icon>
          <span>{{ accion5Header.titulo }}</span>
          <q-tooltip v-if="accion5Header.tooltip" class="bg-dark">{{
            accion5Header.tooltip
          }}</q-tooltip>
        </q-btn>

        <!-- Boton 6 Header -->
        <q-btn
          v-if="extraerVisible(accion6Header, props)"
          :color="accion6Header?.color ?? 'primary'"
          :class="{ 'q-mb-sm': $q.screen.xs, 'full-width': $q.screen.xs }"
          push
          rounded
          no-caps
          @click="accion6Header.accion"
        >
          <q-icon
            :name="extraerIcono(accion6Header) ?? ''"
            size="xs"
            class="q-pr-sm"
          ></q-icon>
          <span>{{ accion6Header.titulo }}</span>
          <q-tooltip v-if="accion6Header.tooltip" class="bg-dark">{{
            accion6Header.tooltip
          }}</q-tooltip>
        </q-btn>
      </div>
    </template>

    <!-- Botones de acciones Desktop -->
    <template #body-cell-acciones="props">
      <q-td v-if="!$q.screen.xs" :props="props">
        <div class="row inline full-width block q-col-gutter-x-xs text-left">
          <!-- <q-btn-group
            v-if="permitirConsultar || permitirEditar || permitirEliminar"
            rounded
            unelevated
            class="inline text-left"
          >

            <q-btn
              v-if="permitirConsultar"
              class="bg-primary q-px-md"
              dense
              @click="
                consultar({ entidad: props.row, posicion: props.rowIndex })
              "
            >
              <q-icon name="bi-eye" size="xs" color="white"></q-icon>
              <q-tooltip class="bg-dark"> Consultar </q-tooltip>
            </q-btn>


            <q-btn
              v-if="permitirEditar"
              class="bg-secondary q-px-md"
              dense
              @click="editar({ entidad: props.row, posicion: props.rowIndex })"
            >
              <q-icon name="bi-pencil-square" size="xs" color="white"></q-icon>
              <q-tooltip class="bg-dark"> Editar </q-tooltip>
            </q-btn>

            <q-btn
              v-if="permitirEliminar"
              class="bg-negative q-px-md"
              dense
              @click="
                eliminar({ entidad: props.row, posicion: props.rowIndex })
              "
            >
              <q-icon name="bi-trash3" size="xs" color="white"></q-icon>
              <q-tooltip class="bg-dark"> Eliminar </q-tooltip>
            </q-btn>
          </q-btn-group> -->

          <!--<q-btn-group
            v-if="permitirConsultar || permitirEditar || permitirEliminar"
            unelevated
            outline
            class="inline text-left"
          > -->
          <!-- Consultar -->
          <q-btn
            v-if="permitirConsultar"
            color="grey-4"
            class="q-pa-sm q-mr-xs"
            size="sm"
            dense
            outline
            @click="consultar({ entidad: props.row, posicion: props.rowIndex })"
          >
            <q-icon name="bi-eye" color="secondary"></q-icon>
            <q-tooltip class="bg-dark"> Consultar </q-tooltip>
          </q-btn>

          <!-- Editar -->
          <q-btn
            v-if="permitirEditar"
            color="grey-4"
            class="q-pa-sm q-mr-xs"
            size="sm"
            dense
            outline
            no-wrap
            no-caps
            @click="editar({ entidad: props.row, posicion: props.rowIndex })"
          >
            <q-icon name="bi-pencil-square" color="secondary"></q-icon>
            <q-tooltip class="bg-dark"> Editar </q-tooltip>
          </q-btn>

          <!-- Eliminar -->
          <q-btn
            v-if="permitirEliminar"
            color="grey-4"
            outline
            class="q-pa-sm q-mr-xs"
            size="sm"
            dense
            @click="eliminar({ entidad: props.row, posicion: props.rowIndex })"
          >
            <q-icon name="bi-trash3" color="secondary"></q-icon>
            <q-tooltip class="bg-dark"> Eliminar </q-tooltip>
          </q-btn>

          <CustomButtons
            v-if="accion1"
            :desplegarDesde="desplegarDesde"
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
            :accion11="accion11"
            :propsTable="props"
            :listado="listado"
          ></CustomButtons>
        </div>
      </q-td>
    </template>

    <!-- Botones de acciones Mobile (Grid)  -->
    <template v-slot:item="props">
      <q-card
        v-if="$q.screen.xs"
        :class="props.selected ? 'bg-grey-2' : ''"
        class="q-py-xs q-my-none custom-shadows full-width border-bottom no-border srodunded-card"
        :style="props.selected ? 'transform: scale(0.95);' : ''"
      >
        <q-card-section v-if="tipoSeleccion !== 'none'">
          <q-checkbox dense v-model="props.selected" :label="props.row.name" />
        </q-card-section>

        <q-list dense>
          <q-item v-for="col in props.cols" :key="col.name">
            <!-- Clave -->
            <q-item-section>
              <q-item-label>{{ col.label }}</q-item-label>
            </q-item-section>

            <!-- Valor -->
            <q-item-section
              caption
              class="text-right text-grey-7 label-card-table"
            >
              <!-- Separación solo horizontal: q-gutter-sm subía los botones
                   (margen negativo arriba) y tapaban la fila anterior -->
              <div
                v-if="col.name === 'acciones'"
                :props="props"
                class="row inline no-wrap items-center justify-end q-gutter-x-sm"
              >
                <!-- Consultar -->
                <q-btn
                  v-if="permitirConsultar"
                  class="bg-btn-table"
                  round
                  dense
                  @click="
                    consultar({ entidad: props.row, posicion: props.rowIndex })
                  "
                >
                  <q-icon name="bi-eye" size="xs"></q-icon>
                  <q-tooltip class="bg-dark"> Consultar </q-tooltip>
                </q-btn>

                <!-- Editar -->
                <q-btn
                  v-if="permitirEditar"
                  class="bg-btn-table"
                  round
                  color="secondary"
                  dense
                  @click="
                    editar({ entidad: props.row, posicion: props.rowIndex })
                  "
                >
                  <q-icon
                    name="bi-pencil-square"
                    color="white"
                    size="xs"
                  ></q-icon>
                  <q-tooltip class="bg-dark"> Editar </q-tooltip>
                </q-btn>

                <!-- Eliminar -->
                <q-btn
                  v-if="permitirEliminar"
                  class="bg-btn-table"
                  round
                  color="negative"
                  dense
                  @click="
                    eliminar({ entidad: props.row, posicion: props.rowIndex })
                  "
                >
                  <q-icon name="bi-trash3" size="xs"></q-icon>
                  <q-tooltip class="bg-dark"> Eliminar </q-tooltip>
                </q-btn>

                <CustomButtons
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
                  :accion11="accion11"
                  :propsTable="props"
                  :listado="listado"
                ></CustomButtons>
              </div>

              <!-- <q-item-label v-else caption>{{ col.value }}</q-item-label> -->
              <q-item-label v-else>
                <span v-if="col.name === 'pagado'">
                  <q-icon
                    v-if="col.value"
                    name="bi-check"
                    color="positive"
                    size="md"
                  ></q-icon>
                  <q-icon
                    v-else
                    name="bi-x"
                    color="negative"
                    size="md"
                  ></q-icon>
                </span>

                <span v-if="col.name === 'activo'">
                  <q-icon
                    v-if="col.value"
                    name="bi-check-circle-fill"
                    color="positive"
                    size="xs"
                  ></q-icon>
                </span>

                <span v-if="col.name === 'es_ventana'">
                  <q-icon
                    v-if="col.value"
                    name="bi-check-circle-fill"
                    color="positive"
                    size="xs"
                  ></q-icon>
                </span>

                <span v-if="col.name === 'verificado'">
                  <q-icon
                    v-if="col.value"
                    name="bi-check-circle-fill"
                    color="positive"
                    size="xs"
                  ></q-icon>
                  <q-icon
                    v-else
                    name="bi-check-circle"
                    color="grey-6"
                    size="xs"
                  ></q-icon>
                </span>

                <span v-if="col.name === 'finalizado'">
                  <q-icon
                    v-if="col.value"
                    name="bi-check-circle-fill"
                    color="positive"
                    size="xs"
                  ></q-icon>
                  <q-icon
                    v-else
                    name="bi-check-circle"
                    color="grey-6"
                    size="xs"
                  ></q-icon>
                </span>

                <span v-if="col.name === 'es_responsable'">
                  <q-icon
                    v-if="col.value"
                    name="bi-check-circle-fill"
                    color="positive"
                    size="xs"
                  ></q-icon>
                </span>

                <span v-if="col.name === 'es_dosis_unica'">
                  <q-icon
                    v-if="col.value"
                    name="bi-check-circle-fill"
                    color="positive"
                    size="xs"
                  ></q-icon>
                </span>

                <span v-if="col.name === 'tamanio_bytes'">
                  {{ formatBytes(col.value) }}
                </span>

                <span v-if="col.name === 'tiene_subtareas'">
                  <q-icon
                    v-if="col.value"
                    name="bi-check-circle-fill"
                    color="positive"
                    size="sm"
                  ></q-icon>
                </span>

                <span v-if="col.name === 'se_reporto_sicosep'">
                  <q-icon
                    :name="
                      col.value ? 'bi-check-circle-fill' : 'bi-x-circle-fill'
                    "
                    :color="col.value ? 'positive' : 'negative'"
                    size="sm"
                  ></q-icon>
                </span>

                <div :class="{ 'q-mb-xs': $q.screen.xs }">
                  <q-chip
                    v-if="col.value === 'TICKET REASIGNADO'"
                    class="bg-blue-1 text-blue"
                  >
                    <q-icon
                      name="bi-arrow-left-right"
                      size="14px"
                      class="q-mr-xs"
                    ></q-icon>
                    <small>
                      {{ 'TICKET REASIGNADO' }}
                    </small>
                  </q-chip>

                  <q-chip
                    v-if="col.value === 'TICKET PAUSADO'"
                    class="bg-grey-2 text-grey-8"
                  >
                    <q-icon
                      name="bi-pause-circle-fill"
                      color="text-grey-8"
                      class="q-mr-xs"
                      size="14px"
                    ></q-icon>
                    <small>
                      {{ 'TICKET PAUSADO' }}
                    </small>
                  </q-chip>

                  <q-chip
                    v-if="col.value === 'TICKET EJECUTADO'"
                    class="bg-yellow-1 text-yellow-8"
                  >
                    <q-icon
                      name="bi-play-circle-fill"
                      color="text-primary"
                      size="14px"
                      class="q-mr-xs"
                    ></q-icon
                    ><small>{{ 'TICKET EJECUTADO' }}</small>
                  </q-chip>

                  <q-chip
                    v-if="col.value === 'TICKET FINALIZADO'"
                    class="bg-green-1 text-positive"
                  >
                    <q-icon
                      name="bi-check-circle-fill"
                      color="positive"
                      size="14px"
                      class="q-mr-xs"
                    ></q-icon
                    ><small>{{ 'TICKET FINALIZADO' }}</small>
                  </q-chip>
                </div>

                <span
                  v-if="
                    ![
                      'pagado',
                      'activo',
                      'es_ventana',
                      'finalizado',
                      'estado',
                      'es_responsable',
                      'tamanio_bytes',
                      'tiene_subtareas',
                      'observacion',
                      'dado_alta',
                      'es_dosis_unica',
                      'verificado',
                    ].includes(col.name)
                  "
                  >{{ col.value }}</span
                >
                <etiqueta-columna :columna="col" :fila="props.row" />
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card>
    </template>

    <template #body-cell-archivos="props">
      <q-td :props="props">
        <q-btn
          dense
          no-caps
          unelevated
          no-wrap
          class="q-px-sm text-primary border-primary"
          @click="verVisorArchivos({ entidad: props.row })"
        >
          <q-icon name="bi-archive" size="xs" class="q-mr-sm"></q-icon>
          {{ props.value.length + ' archivos' }}
        </q-btn>
      </q-td>
    </template>

    <!-- Estilos de celdas -->
    <template #body-cell-despachado="props">
      <q-td
        :props="props"
        :class="{
          'bg-lime-2': !$q.dark.isActive,
          'bg-green-10': $q.dark.isActive,
        }"
      >
        <q-badge color="positive">
          {{ props.value }}
        </q-badge>
      </q-td>
    </template>

    <template #body-cell-total_cantidad_utilizada="props">
      <q-td
        :props="props"
        class="text-bold"
        :class="{
          'bg-grey-2': !$q.dark.isActive,
          'bg-grey-10': $q.dark.isActive,
        }"
      >
        <!-- <q-badge color="blue-grey-6"> -->
        {{ props.value }}
        <!-- </q-badge> -->
      </q-td>
    </template>

    <template #body-cell-stock_actual="props">
      <q-td
        :props="props"
        :class="{
          'bg-indigo-1': !$q.dark.isActive,
          'bg-indigo-10': $q.dark.isActive,
        }"
      >
        <q-badge color="indigo">
          {{ props.value }}
        </q-badge>
      </q-td>
    </template>

    <template #body-cell-devuelto="props">
      <q-td
        :props="props"
        :class="{
          'bg-lime-2': !$q.dark.isActive,
          'bg-green-10': $q.dark.isActive,
        }"
      >
        <q-badge color="positive">
          {{ props.value }}
        </q-badge>
      </q-td>
    </template>

    <template #body-cell-tamanio_bytes="props">
      <q-td :props="props">
        {{ formatBytes(props.value) }}
      </q-td>
    </template>

    <template #body-cell-cantidad_subtareas="props">
      <q-td>
        <q-chip v-if="props.value" dense class="q-px-md bg-accent-5">
          {{ props.value }}
        </q-chip>
      </q-td>
    </template>

    <template #body-cell-cantidad_adjuntos="props">
      <q-td>
        <q-chip v-if="props.value" dense class="q-px-md bg-light-green-2">
          <b class="text-green-8">{{ props.value }}</b>
        </q-chip>
      </q-td>
    </template>

    <template #body-cell-tipo_trabajo="props">
      <q-td :props="props">
        <span :class="{ 'text-negative text-bold': resaltar(props.value) }">
          {{ props.value }}
        </span>
      </q-td>
    </template>

    <!-- Resumen tendido -->
    <template #body-cell-verificado="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="xs"
        ></q-icon>
      </q-td>
    </template>

    <template #body-cell-es_dosis_unica="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="xs"
        ></q-icon>
      </q-td>
    </template>

    <template #body-cell-firmada="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="xs"
        ></q-icon>
        <q-icon
          v-if="!props.value"
          name="bi-x-circle-fill"
          color="negative"
          size="xs"
        ></q-icon>
      </q-td>
    </template>

    <template #body-cell-tiene_factura="props">
      <q-td :props="props">
        <q-chip v-if="props.value" class="bg-yellow-1">
          <q-icon
            name="bi-circle-fill"
            color="primary"
            class="q-mr-xs"
          ></q-icon>
          SI
        </q-chip>
        <q-chip v-if="!props.value" class="bg-yellow-1">
          <q-icon
            name="bi-circle-fill"
            color="negative"
            class="q-mr-xs"
          ></q-icon>
          NO
        </q-chip>
      </q-td>
    </template>

    <template #body-cell-es_ventana="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="xs"
        ></q-icon>
      </q-td>
    </template>

    <template #body-cell-finalizado="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="xs"
        ></q-icon>
        <q-icon v-else name="bi-check-circle" color="grey-6" size="xs"></q-icon>
      </q-td>
    </template>

    <template #body-cell-es_responsable="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="xs"
        ></q-icon>
      </q-td>
    </template>

    <template #body-cell-pagado="props">
      <q-td :props="props" class="">
        <q-icon
          v-if="props.value"
          name="bi-check"
          color="positive"
          size="md"
        ></q-icon>
        <q-icon v-else name="bi-x" color="negative" size="md"></q-icon>
      </q-td>
    </template>

    <template #body-cell-disponible="props">
      <q-td :props="props" class="">
        <q-chip v-if="props.value" class="bg-green-1">
          <q-icon
            name="bi-circle-fill"
            color="positive"
            class="q-mr-xs"
          ></q-icon
          >Disponible
        </q-chip>
        <q-chip v-else class="bg-pink-1">
          <q-icon
            name="bi-circle-fill"
            color="negative"
            class="q-mr-xs"
          ></q-icon
          >Ocupado
        </q-chip>
      </q-td>
    </template>

    <template #body-cell-se_reporto_sicosep="props">
      <q-td :props="props" class="">
        <q-chip v-if="props.value" class="bg-green-1">
          <q-icon
            name="bi-check-circle-fill"
            color="positive"
            class="q-mr-xs"
          ></q-icon>
        </q-chip>
        <q-chip v-else class="bg-pink-1">
          <q-icon
            name="bi-x-circle-fill"
            color="negative"
            class="q-mr-xs"
          ></q-icon>
        </q-chip>
      </q-td>
    </template>

    <template #body-cell-accion="props">
      <q-td :props="props" class="">
        <q-chip
          v-if="props.value === accionesActivos['asignado']"
          class="bg-green-1"
        >
          <q-icon
            name="bi-circle-fill"
            color="positive"
            class="q-mr-xs"
          ></q-icon
          >Asignado
        </q-chip>
        <q-chip v-else class="bg-pink-1" color="red">
          <q-icon
            name="bi-circle-fill"
            color="negative"
            class="q-mr-xs"
          ></q-icon>
          Devuelto
        </q-chip>
      </q-td>
    </template>

    <template #body-cell-autorizacion="props">
      <q-td :props="props">
        <q-chip
          v-if="props.value === autorizacionesTransacciones['aprobado']"
          :class="{ 'bg-green-1': !$q.dark.isActive }"
        >
          <q-icon
            name="bi-circle-fill"
            color="positive"
            class="q-mr-xs"
          ></q-icon>
          APROBADO
        </q-chip>
        <q-chip
          v-if="props.value === autorizacionesTransacciones['cancelado']"
          :class="{ 'bg-red-1': !$q.dark.isActive }"
        >
          <q-icon
            name="bi-circle-fill"
            color="negative"
            class="q-mr-xs"
          ></q-icon>
          CANCELADO
        </q-chip>
        <q-chip
          v-if="props.value === autorizacionesTransacciones['pendiente']"
          :class="{ 'bg-yellow-1': !$q.dark.isActive }"
        >
          <q-icon
            name="bi-circle-fill"
            color="warning"
            class="q-mr-xs"
          ></q-icon>
          PENDIENTE
        </q-chip>

        <q-chip v-if="props.value === 'SI'" class="bg-yellow-1">
          <q-icon
            name="bi-circle-fill"
            color="primary"
            class="q-mr-xs"
          ></q-icon>
          SI
        </q-chip>
        <q-chip v-if="props.value === 'NO'" class="bg-yellow-1">
          <q-icon
            name="bi-circle-fill"
            color="negative"
            class="q-mr-xs"
          ></q-icon>
          NO
        </q-chip>
      </q-td>
    </template>
    <!-- colores en campo calificacion de proveedores -->
    <template #body-cell-estado_calificado="props">
      <q-td :props="props">
        <q-chip v-if="props.value === estadosCalificacionProveedor.vacio">
          <q-icon name="bi-circle-fill" color="blue-grey-6" class="q-mr-xs" />
          {{ props.value }}
        </q-chip>
        <q-chip
          v-if="props.value === estadosCalificacionProveedor.pendiente"
          :class="{ 'bg-red-2': !$q.dark.isActive }"
        >
          <q-icon name="bi-circle-fill" color="negative" class="q-mr-xs" />
          {{ props.value }}
        </q-chip>
        <q-chip
          v-if="props.value === estadosCalificacionProveedor.parcial"
          :class="{ 'bg-yellow-2': !$q.dark.isActive }"
        >
          <q-icon name="bi-circle-fill" color="warning" class="q-mr-xs" />
          {{ props.value }}
        </q-chip>
        <q-chip
          v-if="props.value === estadosCalificacionProveedor.calificado"
          :class="{ 'bg-green-1': !$q.dark.isActive }"
        >
          <q-icon name="bi-circle-fill" color="positive" class="q-mr-xs" />
          {{ props.value }}
        </q-chip>
      </q-td>
    </template>
    <template #body-cell-facturable="props">
      <q-td :props="props">
        <q-chip
          v-if="props.value == true"
          :class="{ 'bg-green-1': !$q.dark.isActive }"
          ><q-icon name="bi-toggle-on"
        /></q-chip>
        <q-chip v-else :class="{ 'bg-red-1': !$q.dark.isActive }"
          ><q-icon name="bi-toggle-off"
        /></q-chip>
      </q-td>
    </template>
    <template #body-cell-grava_iva="props">
      <q-td :props="props">
        <q-chip
          v-if="props.value == true"
          :class="{ 'bg-green-1': !$q.dark.isActive }"
          ><q-icon name="bi-toggle-on"
        /></q-chip>
        <q-chip v-else :class="{ 'bg-red-1': !$q.dark.isActive }"
          ><q-icon name="bi-toggle-off"
        /></q-chip>
      </q-td>
    </template>
    <!-- corregir esto para que sea dinamico -->
    <template #body-cell-condiciones="props">
      <q-td :props="props">
        <q-chip
          v-if="
            props.value == estadosCondicionesId.nuevo ||
            props.value == estadosCondicionesValue.nuevo
          "
        >
          NUEVO
        </q-chip>
        <q-chip
          v-if="
            props.value == estadosCondicionesId.usado ||
            props.value == estadosCondicionesValue.usado
          "
        >
          USADO
        </q-chip>
        <q-chip
          v-if="
            props.value == estadosCondicionesId.mal_estado ||
            props.value == estadosCondicionesValue.mal_estado
          "
          >MAL ESTADO</q-chip
        >
        <q-chip
          v-if="
            props.value == estadosCondicionesId.danado ||
            props.value == estadosCondicionesValue.danado
          "
          >DAÑADO</q-chip
        >
        <q-chip
          v-if="
            props.value == estadosCondicionesId.buen_estado ||
            props.value == estadosCondicionesValue.buen_estado
          "
          >BUEN ESTADO</q-chip
        >
      </q-td>
    </template>
    <!-- ordenes de compra -->
    <template #body-cell-realizada="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="sm"
        ></q-icon>
        <q-icon
          v-if="!props.value"
          name="bi-x-circle-fill"
          color="negative"
          size="sm"
        ></q-icon>
      </q-td>
    </template>
    <template #body-cell-pagada="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="sm"
        ></q-icon>
        <q-icon
          v-if="!props.value"
          name="bi-x-circle-fill"
          color="negative"
          size="sm"
        ></q-icon>
      </q-td>
    </template>
    <!-- devoluciones de bodega -->
    <template #body-cell-estado_bodega="props">
      <q-td :props="props">
        <q-chip
          v-if="props.value === estadosTransacciones.completa"
          :class="{ 'bg-green-1': !$q.dark.isActive }"
          ><q-icon name="bi-circle-fill" color="positive"></q-icon
          >COMPLETA</q-chip
        >
        <q-chip
          v-if="props.value === estadosTransacciones.parcial"
          :class="{ 'bg-red-1': !$q.dark.isActive }"
        >
          <q-icon
            name="bi-circle-fill"
            color="negative"
            class="q-mr-xs"
          ></q-icon>
          PARCIAL
        </q-chip>
        <q-chip
          v-if="props.value === estadosTransacciones.pendiente"
          :class="{ 'bg-yellow-1': !$q.dark.isActive }"
        >
          <q-icon
            name="bi-circle-fill"
            color="warning"
            class="q-mr-xs"
          ></q-icon>
          PENDIENTE
        </q-chip>
        <q-chip
          v-if="props.value === estadosTransacciones.no_realizada"
          :class="{ 'bg-red-1': !$q.dark.isActive }"
        >
          <!-- One of primary, secondary, accent, dark, positive, negative, info, warning -->
          <q-icon
            name="bi-circle-fill"
            color="negative"
            class="q-mr-xs"
          ></q-icon>
          NO REALIZADA
        </q-chip>
      </q-td>
    </template>

    <template #body-cell-leida="props">
      <q-td :props="props">
        <span v-if="props.value == false || props.value == 0">
          <q-icon class="bi-check-circle-fill" color="grey-4" size="sm">
          </q-icon>
        </span>
        <span v-else>
          <q-icon class="bi-check-circle-fill" color="positive" size="sm">
          </q-icon>
        </span>
      </q-td>
    </template>

    <template #body-cell-estado="props">
      <q-td :props="props">
        <!-- estado retrasado -->
        <q-chip
          v-if="props.value === 'RETRASADO'"
          :class="{ 'bg-orange-2': !$q.dark.isActive }"
          class="text-orange-6 q-mx-none"
        >
          <q-icon
            name="bi-circle-fill"
            color="warning"
            class="q-mr-xs"
          ></q-icon>
          RETRASADO
        </q-chip>
        <!-- estado aceptado -->
        <q-chip
          v-if="props.value === 'ACEPTADO'"
          :class="{ 'bg-green-1': !$q.dark.isActive }"
        >
          <q-icon
            name="bi-circle-fill"
            color="positive"
            class="q-mr-xs"
          ></q-icon>
          ACEPTADO
        </q-chip>
        <q-chip
          v-if="props.value === 'COMPLETADO'"
          :class="{ 'bg-green-1': !$q.dark.isActive }"
        >
          <q-icon
            name="bi-circle-fill"
            color="positive"
            class="q-mr-xs"
          ></q-icon>
          COMPLETA
        </q-chip>
        <q-chip
          v-if="props.value === estadosTransacciones['completa']"
          :class="{ 'bg-green-1': !$q.dark.isActive }"
        >
          <q-icon
            name="bi-circle-fill"
            color="positive"
            class="q-mr-xs"
          ></q-icon>
          COMPLETA
        </q-chip>
        <q-chip
          v-if="props.value === estadosTransacciones['parcial']"
          :class="{ 'bg-red-1': !$q.dark.isActive }"
        >
          <q-icon
            name="bi-circle-fill"
            color="negative"
            class="q-mr-xs"
          ></q-icon>
          PARCIAL
        </q-chip>

        <q-chip
          v-if="props.value === estadosTransacciones.no_realizada"
          :class="{ 'bg-red-1': !$q.dark.isActive }"
        >
          <!-- One of primary, secondary, accent, dark, positive, negative, info, warning -->
          <q-icon
            name="bi-circle-fill"
            color="negative"
            class="q-mr-xs"
          ></q-icon>
          NO REALIZADA
        </q-chip>

        <q-icon
          v-if="props.value === 1 || props.value === true"
          name="bi-check-circle-fill"
          color="positive"
          size="sm"
        ></q-icon>
        <q-icon
          v-if="props.value === 0 || props.value === false"
          name="bi-x-circle-fill"
          color="negative"
          size="sm"
        ></q-icon>
      </q-td>
    </template>

    <template #body-cell-dado_alta="props">
      <q-td :props="props">
        <q-chip
          v-if="props.value === 1 || props.value"
          :class="{ 'bg-green-1': !$q.dark.isActive }"
        >
          <q-icon
            name="bi-check-circle-fill"
            color="positive"
            size="xs"
          ></q-icon>
        </q-chip>

        <q-chip
          v-if="props.value === 0 || !props.value"
          :class="{ 'bg-pink-1': !$q.dark.isActive }"
        >
          <q-icon name="bi-x-circle-fill" color="negative" size="xs"></q-icon>
        </q-chip>
      </q-td>
    </template>

    <template #body-cell-observacion="props">
      <q-td :props="props">
        <q-chip
          v-if="props.value === 'TICKET REASIGNADO'"
          class="bg-blue-1 text-blue"
        >
          <q-icon name="bi-arrow-left-right" class="q-mr-xs"></q-icon
          >{{ 'TICKET REASIGNADO' }}
        </q-chip>

        <q-chip
          v-if="props.value === 'TICKET PAUSADO'"
          class="bg-grey-2 text-grey-8"
        >
          <q-icon
            name="bi-pause-circle-fill"
            color="text-grey-8"
            class="q-mr-xs"
          ></q-icon
          >{{ 'TICKET PAUSADO' }}
        </q-chip>

        <q-chip
          v-if="props.value === 'TICKET EJECUTADO'"
          class="bg-yellow-1 text-yellow-8"
        >
          <q-icon
            name="bi-play-circle-fill"
            color="text-primary"
            class="q-mr-xs"
          ></q-icon
          >{{ 'TICKET EJECUTADO' }}
        </q-chip>

        <q-chip
          v-if="props.value === 'TICKET FINALIZADO'"
          class="bg-green-1 text-positive"
        >
          <q-icon
            name="bi-check-circle-fill"
            color="positive"
            class="q-mr-xs"
          ></q-icon
          >{{ 'TICKET FINALIZADO' }}
        </q-chip>

        <span
          v-if="
            ![
              'TICKET REASIGNADO',
              'TICKET PAUSADO',
              'TICKET EJECUTADO',
              'TICKET FINALIZADO',
            ].includes(props.value)
          "
          >{{ props.value }}</span
        >
      </q-td>
    </template>

    <template #body-cell-calificado_solicitante="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          class="q-mr-xs"
        ></q-icon>
      </q-td>
    </template>

    <template #body-cell-calificado_responsable="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          class="q-mr-xs"
        ></q-icon>
      </q-td>
    </template>

    <template #body-cell-requiere_bodega="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="sm"
        ></q-icon>
        <q-icon
          v-if="!props.value"
          name="bi-x-circle-fill"
          color="negative"
          size="sm"
        ></q-icon>
      </q-td>
    </template>
    <template #body-cell-activo="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="sm"
        ></q-icon>
        <q-icon
          v-if="!props.value"
          name="bi-x-circle-fill"
          color="negative"
          size="sm"
        ></q-icon>
      </q-td>
    </template>

    <template #body-cell-aplica_seguro="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="sm"
        ></q-icon>
        <q-icon
          v-if="!props.value"
          name="bi-x-circle-fill"
          color="negative"
          size="sm"
        ></q-icon>
      </q-td>
    </template>

    <!-- tiene firma -->
    <template #body-cell-firma_url="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="sm"
        ></q-icon>
        <q-icon
          v-if="!props.value"
          name="bi-x-circle-fill"
          color="negative"
          size="sm"
        ></q-icon>
      </q-td>
    </template>
    <!-- esta en rol -->
    <template #body-cell-esta_en_rol_pago="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="sm"
        ></q-icon>
        <q-icon
          v-if="!props.value"
          name="bi-x-circle-fill"
          color="negative"
          size="sm"
        ></q-icon>
      </q-td>
    </template>
    <!-- factura -->
    <template #body-cell-realiza_factura="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="sm"
        ></q-icon>
        <q-icon
          v-if="!props.value"
          name="bi-x-circle-fill"
          color="negative"
          size="sm"
        ></q-icon>
      </q-td>
    </template>

    <!-- esta pagado -->
    <template #body-cell-pago_couta="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="sm"
        ></q-icon>
        <q-icon
          v-if="!props.value"
          name="bi-x-circle-fill"
          color="negative"
          size="sm"
        ></q-icon>
      </q-td>
    </template>

    <!-- Tiene subtareas -->
    <template #body-cell-tiene_subtareas="props">
      <q-td :props="props">
        <q-icon
          v-if="props.value"
          name="bi-check-circle-fill"
          color="positive"
          size="sm"
        ></q-icon>
      </q-td>
    </template>
  </q-table>

  <!-- <div
    v-if="!$q.screen.xs && permitirEditarCeldas && listado.length"
    class="text-right text-grey-7"
  >
    <q-chip class="bg-grey-2 text-info" color="info">
      <q-icon
        name="bi-info-circle-fill"
        color="info"
        size="xs"
        class="q-mr-sm"
      ></q-icon>
      <small>Haz clic sobre una celda para editarla</small>
    </q-chip>
  </div> -->

  <visor-archivos
    :visible-modal="visibleModalVisorArchivos"
    :archivos="archivos"
  ></visor-archivos>

  <!-- <previsualizar-tabla-pdf
    :configuracionColumnas="configuracionColumnas"
    :datos="datos"
    :print-table="printTable"
    :titulo="'Listado de ' + titulo"
  ></previsualizar-tabla-pdf> -->
</template>

<style lang="scss">
// Barra de búsqueda: el selector de columnas y el botón de filtros miden lo
// mismo que los inputs dense (40px)
.selector-columnas {
  min-width: 200px;
}

@media (max-width: 599px) {
  .selector-columnas {
    min-width: 0;
  }
}

.boton-filtros-avanzados {
  min-height: 40px;
  border-radius: 4px;
  white-space: nowrap;
}

/* .filtros {
  position: relative;
  left: -16px;
  top: -16px;
  right: 16px;
  padding: 0;
  margin: 0;
  display: block;
  width: 100%;
} */
/*.bg-header-table {
  .q-table__top {
    background-color: $grey-4 !important;
  }
}*/

.my-sticky-dynamic {
  /* height or max-height is important */
  height: 410px;

  thead tr th {
    position: sticky;
    z-index: 1;
  }

  /* this will be the loading indicator */
  thead tr:last-child th {
    /* height of all previous header rows */
    top: 48px;
  }

  thead tr:first-child th {
    top: 0;
  }
}

.alto-fijo-desktop {
  height: calc(100vh - 100px);
}

.alto-fijo-mobile {
  height: 100vh;
}

.rounded {
  border-radius: 16px;
}

.custom-border {
  border-radius: 0 0 8px 8px;
}

// Columna estatica ---
.my-sticky-column-first-table {
  max-width: 100%;
  th:first-child,
  td:first-child {
    position: sticky;
    left: 0; /* Cambia 'right' a 'left' para que la primera columna se mantenga estática en el lado izquierdo */
    z-index: 1;
    border-right: 1px solid $grey-4; /* Cambia 'border-left' a 'border-right' para mantener el borde en el lado derecho de la primera columna */
    border-bottom: 1px solid $grey-4;
    background-color: #fff;
  }
}
.my-sticky-column-table {
  max-width: 100%;
  th:last-child,
  td:last-child {
    position: sticky;
    right: 0;
    z-index: 1;
    border-left: 1px solid $grey-4;
    border-bottom: 1px solid $grey-4;
  }
  /* prevent scrolling behind sticky top row on focus */
  tbody {
    /* height of all previous header rows */
    scroll-margin-top: 48px;
  }
}

.my-sticky-column-table-dark {
  thead tr:first-child th:last-child {
    background-color: #1f1f1f;
  }

  td:last-child {
    background-color: #060606;
  }
}

.my-sticky-column-table-light {
  thead tr:first-child th:last-child {
    background-color: $grey-2;
  }

  td:last-child {
    background-color: #fff;
  }
}

.my-sticky-header-column-table {
  tr th {
    position: sticky;
    /* higher than z-index for td below */
    z-index: 2;
    /* bg color is important; just specify one */
  }

  thead tr:first-child th,
  thead tr:last-child th {
    top: 0;
    z-index: 1;
  }

  tr:first-child th:first-child,
  tr:last-child th:last-child {
    /* highest z-index */
    z-index: 3;
  }
}
</style>

<script src="./EssentialTablePagination.ts"></script>
