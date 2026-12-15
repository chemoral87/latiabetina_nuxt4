<template>
  <div class="day-exercises rounded-lg pa-3">
    <div class="text-subtitle-1 font-weight-bold text-capitalize mb-2">{{ label }}</div>
    <div v-if="!exercises.length && !ghosts.length" class="text-medium-emphasis text-body-2">Sin ejercicios</div>
    <div
      v-for="(exercise, index) in exercises"
      :id="`wmy-day-exercise-${index}`"
      :key="`${exercise.name}|${exercise.grip ?? ''}`"
      class="day-exercise d-flex align-center justify-space-between py-1">
      <span class="day-exercise-name d-flex align-center">
        <VIcon v-if="gripIcon(exercise.grip)" size="16" class="mr-2" color="primary" :title="gripLabel(exercise.grip)">{{ gripIcon(exercise.grip) }}</VIcon>
        <span class="text-truncate">{{ exercise.name }}</span>
      </span>
      <strong class="text-primary ml-2">{{ exercise.total }} {{ exercise.unit }}<template v-if="exercise.next"> · {{ shortDate(exercise.next) }}</template></strong>
    </div>
    <div
      v-for="(exercise, index) in ghosts"
      :id="`wmy-day-ghost-${index}`"
      :key="`ghost-${exercise.name}|${exercise.grip ?? ''}`"
      class="day-exercise d-flex align-center justify-space-between py-1">
      <span class="day-exercise-name d-flex align-center">
        <VIcon v-if="gripIcon(exercise.grip)" size="16" class="mr-2" color="warning" :title="gripLabel(exercise.grip)">{{ gripIcon(exercise.grip) }}</VIcon>
        <span class="text-truncate">{{ exercise.name }}</span>
        <VChip class="ml-2" size="x-small" color="warning" variant="outlined">Programado</VChip>
      </span>
      <strong class="text-warning ml-2">{{ exercise.detail }}</strong>
    </div>
    <VBtn id="wmy-day-detail-btn" block class="mt-3" color="primary" variant="tonal" @click="$emit('open', date)">
      <VIcon start>mdi-open-in-new</VIcon>
      Ver detalle
    </VBtn>
  </div>
</template>

<script setup lang="ts">
  import { capitalizeFirst, formatShortDate } from '~/utils/date'
  import { gripIcon, gripLabel } from '~/constants/workout'

  const props = withDefaults(
    defineProps<{
      date: string
      exercises: { name: string; total: number; unit: string; grip?: string | null; next?: string }[]
      ghosts?: { name: string; total: number; unit: string; grip?: string | null; detail?: string }[]
    }>(),
    { ghosts: () => [] }
  )
  defineEmits<{ open: [date: string] }>()

  const shortDate = (iso: string) => formatShortDate(iso).replace(/\s\d{4}$/, '')

  const label = computed(() => {
    const day = new Date(`${props.date}T00:00:00`)
    return capitalizeFirst(day.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }))
  })
</script>

<style scoped>
  .day-exercises { border: 1px solid rgb(var(--v-theme-surface-variant)); }
  .day-exercise-name { min-width: 0; }
</style>
