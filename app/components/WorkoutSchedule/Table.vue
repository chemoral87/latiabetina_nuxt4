<template>
  <div id="cmp-workout-schedule-table">
    <VDataTableServer
      id="wsc-table-items-dt-1"
      v-model:page="page"
      v-model:items-per-page="itemsPerPage"
      :items="items"
      density="compact"
      :headers="headers"
      :loading="loading"
      class="elevation-1"
      :items-length="total"
      :row-props="rowProps"
      :items-per-page-options="[10, 15, 30]"
      items-per-page-text="Filas por página"
      @update:options="onUpdateOptions"
    >
      <template #[`item.name`]="{ item }">
        <VIcon v-if="gripIcon(item.grip)" size="18" class="mr-2" color="primary" :title="gripLabel(item.grip)">{{ gripIcon(item.grip) }}</VIcon>
        {{ item.name }}
      </template>

      <template #[`item.interval_days`]="{ item }">Cada {{ item.interval_days }} días</template>

      <template #[`item.last_date`]="{ item }">
        <span v-if="item.last_date">{{ formatShortDate(item.last_date) }}</span>
        <span v-else class="text-medium-emphasis">Sin registros</span>
      </template>

      <template #[`item.summary`]="{ item }">{{ summaryText(item) }}</template>

      <template #[`item.actions`]="{ item }">
        <VBtn
          :id="`wsc-table-edit-btn-${item.id}`"
          icon
          class="ma-1"
          size="small"
          title="Editar"
          color="primary"
          rounded="circle"
          variant="outlined"
          @click="emit('edit', item)"
        >
          <VIcon size="x-large">mdi-pencil</VIcon>
        </VBtn>
        <VBtn
          :id="`wsc-table-delete-btn-${item.id}`"
          icon
          class="ma-1"
          size="small"
          color="error"
          rounded="circle"
          title="Eliminar"
          variant="outlined"
          @click="confirmDelete(item)"
        >
          <VIcon size="x-large">mdi-delete</VIcon>
        </VBtn>
      </template>

      <template #no-data>
        <div class="text-center pa-4">
          <VIcon color="grey-lighten-1">mdi-calendar-sync</VIcon>
          <span class="text-body-1 text-grey">No hay ejercicios programados</span>
        </div>
      </template>
    </VDataTableServer>

    <DialogDelete v-if="dialogDelete" id="wsc-table-delete-dlg" :dialog="dialogDeleteProp" @ok="item => emit('delete', item)" @close="emit('update:dialogDelete', false)" />
  </div>
</template>

<script setup lang="ts">
  import { rowPropsFor } from '~/composables/useRowHighlight'
  import { formatShortDate } from '~/utils/date'
  import { gripIcon, gripLabel } from '~/constants/workout'

  interface ScheduleSummary {
    reps?: number
    weight_avg?: number | null
    weight_unit?: string | null
    total?: number | null
  }

  interface ScheduleRow {
    id: number
    workout_exercise_id: number
    name?: string | null
    grip?: string | null
    interval_days: number
    last_date?: string | null
    summary?: ScheduleSummary | null
  }

  const props = defineProps<{
    dialogDelete: unknown
    response?: { total?: number; data?: unknown[] } | null
    loading?: boolean
    highlightId?: number | null
    removingId?: number | string | null
  }>()

  const emit = defineEmits<{
    (e: 'update:dialogDelete', val: boolean): void
    (e: 'sorting', val: Record<string, unknown>): void
    (e: 'edit', val: unknown): void
    (e: 'delete', val: unknown): void
  }>()

  const page = ref(1)
  const itemsPerPage = ref(10)
  const dialogDeleteProp = ref<Record<string, unknown>>({})

  const headers = [
    { title: 'Ejercicio', value: 'name', align: 'start' as const, sortable: false },
    { title: 'Frecuencia', value: 'interval_days', align: 'start' as const, sortable: false },
    { title: 'Último registro', value: 'last_date', align: 'start' as const, sortable: false },
    { title: 'Última sesión', value: 'summary', align: 'start' as const, sortable: false },
    { title: 'Acciones', value: 'actions', align: 'center' as const, sortable: false, width: '160px' },
  ]

  const total = computed(() => props.response?.total ?? 0)
  const items = computed(() => (props.response?.data ?? []) as ScheduleRow[])
  const loading = computed(() => props.loading ?? false)
  const rowProps = rowPropsFor(
    () => props.highlightId,
    () => props.removingId,
  )

  function summaryText(item: ScheduleRow): string {
    const summary = item.summary
    if (!summary || summary.reps == null) return 'Sin registros'
    const unit = summary.weight_unit ?? ''
    const parts = [`${summary.reps} reps`]
    if (summary.weight_avg != null) parts.push(`${summary.weight_avg} ${unit} prom`.trim())
    if (summary.total != null) parts.push(`${summary.total} ${unit}`.trim())
    return parts.join(' · ')
  }

  function onUpdateOptions(val: Record<string, unknown>) {
    emit('sorting', val)
  }

  function confirmDelete(item: unknown) {
    const row = item as ScheduleRow
    dialogDeleteProp.value = {
      title: '¿Eliminar programación?',
      text: 'Se eliminará la programación de: ',
      strong: row.name,
      payload: row,
    }
    emit('update:dialogDelete', true)
  }
</script>

<style scoped></style>
