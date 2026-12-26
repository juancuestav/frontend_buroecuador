<template>
  <tab-layout
    :mixin="mixin"
    :configuracionColumnas="configuracionColumnasRevisionesCredito"
    titulo-pagina="Revisión de créditos"
    label-formulario="Revisión"
    label-listado="Historial de consultas"
    :mostrar-button-submits="false"
    :permitir-editar="false"
    :permitir-eliminar="false"
    :puede-exportar="false"
    paginate
    listado-diferido
    mostrar-custom-listado
    label-custom-listado="Consultas Whatsapp"
  >
    <!-- Consultas desde los grupos de WhatsApp (internos y externos) -->
    <template #custom-listado>
      <consultas-whatsapp ref="consultasWhatsapp" @ver-revision="abrirRevision" />
    </template>

    <!-- Dashboard en su propia pestaña -->
    <template #dashboard>
      <dashboard-revisiones
        ref="dashboard"
        @ver-en-historial="verEnHistorial"
      />
    </template>

    <!-- Historial: pestañas por resultado sobre la tabla -->
    <template #antes-listado>
      <pestanas-conteo class="q-mb-md" :model-value="grupo" :opciones="pestanas" @update:model-value="cambiarGrupo" />
    </template>

    <!-- Historial: filtros propios del listado (etiqueta sobre el campo,
    columnas de igual ancho para que el espacio entre ellos sea uniforme) -->
    <template #filtros-listado="{ recargar }">
      <!-- Solo quien puede ver todas las revisiones filtra por asesor -->
      <template v-if="puedeVerTodas">
        <div class="col-12 col-sm-6 col-md">
          <label class="q-mb-sm block">Asesor</label>
          <q-select
            v-model="filtroAsesor"
            :options="asesores"
            option-value="id"
            option-label="nombre"
            :display-value="filtroAsesor ? undefined : 'Todos'"
            :class="{ 'filtro-vacio': !filtroAsesor }"
            popup-content-class="opciones-amplias"
            emit-value
            map-options
            clearable
            dense
            outlined
            @update:model-value="filtrar(recargar)"
          />
        </div>
        <div class="col-12 col-sm-6 col-md">
          <label class="q-mb-sm block">Pertenece a</label>
          <q-select
            v-model="filtroPerteneceA"
            :options="asesores"
            option-value="id"
            option-label="nombre"
            :display-value="filtroPerteneceA ? undefined : 'Todos'"
            :class="{ 'filtro-vacio': !filtroPerteneceA }"
            popup-content-class="opciones-amplias"
            emit-value
            map-options
            clearable
            dense
            outlined
            @update:model-value="filtrar(recargar)"
          />
        </div>
      </template>
      <div class="col-12 col-sm-6 col-md">
        <label class="q-mb-sm block">Resultado</label>
        <q-select
          v-model="filtroResultado"
          :options="opcionesResultado"
          :display-value="filtroResultado ? undefined : 'Todos'"
          :class="{ 'filtro-vacio': !filtroResultado }"
          popup-content-class="opciones-amplias"
          emit-value
          map-options
          clearable
          dense
          outlined
          @update:model-value="filtrar(recargar)"
        />
      </div>
      <filtro-rango-fechas
        v-model:desde="filtroDesde"
        v-model:hasta="filtroHasta"
        @cambio="filtrar(recargar)"
      />
    </template>

    <!-- Revisión -->
    <template #formulario>
      <configuracion-otros-bancos v-if="puedeConfigurar" />
      <q-form class="no-imprimir" @submit.prevent="revisar">
        <div class="row q-col-gutter-sm q-pt-md">
          <div class="col-12 col-md-6 col-lg-4">
            <label class="q-mb-sm block">Identificación del cliente</label>
            <q-input
              v-model="cedula"
              placeholder="Obligatorio"
              mask="##########"
              inputmode="numeric"
              :disable="procesando"
              clearable
              outlined
              dense
              @keyup.enter="revisar"
            >
              <!-- QField cancela el submit de los clics dentro de #after: se usa @click.
                   El formulario no tiene botón submit: Enter revisa con @keyup.enter.
                   En móvil los botones van solo con ícono para dejar espacio a la cédula. -->
              <template #after>
                <q-btn
                  color="primary"
                  icon="bi-search"
                  :label="$q.screen.xs ? undefined : 'Revisar'"
                  aria-label="Revisar"
                  :loading="procesando"
                  no-caps
                  unelevated
                  @click="revisar"
                />
                <q-btn
                  class="q-ml-xs"
                  color="primary"
                  icon="bi-eraser"
                  :label="$q.screen.xs ? undefined : 'Limpiar'"
                  aria-label="Limpiar"
                  :disable="procesando"
                  no-caps
                  outline
                  @click="limpiar"
                >
                  <q-tooltip class="bg-dark">
                    Borra la identificación y el resultado para una nueva
                    consulta
                  </q-tooltip>
                </q-btn>
              </template>
            </q-input>
          </div>

          <!-- Parámetros de validación solo para esta consulta -->
          <div
            v-if="puedeValidarOtrosBancos || puedeEditarParametros"
            class="col-12 col-sm-6 col-md-6 col-lg-3"
          >
            <label class="q-mb-sm block">Parámetros</label>
            <div class="column q-gutter-y-xs campo-equifax">
              <div v-if="puedeValidarOtrosBancos" class="row items-center no-wrap">
                <q-checkbox
                  v-model="validarOtrosBancos"
                  label="Validar otros bancos"
                  :disable="procesando"
                  dense
                />
                <q-icon name="bi-info-circle" size="16px" class="q-ml-sm">
                  <q-tooltip class="bg-dark">
                    Revisa con edad de {{ OTROS_BANCOS.edad_minima }} a
                    {{ OTROS_BANCOS.edad_maxima }} años, IESS
                    {{ textoMeses(OTROS_BANCOS.meses_iess) }}, RUC
                    {{ textoMeses(OTROS_BANCOS.meses_ruc) }} y score
                    {{ OTROS_BANCOS.score_minimo }}. Se guarda la consulta
                    normal y una copia "Otros Bancos" en el historial.
                  </q-tooltip>
                </q-icon>
              </div>
              <div v-if="puedeEditarParametros" class="row items-center no-wrap">
                <q-checkbox
                  v-model="editarParametros"
                  label="Editar parámetros"
                  :disable="procesando"
                  dense
                />
                <q-icon name="bi-info-circle" size="16px" class="q-ml-sm">
                  <q-tooltip class="bg-dark">
                    Revisa con otros valores de edad, antigüedad y score. Se
                    guarda la consulta normal y una copia "Modificadas" en el
                    historial.
                  </q-tooltip>
                </q-icon>
              </div>
            </div>
          </div>

          <!-- Paga aunque haya una consulta guardada: solo con permiso -->
          <div v-if="puedeForzar" class="col-12 col-sm-6 col-md-6 col-lg-2">
            <label class="q-mb-sm block">Equifax</label>
            <div class="row items-center no-wrap campo-equifax">
              <q-checkbox
                v-model="forzarEquifax"
                label="Forzar nueva consulta"
                :disable="procesando"
                dense
              />
              <q-icon name="bi-info-circle" size="16px" class="q-ml-sm">
                <q-tooltip class="bg-dark">
                  Paga una consulta nueva a Equifax aunque ya haya una guardada.
                  Sin marcar, se usa la guardada sin costo.
                </q-tooltip>
              </q-icon>
            </div>
          </div>

          <!-- Asesor al que pertenece la revisión; solo con permiso se elige otro -->
          <div class="col-12 col-sm-6 col-md-6 col-lg-3">
            <label class="q-mb-sm block">Pertenece a</label>
            <q-select
              v-model="asesorId"
              :options="opcionesPerteneceA"
              popup-content-class="opciones-amplias"
              option-value="id"
              option-label="nombre"
              :disable="procesando || !puedeAsignarAsesor"
              emit-value
              map-options
              outlined
              dense
            />
          </div>
        </div>

        <!-- Valores de cada validación para esta consulta -->
        <q-slide-transition>
          <div v-if="editarParametros" class="panel-parametros q-mt-md">
            <div class="row items-center q-mb-xs">
              <div class="col text-bold">
                <q-icon name="bi-sliders" class="q-mr-sm" />Parámetros de
                validación de esta consulta
              </div>
              <q-btn
                flat
                dense
                no-caps
                color="primary"
                icon="bi-arrow-counterclockwise"
                label="Restablecer"
                :disable="procesando || parametrosSinCambios"
                @click="restablecerParametros"
              />
            </div>
            <div class="text-caption text-grey-7 q-mb-md">
              En el historial quedan dos registros: uno con los parámetros
              predeterminados y una copia
              "{{ validarOtrosBancos ? 'Otros Bancos' : 'Modificadas' }}" con estos valores.
            </div>

            <div class="row q-col-gutter-md">
              <div class="col-12 col-sm-6 col-lg-3">
                <label class="q-mb-sm block">1. Edad (años)</label>
                <div class="row q-col-gutter-sm">
                  <div class="col-6">
                    <q-select
                      v-model="parametros.edad_minima"
                      :options="opcionesEdadMinima"
                      prefix="Mín."
                      :class="claseParametro('edad_minima')"
                      popup-content-class="opciones-amplias"
                      :disable="procesando"
                      outlined
                      dense
                    />
                  </div>
                  <div class="col-6">
                    <q-select
                      v-model="parametros.edad_maxima"
                      :options="opcionesEdadMaxima"
                      prefix="Máx."
                      :class="claseParametro('edad_maxima')"
                      popup-content-class="opciones-amplias"
                      :disable="procesando"
                      outlined
                      dense
                    />
                  </div>
                </div>
                <div class="text-caption text-grey-7 q-mt-xs">
                  Predeterminado: {{ PREDETERMINADOS.edad_minima }} a
                  {{ PREDETERMINADOS.edad_maxima }} años
                </div>
              </div>

              <div class="col-12 col-sm-6 col-lg-3">
                <label class="q-mb-sm block">2. Antigüedad en el IESS</label>
                <q-select
                  v-model="parametros.meses_iess"
                  :options="OPCIONES_MESES_IESS"
                  :class="claseParametro('meses_iess')"
                  popup-content-class="opciones-amplias"
                  :disable="procesando"
                  emit-value
                  map-options
                  outlined
                  dense
                />
                <div class="text-caption text-grey-7 q-mt-xs">
                  Predeterminado: mínimo
                  {{ textoMeses(PREDETERMINADOS.meses_iess) }}
                </div>
              </div>

              <div class="col-12 col-sm-6 col-lg-3">
                <label class="q-mb-sm block">3. Antigüedad del RUC</label>
                <q-select
                  v-model="parametros.meses_ruc"
                  :options="OPCIONES_MESES_RUC"
                  :class="claseParametro('meses_ruc')"
                  popup-content-class="opciones-amplias"
                  :disable="procesando"
                  emit-value
                  map-options
                  outlined
                  dense
                />
                <div class="text-caption text-grey-7 q-mt-xs">
                  Predeterminado: mínimo
                  {{ textoMeses(PREDETERMINADOS.meses_ruc) }}
                </div>
              </div>

              <div class="col-12 col-sm-6 col-lg-3">
                <label class="q-mb-sm block">4. Score Equifax mínimo</label>
                <q-select
                  v-model="parametros.score_minimo"
                  :options="OPCIONES_SCORE"
                  :class="claseParametro('score_minimo')"
                  popup-content-class="opciones-amplias"
                  :disable="procesando"
                  outlined
                  dense
                />
                <div class="text-caption text-grey-7 q-mt-xs">
                  Predeterminado: igual o mayor a
                  {{ PREDETERMINADOS.score_minimo }}
                </div>
              </div>
            </div>
          </div>
        </q-slide-transition>
      </q-form>

      <detalle-revision
        v-if="revision"
        :revision="revision"
        :cargando="procesando"
        @continuar="dialogoDetenida = true"
        @reintentar="continuar"
      />

      <!-- Al detenerse: con permiso se continúa, sin él solo se cierra -->
      <dialogo-revision-detenida
        v-model="dialogoDetenida"
        :revision="revision"
        :cargando="procesando"
        :error="errorContinuar"
        @confirmar="continuar"
      />
    </template>
  </tab-layout>
</template>

<script src="./RevisionCreditosPage.ts"></script>

<!-- Global (sin scoped): reglas de impresión de esta pantalla -->
<style lang="scss">
@import './imprimir.scss';

// Listas desplegables de esta pantalla con más espacio: el estilo global
// (custom-styles-light.scss) reduce .q-item a 14px de alto mínimo
.q-menu.opciones-amplias .q-item {
  min-height: 40px;
  padding: 8px 16px;
}
</style>

<style scoped lang="scss">
/* Misma altura que el campo de identificación (q-input dense) */
.campo-equifax {
  min-height: 40px;
}

.panel-parametros {
  padding: 16px;
  border-radius: 8px;
  border: 1px solid rgba(#f59e0b, 0.35);
  background: rgba(#f59e0b, 0.05);
}

/* Valor distinto del predeterminado: borde amarillo anaranjado */
.parametro-modificado :deep(.q-field__control::before) {
  border-color: #f59e0b;
  border-width: 2px;
}
</style>
