<template>
  <div id="cmp-workout-my-table">
    <VSheet
      v-for="group in groups"
      :id="`wmy-sheet-${group.date}`"
      :key="group.date"
      border
      rounded
      color="white"
      class="mb-4 pa-4"
    >
      <div class="d-flex align-center mb-3">
        <VIcon class="mr-2" color="primary">mdi-calendar</VIcon>
        <span class="text-h6">{{ group.date }}</span>
        <VSpacer />
        <VBtn
          :id="`wmy-sheet-new-btn-${group.date}`"
          class="mr-2"
          size="small"
          color="success"
          variant="outlined"
          @click="emit('new', group.date)">
          <VIcon start>mdi-plus</VIcon>
          Nuevo
        </VBtn>
      </div>

      <div class="d-flex text-caption font-weight-bold text-medium-emphasis py-1">
        <span class="flex-grow-1">Ejercicio</span>
        <span class="exercise-column">Reps</span>
        <span class="exercise-column">Peso(lb)</span>
        <span class="exercise-column">Total(lb)</span>
        <span class="exercise-actions-column"></span>
      </div>

      <template v-for="workout in group.items" :key="workout.id">
        <div v-if="workout.notes" class="text-body-2 text-medium-emphasis mb-2">
          {{ workout.notes }}
        </div>

        <div v-for="(entry, index) in entriesOf(workout)" :key="index" class="exercise-box d-flex align-center text-body-2 py-2 px-3 mb-2">
        <span class="flex-grow-1 font-weight-medium">{{ entry.exercise?.name ?? 'Ejercicio eliminado' }}</span>
        <span class="text-no-wrap exercise-column">{{ entry.reps ?? '-' }}</span>
        <span class="text-no-wrap exercise-column">{{ weightText(entry) }}</span>
        <span class="text-no-wrap exercise-column font-weight-medium">{{ totalWeightText(entry) }}</span>
          <span class="exercise-actions-column">
            <VBtn
              :id="`wmy-entry-edit-btn-${workout.id}-${entry.id ?? index}`"
            icon
            size="x-small"
            variant="text"
            color="primary"
            title="Editar ejercicio"
            @click="emit('edit', workout)"
          >
            <VIcon>mdi-pencil</VIcon>
          </VBtn>
          <VBtn
            :id="`wmy-entry-delete-btn-${workout.id}-${entry.id ?? index}`"
            icon
            color="error"
            size="x-small"
            variant="text"
            title="Eliminar ejercicio"
            @click="confirmDelete(workout)"
          >
            <VIcon>mdi-delete</VIcon>
            </VBtn>
          </span>
        </div>
      </template>
    </VSheet>

    <div v-if="items.length === 0" class="text-center text-medium-emphasis pa-6">
      <VIcon color="grey-lighten-1">mdi-dumbbell</VIcon>
      <div>Aún no hay entrenamientos registrados</div>
    </div>

    <DialogDelete
      v-if="dialogDelete"
      id="wmy-table-delete-dlg"
      :dialog="dialogDeleteProp"
      @ok="item => emit('delete', item)"
      @close="emit('update:dialogDelete', false)"
    />
  </div>
</template>

<script setup lang="ts">
interface Entry {
  weight?: number | string | null
  weight_unit?: 'kg' | 'lb'
  reps?: number | string | null
  duration_seconds?: number | string | null
  exercise?: { name?: string } | null
}

interface WorkoutItem {
  id: number
  date?: string
  notes?: string | null
  entries?: Entry[]
}

const props = defineProps<{
  dialogDelete: unknown
  response?: { total?: number; data?: unknown[] } | null
}>()

const emit = defineEmits<{
  (e: 'update:dialogDelete', val: boolean): void
  (e: 'edit', val: unknown): void
  (e: 'new', val: string | undefined): void
  (e: 'delete', val: unknown): void
}>()

const dialogDeleteProp = ref<Record<string, unknown>>({})
const items = computed(() => (props.response?.data ?? []) as WorkoutItem[])
const groups = computed(() => {
  const grouped = new Map<string, WorkoutItem[]>()
  for (const workout of items.value) {
    const date = workout.date ?? 'Sin fecha'
    grouped.set(date, [...(grouped.get(date) ?? []), workout])
  }
  return [...grouped].map(([date, items]) => ({ date, items }))
})

function entriesOf(workout: WorkoutItem): Entry[] {
  return Array.isArray(workout.entries) ? workout.entries : []
}

function weightText(entry: Entry): string {
  if (entry.weight == null) return '-'
  return `${entry.weight} ${entry.weight_unit === 'lb' ? 'lb' : 'kg'}`
}

function totalWeightText(entry: Entry): string {
  if (entry.weight == null || entry.reps == null) return '-'
  return `${Number(entry.weight) * Number(entry.reps)} ${entry.weight_unit === 'lb' ? 'lb' : 'kg'}`
}

function confirmDelete(workout: WorkoutItem) {
  dialogDeleteProp.value = {
    title: '¿Eliminar entrenamiento?',
    text: 'Se eliminará 1 registro del ',
    strong: workout.date,
    payload: workout,
  }
  emit('update:dialogDelete', true)
}
</script>

<style scoped>
.exercise-box {
  border: 1px solid rgb(var(--v-theme-surface-variant));
  border-radius: 8px;
}

.exercise-column {
  width: 90px;
  text-align: right;
}

.exercise-actions-column {
  width: 76px;
  text-align: right;
}
</style>
