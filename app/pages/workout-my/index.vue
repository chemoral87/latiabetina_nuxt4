<template>
  <VContainer :fluid="true">
    <VSheet border rounded="lg" color="white" class="pa-4 pa-md-6">
      <WorkoutMyHeader :title="monthTitle" @change="changeMonth" />
      <WorkoutMyCalendar :today="todayDate" :week-days="weekDays" :weeks="calendarWeeks" :selected="selectedDate" @select="openDate" />
      <WorkoutMyDayExercises v-if="mobile" class="mt-4" :date="selectedDate" :ghosts="selectedGhosts" :exercises="selectedExercises" @open="openDetail" />
      <div v-if="!canManage" class="text-medium-emphasis text-center mt-4">Selecciona una fecha para ver detalles.</div>
    </VSheet>
  </VContainer>
</template>

<script setup lang="ts">
import { buildApiParams } from '~/utils/buildApiParams'
import { localDateTimeString } from '~/utils/date'

definePageMeta({ title: 'Mis Entrenamientos', icon: 'mdi-dumbbell', permission: ['workout-my-index', 'workout-index'], middleware: ['authenticated', 'permission'] })

interface Entry { weight?: number | string | null; weight_unit?: 'kg' | 'lb'; reps?: number | string | null; duration_seconds?: number | string | null; exercise?: { name?: string; grip?: string | null } | null }
interface Workout { id: number; date?: string; entries?: Entry[] }
interface DayExercise { name: string; total: number; unit: string; grip: string | null; ghost?: boolean; detail?: string; next?: string }
interface Schedule {
  workout_exercise_id: number
  name?: string
  grip?: string | null
  interval_days: number
  last_date?: string | null
  summary?: { reps: number; weight_avg: number | null; weight_unit: string | null; total: number } | null
}
const { Workout, WorkoutSchedule } = useRepository()
const auth = useAuthStore()
const canManage = computed(() => auth.hasPermission('workout-my-manage', 'workout-manage'))
const response = ref<{ data: Workout[]; total: number }>({ data: [], total: 0 })
const schedules = ref<Schedule[]>([])
const { mobile } = useDisplay()
const month = ref(new Date())
const todayDate = localDateTimeString().slice(0, 10)
const selectedDate = ref(todayDate)
const weekDays = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const monthTitle = computed(() => month.value.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }))
const monthDays = computed(() => {
  const year = month.value.getFullYear()
  const monthIndex = month.value.getMonth()
  const first = new Date(year, monthIndex, 1)
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const total = Math.ceil((first.getDay() + daysInMonth) / 7) * 7
  const start = new Date(first); start.setDate(first.getDate() - first.getDay())
  return Array.from({ length: total }, (_, index) => {
    const date = new Date(start); date.setDate(start.getDate() + index)
    const iso = date.toISOString().slice(0, 10)
    return { date: iso, day: date.getDate(), currentMonth: date.getMonth() === monthIndex, exercises: dayExercises(iso), ghosts: ghostByDate.value.get(iso) ?? [] }
  })
})
const calendarWeeks = computed(() => Array.from({ length: monthDays.value.length / 7 }, (_, index) => monthDays.value.slice(index * 7, index * 7 + 7)))
const selectedExercises = computed(() => dayExercises(selectedDate.value))
const selectedGhosts = computed(() => ghostByDate.value.get(selectedDate.value) ?? [])

const params = buildApiParams({ page: 1, itemsPerPage: 100, sortBy: [{ key: 'date', order: 'desc' }] })
response.value = await Workout.index(params).catch(() => ({ data: [], total: 0 })) as { data: Workout[]; total: number }
const scheduleResponse = await WorkoutSchedule.index({ itemsPerPage: -1 }).catch(() => null) as { data: Schedule[] } | null
schedules.value = scheduleResponse?.data ?? []

/**
 * Next occurrence only: from the last logged date of an exercise, the first
 * interval_days step on/after today that is not already logged with the same
 * exercise + grip. Missed or logged days roll the ghost forward.
 */
const ghostByDate = computed(() => {
  const realKeys = new Map<string, Set<string>>()
  for (const workout of response.value.data) {
    if (!workout.date) continue
    const keys = realKeys.get(workout.date) ?? new Set<string>()
    for (const entry of workout.entries ?? []) keys.add(`${entry.exercise?.name ?? ''}|${entry.exercise?.grip ?? ''}`)
    realKeys.set(workout.date, keys)
  }

  const today = localDateTimeString().slice(0, 10)
  const map = new Map<string, DayExercise[]>()

  for (const schedule of schedules.value) {
    if (!schedule.name || !schedule.last_date || !schedule.interval_days) continue
    const key = `${schedule.name}|${schedule.grip ?? ''}`
    const detail = ghostDetail(schedule)
    const step = schedule.interval_days
    const start = new Date(`${schedule.last_date}T00:00:00`)
    const gap = Math.floor((new Date(`${today}T00:00:00`).getTime() - start.getTime()) / 86400000)
    let k = Math.max(1, Math.ceil(gap / step))

    for (let i = 0; i < 60; i++, k++) {
      const date = new Date(start)
      date.setDate(date.getDate() + k * step)
      const iso = localDateTimeString(date).slice(0, 10)
      if (iso < today || realKeys.get(iso)?.has(key)) continue
      const list = map.get(iso) ?? []
      list.push({ name: schedule.name, grip: schedule.grip ?? null, ghost: true, total: schedule.summary?.total ?? 0, unit: schedule.summary?.weight_unit ?? '', detail })
      map.set(iso, list)
      break
    }
  }

  return map
})

/** First projected date per exercise key, for the "next scheduled day" label. */
const nextDateByKey = computed(() => {
  const map = new Map<string, string>()
  for (const [iso, ghosts] of ghostByDate.value) {
    for (const ghost of ghosts) {
      const key = `${ghost.name}|${ghost.grip ?? ''}`
      const current = map.get(key)
      if (!current || iso < current) map.set(key, iso)
    }
  }
  return map
})

function ghostDetail(schedule: Schedule) {
  const summary = schedule.summary
  const unit = summary?.weight_unit ?? ''
  const parts: string[] = []
  if (summary?.reps) parts.push(`${summary.reps} reps`)
  if (summary?.weight_avg) parts.push(`${summary.weight_avg} ${unit} prom`.trim())
  if (summary?.total) parts.push(`${summary.total} ${unit}`.trim())
  return parts.join(' · ') || `cada ${schedule.interval_days} d`
}

function changeMonth(offset: number) { month.value = new Date(month.value.getFullYear(), month.value.getMonth() + offset, 1) }
function openDate(date: string) {
  if (mobile.value) selectedDate.value = date
  else navigateTo(`/workout-my/${date}`)
}
function openDetail(date: string) { navigateTo(`/workout-my/${date}`) }

function dayExercises(iso: string) {
  const totals = new Map<string, { name: string; total: number; unit: string; grip: string | null; next?: string }>()
  for (const workout of response.value.data) {
    if (workout.date !== iso) continue
    for (const entry of workout.entries ?? []) {
      const name = entry.exercise?.name ?? 'Ejercicio eliminado'
      const grip = entry.exercise?.grip ?? null
      const weight = entry.weight ? Number(entry.weight) : 0
      const reps = entry.reps ? Number(entry.reps) : 0
      const unit = entry.weight_unit === 'lb' ? 'lb' : 'kg'
      // Every entry gets a chip; an entry with no numbers shows 0.
      let amount = 0
      let measure = ''
      if (weight && reps) { amount = weight * reps; measure = unit }
      else if (entry.duration_seconds) { amount = Number(entry.duration_seconds); measure = 's' }
      else if (reps) { amount = reps; measure = 'reps' }
      else if (weight) { amount = weight; measure = unit }
      const key = `${name}|${grip ?? ''}`
      const current = totals.get(key) ?? { name, unit: measure, total: 0, grip, next: nextDateByKey.value.get(key) }
      current.unit = measure
      current.total += amount
      totals.set(key, current)
    }
  }
  return [...totals.values()].map(item => ({ ...item, total: Math.round(item.total * 100) / 100 }))
}
</script>
