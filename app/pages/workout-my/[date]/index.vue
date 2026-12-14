<template>
  <VContainer :fluid="true">
    <VSheet rounded class="pa-4" color="white">
      <div class="d-flex justify-end mb-4">
        <VBtn id="wmy-detail-add-exercise-btn" color="success" variant="elevated" @click="addExercise">
          <VIcon start>mdi-plus</VIcon>
          Agregar ejercicio
        </VBtn>
      </div>
      <VTable id="wmy-detail-table" density="compact">
        <thead>
          <tr>
            <th class="text-left">Ejercicio</th>
            <th class="text-right">Reps</th>
            <th class="text-right">Peso</th>
            <th class="text-right">Total</th>
            <th class="text-right">Duración</th>
            <th class="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, index) in rows" :key="row.entry.id ?? index">
            <td>
              <VIcon v-if="gripIcon(row.entry.exercise?.grip)" size="16" class="mr-2" color="primary" :title="gripLabel(row.entry.exercise?.grip)">{{
                gripIcon(row.entry.exercise?.grip)
              }}</VIcon>
              {{ row.entry.exercise?.name ?? 'Ejercicio eliminado' }}
            </td>
            <td class="text-right">{{ row.entry.reps ?? '-' }}</td>
            <td class="text-right">{{ row.entry.weight ?? '-' }} {{ row.entry.weight_unit }}</td>
            <td class="text-right">{{ total(row.entry) }}</td>
            <td class="text-right">{{ row.entry.duration_seconds ?? '-' }}</td>
            <td class="text-right">
              <VBtn
                v-if="row.canDuplicate"
                :id="`wmy-detail-duplicate-btn-${row.entry.id ?? index}`"
                icon
                class="mr-2"
                size="small"
                color="warning"
                title="Duplicar"
                @click="duplicate(row.entry)"
                ><VIcon>mdi-content-duplicate</VIcon></VBtn
              >
              <VBtn :id="`wmy-detail-edit-btn-${row.entry.id ?? index}`" icon size="small" title="Editar" color="primary" class="mr-2 my-1" @click="edit(row.workout)"
                ><VIcon>mdi-pencil</VIcon></VBtn
              >
              <VBtn :id="`wmy-detail-delete-btn-${row.entry.id ?? index}`" icon size="small" color="error" title="Eliminar" @click="remove(row.workout)"
                ><VIcon>mdi-delete</VIcon></VBtn
              >
            </td>
          </tr>
        </tbody>
      </VTable>
    </VSheet>
    <WorkoutMyDialog v-if="dialogOpen" :loading="saving" :workout="workout" @save="saveWorkout" @close="closeDialog" />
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

  function closeDialog() {
    dialogOpen.value = false
    workout.value = null
  }
  function edit(item: any) {
    workout.value = item
    dialogOpen.value = true
  }
  function duplicate(entry: any) {
    workout.value = {
      date,
      entries: [
        {
          workout_exercise_id: entry.workout_exercise_id ?? entry.exercise?.id,
          weight: entry.weight,
          weight_unit: entry.weight_unit ?? 'kg',
          reps: entry.reps,
          duration_seconds: entry.duration_seconds,
        },
      ],
    }
    dialogOpen.value = true
  }
  function remove(workout: unknown) {
    navigateTo(`/workout-my?delete=${(workout as { id: number }).id}`)
  }
  function total(entry: any) {
    if (!entry?.weight || !entry?.reps) return '-'
    return `${Number(entry.weight) * Number(entry.reps)} ${entry.weight_unit === 'lb' ? 'lb' : 'kg'}`
  }

  function exerciseName(entry: any): string {
    return entry?.exercise?.name ?? 'Ejercicio eliminado'
  }

  // Flat, alphabetical rows. Only the last row of each exercise shows Duplicar.
  const rows = computed(() => {
    const list = workouts.value
      .flatMap(w => (w.entries ?? []).map((entry: any) => ({ workout: w, entry })))
      .sort((a, b) => {
        const byName = exerciseName(a.entry).localeCompare(exerciseName(b.entry), 'es')
        if (byName) return byName
        const byGrip = (gripLabel(a.entry.exercise?.grip) ?? '').localeCompare(gripLabel(b.entry.exercise?.grip) ?? '', 'es')
        if (byGrip) return byGrip
        // Same exercise and grip: oldest first, then by id as a stable fallback.
        const createdA = Date.parse(a.entry.created_at) || a.entry.id || 0
        const createdB = Date.parse(b.entry.created_at) || b.entry.id || 0
        return createdA - createdB
      })

    // Same exercise name with a different grip is a different entry.
    const groupKey = (entry: any) => `${exerciseName(entry)}|${entry?.exercise?.grip ?? ''}`
    const lastIndex = new Map<string, number>()
    list.forEach((row, i) => lastIndex.set(groupKey(row.entry), i))

    return list.map((row, i) => ({ ...row, canDuplicate: lastIndex.get(groupKey(row.entry)) === i }))
  })
</script>

<style scoped>
  #wmy-detail-table :deep(th),
  #wmy-detail-table :deep(td) {
    white-space: nowrap;
  }
</style>
