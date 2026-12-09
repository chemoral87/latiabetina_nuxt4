<template>
  <VContainer :fluid="true">
    <VSheet rounded class="pa-4" color="white">
      <div class="d-flex justify-end mb-4">
        <VBtn id="wmy-detail-add-exercise-btn" color="success" variant="elevated" @click="addExercise">
          <VIcon start>mdi-plus</VIcon>
          Agregar ejercicio
        </VBtn>
      </div>
      <div class="d-flex align-center py-2 border-b font-weight-bold">
        <span class="flex-grow-1">Exercicio</span>
        <span class="wmy-col">Reps</span>
        <span class="wmy-col">Peso</span>
        <span class="wmy-col">Total</span>
        <span class="wmy-col">Duración</span>
        <span class="wmy-actions"></span>
      </div>
      <div v-for="workout in workouts" :key="workout.id">
        <div v-for="(entry, index) in workout.entries ?? []" :key="entry.id ?? index" class="d-flex align-center py-2 border-b">
          <span class="flex-grow-1">
            <VIcon v-if="gripIcon(entry.exercise?.grip)" size="16" class="mr-2" color="primary" :title="gripLabel(entry.exercise?.grip)">{{ gripIcon(entry.exercise?.grip) }}</VIcon>
            {{ entry.exercise?.name ?? 'Ejercicio eliminado' }}
          </span>
          <span class="wmy-col">{{ entry.reps ?? '-' }}</span>
          <span class="wmy-col">{{ entry.weight ?? '-' }} {{ entry.weight_unit }}</span>
          <span class="wmy-col">{{ total(entry) }}</span>
          <span class="wmy-col">{{ entry.duration_seconds ?? '-' }}</span>
          <span class="wmy-actions">
            <VBtn :id="`wmy-detail-edit-btn-${entry.id ?? index}`" icon class="mr-2" size="small" title="Editar" color="primary" @click="edit(workout)"><VIcon>mdi-pencil</VIcon></VBtn>
            <VBtn :id="`wmy-detail-duplicate-btn-${entry.id ?? index}`" icon class="mr-2" size="small" color="primary" title="Duplicar" @click="duplicate(entry)"><VIcon>mdi-content-duplicate</VIcon></VBtn>
            <VBtn :id="`wmy-detail-delete-btn-${entry.id ?? index}`" icon class="mr-2" size="small" color="error" title="Eliminar" @click="remove(workout)"><VIcon>mdi-delete</VIcon></VBtn>
          </span>
        </div>
      </div>
    </VSheet>
    <WorkoutMyDialog
      v-if="dialogOpen"
      :loading="saving"
      :workout="workout"
      @save="saveWorkout"
      @close="closeDialog"
    />
  </VContainer>
</template>
<script setup lang="ts">
import { capitalizeFirst } from '~/utils/date'
import { gripIcon, gripLabel } from '~/constants/workout'

// Date and back live in the app bar; the runtime assignment below replaces the
// static title with the day's date (same pattern as consolidation/[id]/details.vue).
definePageMeta({
  title: 'Entrenamiento',
  icon: 'mdi-dumbbell',
  permission: ['workout-my-index', 'workout-index'],
  middleware: ['authenticated', 'permission'],
  back: '/workout-my',
})

const route = useRoute()
const date = route.params.date as string
const dateLabel = computed(() => {
  const day = new Date(`${date}T00:00:00`)
  const weekday = day.toLocaleDateString('es-MX', { weekday: 'long' })
  const rest = day.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '')
  return capitalizeFirst(`${weekday} ${rest}`)
})
route.meta.title = dateLabel.value
const { Workout } = useRepository()
const workouts = ref<any[]>([])
const dialogOpen = ref(false)
const saving = ref(false)
const workout = ref<Record<string, unknown> | null>(null)
const response = await Workout.index({ date, page: 1, itemsPerPage: 100 })
workouts.value = response.data ?? []
function addExercise() {
  workout.value = { date, entries: [] }
  dialogOpen.value = true
}

async function saveWorkout(item: Record<string, unknown>) {
  saving.value = true
  try {
    if (item.id) await Workout.update(item.id as number, item)
    else await Workout.create(item)
    closeDialog()
    const updated = await Workout.index({ date, page: 1, itemsPerPage: 100 })
    workouts.value = updated.data ?? []
  } finally {
    saving.value = false
  }
}

function closeDialog() { dialogOpen.value = false; workout.value = null }
function edit(item: any) { workout.value = item; dialogOpen.value = true }
function duplicate(entry: any) {
  workout.value = {
    date,
    entries: [{
      workout_exercise_id: entry.workout_exercise_id ?? entry.exercise?.id,
      weight: entry.weight,
      weight_unit: entry.weight_unit ?? 'kg',
      reps: entry.reps,
      duration_seconds: entry.duration_seconds,
    }],
  }
  dialogOpen.value = true
}
function remove(workout: unknown) { navigateTo(`/workout-my?delete=${(workout as { id: number }).id}`) }
function total(entry: any) {
  if (!entry?.weight || !entry?.reps) return '-'
  return `${Number(entry.weight) * Number(entry.reps)} ${entry.weight_unit === 'lb' ? 'lb' : 'kg'}`
}
</script>

<style scoped>
.wmy-col { flex: 0 0 110px; width: 110px; }
.wmy-actions { display: flex; flex: 0 0 128px; justify-content: flex-end; align-items: center; width: 128px; }
</style>
