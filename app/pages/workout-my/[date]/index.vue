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
          <tr v-for="(row, index) in rows" :key="row.entry.id ?? index" :class="row.ghost ? 'wmy-pending-row' : ''">
            <td>
              <VIcon v-if="gripIcon(row.entry.exercise?.grip)" size="16" class="mr-2" color="primary" :title="gripLabel(row.entry.exercise?.grip)">{{
                gripIcon(row.entry.exercise?.grip)
              }}</VIcon>
              {{ row.entry.exercise?.name ?? 'Ejercicio eliminado' }}
            </td>
            <td class="text-right">{{ cellReps(row) }}</td>
            <td class="text-right">{{ cellWeight(row) }}</td>
            <td class="text-right">{{ cellTotal(row) }}</td>
            <td class="text-right">{{ cellDuration(row) }}</td>
            <td class="text-right">
              <VBtn
                v-if="row.canDuplicate"
                :id="`wmy-detail-duplicate-btn-${row.entry.id ?? index}`"
                icon
                size="small"
                color="warning"
                title="Duplicar"
                class="mr-2 my-1"
                @click="duplicate(row.entry)"
                ><VIcon>mdi-content-duplicate</VIcon></VBtn
              >
              <VBtn
                v-if="row.canSchedule"
                :id="`wmy-detail-schedule-btn-${row.entry.id ?? index}`"
                icon
                class="mr-2"
                color="info"
                size="small"
                title="Programar"
                @click="openSchedule(row)"
                ><VIcon>mdi-calendar-plus</VIcon></VBtn
              >
              <VBtn
                v-if="!row.ghost"
                :id="`wmy-detail-edit-btn-${row.entry.id ?? index}`"
                icon
                size="small"
                title="Editar"
                color="primary"
                class="mr-2 my-1"
                @click="edit(row.workout)"
                ><VIcon>mdi-pencil</VIcon></VBtn
              >
              <VBtn v-if="!row.ghost" :id="`wmy-detail-delete-btn-${row.entry.id ?? index}`" icon size="small" color="error" title="Eliminar" @click="requestRemove(row)"
                ><VIcon>mdi-delete</VIcon></VBtn
              >
            </td>
          </tr>
        </tbody>
      </VTable>
    </VSheet>
    <DialogDelete v-if="dialogDelete" :loading="deleting" :dialog="deleteDialog" @ok="confirmDelete" @close="closeDelete" />
    <WorkoutMyDialog v-if="dialogOpen" :loading="saving" :workout="workout" @save="saveWorkout" @close="closeDialog" />
    <WorkoutScheduleDialog v-if="scheduleDialogOpen" :loading="saving" :schedule="scheduleItem" :scheduled-ids="scheduleIds" @save="saveSchedule" @close="closeScheduleDialog" />
  </VContainer>
</template>
<script setup lang="ts">
  import { capitalizeFirst, localDateTimeString } from '~/utils/date'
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
  interface SessionTotals {
    reps: number
    weight_avg: number | null
    weight_unit: string | null
    total: number
    duration?: number
  }

  interface Schedule {
    workout_exercise_id: number
    name?: string
    grip?: string | null
    interval_days: number
    last_date?: string | null
    summary?: SessionTotals | null
    previous?: SessionTotals | null
  }

  const { Workout, WorkoutSchedule } = useRepository()
  const workouts = ref<any[]>([])
  const scheduleList = ref<Schedule[]>([])
  const scheduledIds = ref(new Set<number>())
  const scheduleIds = computed(() => [...scheduledIds.value])
  const dialogOpen = ref(false)
  const scheduleDialogOpen = ref(false)
  const scheduleItem = ref<Record<string, unknown> | null>(null)
  const saving = ref(false)
  const workout = ref<Record<string, unknown> | null>(null)
  const dialogDelete = ref(false)
  const deleting = ref(false)
  const deleteRow = ref<any>(null)
  const deleteLabel = computed(() => {
    const entry = deleteRow.value?.entry
    if (!entry) return ''
    const name = entry.exercise?.name ?? 'Ejercicio'
    return entry.reps ? `${name} · ${entry.reps} reps` : name
  })
  const deleteDialog = computed(() => ({
    title: 'Confirmar eliminación',
    text: '¿Eliminar',
    strong: `${deleteLabel.value} del ${dateLabel.value}?`,
    payload: deleteRow.value,
  }))
  const response = await Workout.index({ date, page: 1, itemsPerPage: 100 })
  workouts.value = response.data ?? []
  await loadSchedules()

  // Exercise ids that already have a schedule: they hide the "Programar" button.
  async function loadSchedules() {
    const schedules = await WorkoutSchedule.index<{ data: Schedule[] }>({ itemsPerPage: -1 }).catch(() => null)
    scheduleList.value = schedules?.data ?? []
    scheduledIds.value = new Set(scheduleList.value.map(item => item.workout_exercise_id))
  }

  const localDateString = (d: Date) => localDateTimeString(d).slice(0, 10)

  // Same single-occurrence projection as the calendar: the schedule ghosts on
  // this date only when this date is its next occurrence.
  function isNextOccurrence(schedule: Schedule): boolean {
    if (!schedule.last_date || !schedule.interval_days) return false
    const start = new Date(`${schedule.last_date}T00:00:00`)
    const gap = Math.floor((new Date(`${localDateString(new Date())}T00:00:00`).getTime() - start.getTime()) / 86400000)
    const next = new Date(start)
    next.setDate(next.getDate() + Math.max(1, Math.ceil(gap / schedule.interval_days)) * schedule.interval_days)
    return localDateString(next) === date
  }

  // Totals the ghost asks for: the last logged session on a future occurrence,
  // or the session before the one just logged when the day was already logged.
  // A 0 target (bodyweight only) has nothing to complete, so it never stays.
  function ghostTarget(schedule: Schedule): SessionTotals | null {
    if (isNextOccurrence(schedule)) return schedule.summary ?? null
    // Bodyweight sessions have total 0; reps/duration still make them a target.
    const previous = schedule.previous
    if (schedule.last_date === date && previous && (previous.reps || previous.total || previous.duration)) return previous
    return null
  }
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
      await loadSchedules()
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
          // Reps are always typed in; only the weight carries over.
          reps: null,
          duration_seconds: entry.duration_seconds,
        },
      ],
    }
    dialogOpen.value = true
  }
  // Programar opens the schedule dialog for that row's exercise. The button is
  // hidden once the exercise already has a schedule, so this always creates.
  function openSchedule(row: any) {
    useValidationErrors().clearErrors()
    scheduleItem.value = { workout_exercise_id: Number(row.entry.workout_exercise_id ?? row.entry.exercise?.id) }
    scheduleDialogOpen.value = true
  }
  function closeScheduleDialog() {
    scheduleDialogOpen.value = false
    scheduleItem.value = null
    useValidationErrors().clearErrors()
  }
  async function saveSchedule(item: Record<string, unknown>) {
    saving.value = true
    try {
      await WorkoutSchedule.create({ workout_exercise_id: item.workout_exercise_id, interval_days: item.interval_days })
      closeScheduleDialog()
      await loadSchedules()
    } finally {
      saving.value = false
    }
  }
  // Each row is its own workout for the date, so deleting removes that row only.
  function requestRemove(row: any) {
    if (!row?.workout?.id) return
    deleteRow.value = row
    dialogDelete.value = true
  }
  function closeDelete() {
    if (deleting.value) return
    dialogDelete.value = false
    deleteRow.value = null
  }
  async function confirmDelete(payload?: unknown) {
    const row = (payload ?? deleteRow.value) as any
    const id = row?.workout?.id
    if (!id || deleting.value) return
    deleting.value = true
    try {
      await Workout.delete(id)
      const updated = await Workout.index({ date, page: 1, itemsPerPage: 100 })
      workouts.value = updated.data ?? []
      await loadSchedules()
    } finally {
      deleting.value = false
      dialogDelete.value = false
      deleteRow.value = null
    }
  }
  function oneDecimal(value: number): string {
    return Number(value).toFixed(1)
  }
  // Weight column: one decimal, unit kept even when nothing was lifted.
  function cellWeight(row: any) {
    const weight = row.entry.weight
    const unit = row.entry.weight_unit ?? ''
    if (weight === null || weight === undefined || weight === '') return `- ${unit}`.trim()
    return `${oneDecimal(weight)} ${unit}`.trim()
  }
  function total(entry: any) {
    if (!entry?.weight || !entry?.reps) return '-'
    return `${oneDecimal(Number(entry.weight) * Number(entry.reps))} ${entry.weight_unit === 'lb' ? 'lb' : 'kg'}`
  }

  // Pending (ghost) rows show what is still missing versus the previous session:
  // reps, total and duration left. Weight shows the last weight used.
  function cellReps(row: any) {
    if (!row.ghost) return row.entry.reps ?? '-'
    const target = row.entry.summary
    if (!target?.reps) return '-'
    return Math.max(0, target.reps - (row.entry.captured?.reps ?? 0))
  }
  function cellTotal(row: any) {
    if (!row.ghost) return total(row.entry)
    const target = row.entry.summary
    if (!target?.total) return '-'
    return `${oneDecimal(row.entry.faltante)} ${target.weight_unit ?? ''}`.trim()
  }
  function cellDuration(row: any) {
    if (!row.ghost) return row.entry.duration_seconds ?? '-'
    const target = row.entry.summary
    if (!target?.duration) return '-'
    return Math.max(0, target.duration - (row.entry.captured?.duration ?? 0))
  }

  // Reps, weight*reps and seconds already logged on this date for an exercise.
  function captured(exerciseId: number): { reps: number; total: number; duration: number } {
    let reps = 0
    let total = 0
    let duration = 0
    for (const w of workouts.value) {
      if (w.date !== date) continue
      for (const entry of w.entries ?? []) {
        const id = entry.workout_exercise_id ?? entry.exercise?.id
        if (Number(id) !== Number(exerciseId)) continue
        reps += Number(entry.reps) || 0
        total += (Number(entry.weight) || 0) * (Number(entry.reps) || 0)
        duration += Number(entry.duration_seconds) || 0
      }
    }
    return { reps, total: Math.round(total * 100) / 100, duration }
  }

  function exerciseName(entry: any): string {
    return entry?.exercise?.name ?? 'Ejercicio eliminado'
  }

  // Flat, alphabetical rows. Only the last row of each exercise shows Duplicar.
  const rows = computed(() => {
    const list = workouts.value.flatMap(w => (w.entries ?? []).map((entry: any) => ({ workout: w, entry, ghost: false })))

    // Ghost rows: the next scheduled occurrence, or the same day after a partial
    // log (the row stays with the remainder until the target total is reached).
    for (const schedule of scheduleList.value) {
      const target = ghostTarget(schedule)
      if (!target) continue
      const done = captured(schedule.workout_exercise_id)
      const faltante = Math.round(((Number(target.total) || 0) - done.total) * 100) / 100
      const repsLeft = Math.max(0, (Number(target.reps) || 0) - done.reps)
      const durationLeft = Math.max(0, (Number(target.duration) || 0) - done.duration)
      // Weighted sessions complete by total; bodyweight ones by reps/duration.
      const complete = target.total
        ? faltante <= 0
        : ((target.reps ?? 0) > 0 || (target.duration ?? 0) > 0) && repsLeft === 0 && durationLeft === 0
      if (complete) continue
      list.push({
        ghost: true,
        workout: null,
        entry: {
          id: undefined,
          workout_exercise_id: schedule.workout_exercise_id,
          exercise: { name: schedule.name, grip: schedule.grip ?? null },
          reps: null,
          weight: target.weight_avg ?? null,
          weight_unit: target.weight_unit ?? 'kg',
          duration_seconds: null,
          summary: target,
          captured: done,
          faltante,
        },
      })
    }

    list.sort((a, b) => {
      const byName = exerciseName(a.entry).localeCompare(exerciseName(b.entry), 'es')
      if (byName) return byName
      const byGrip = (gripLabel(a.entry.exercise?.grip) ?? '').localeCompare(gripLabel(b.entry.exercise?.grip) ?? '', 'es')
      if (byGrip) return byGrip
      // The pending row goes below the group's logged rows.
      if (a.ghost !== b.ghost) return a.ghost ? 1 : -1
      // Same exercise and grip: oldest first, then by id as a stable fallback.
      const createdA = Date.parse(a.entry.created_at) || a.entry.id || 0
      const createdB = Date.parse(b.entry.created_at) || b.entry.id || 0
      return createdA - createdB
    })

    // Same exercise name with a different grip is a different entry.
    const groupKey = (entry: any) => `${exerciseName(entry)}|${entry?.exercise?.grip ?? ''}`
    const lastIndex = new Map<string, number>()
    list.forEach((row, i) => lastIndex.set(groupKey(row.entry), i))

    return list.map((row, i) => {
      const exerciseId = row.entry.workout_exercise_id ?? row.entry.exercise?.id
      const lastOfGroup = lastIndex.get(groupKey(row.entry)) === i
      return {
        ...row,
        canDuplicate: row.ghost || lastOfGroup,
        canSchedule: !row.ghost && !!exerciseId && lastOfGroup && !scheduledIds.value.has(Number(exerciseId)),
      }
    })
  })
</script>

<style scoped>
  #wmy-detail-table :deep(th),
  #wmy-detail-table :deep(td) {
    white-space: nowrap;
  }

  /* Pending row: tinted on the cells so the table stripe does not override it. */
  #wmy-detail-table :deep(tr.wmy-pending-row) > td {
    background-color: rgba(var(--v-theme-warning), 0.18);
  }
</style>
