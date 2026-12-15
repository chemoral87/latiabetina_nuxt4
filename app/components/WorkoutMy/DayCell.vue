<template>
  <div class="calendar-day">
    <button
      :id="`wmy-calendar-day-${day.date}`"
      type="button"
      :aria-pressed="selected"
      class="calendar-day-number"
      :class="{ 'calendar-day-today': day.date === today, 'calendar-day-workout': day.exercises.length, 'calendar-day-selected': selected }"
      :aria-label="`${day.date}${day.exercises.length || day.ghosts.length ? `, ${day.exercises.length + day.ghosts.length} ejercicio(s)` : ''}`"
      @click="$emit('select', day.date)">{{ day.day }}</button>
    <span v-if="day.exercises.length || day.ghosts.length" aria-hidden="true" class="calendar-day-dot" :class="{ 'calendar-day-dot-ghost': !day.exercises.length }" />
    <button
      v-if="day.exercises.length || day.ghosts.length"
      type="button"
      class="calendar-day-exercises"
      :aria-label="`Ver ${day.date}`"
      @click="$emit('select', day.date)">
      <WorkoutMyExerciseChip v-for="exercise in day.exercises" :key="`${exercise.name}|${exercise.grip ?? ''}`" :exercise="exercise" />
      <WorkoutMyExerciseChip v-for="exercise in day.ghosts" :key="`ghost-${exercise.name}|${exercise.grip ?? ''}`" :exercise="exercise" />
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  day: { date: string; day: number; currentMonth: boolean; exercises: { name: string; total: number; unit: string; grip?: string | null }[]; ghosts: { name: string; total: number; unit: string; grip?: string | null; ghost?: boolean; detail?: string }[] }
  today: string
  selected: boolean
}>()
defineEmits<{ select: [date: string] }>()
</script>

<style scoped>
.calendar-day { --wmy-circle: 40px; position: relative; display: block; width: 100%; min-height: 70px; padding: 10px 0; margin: 0; box-sizing: border-box; text-align: left; vertical-align: top; }
.calendar-day-number { position: absolute; top: 10px; left: 10px; display: flex; align-items: center; justify-content: center; width: var(--wmy-circle); height: var(--wmy-circle); margin: 0; padding: 0; border: 0; border-radius: 50%; background: rgb(255, 152, 0); color: white; font: inherit; font-size: 1rem; font-weight: 700; cursor: pointer; }
.calendar-day-number:not(.calendar-day-workout):not(.calendar-day-today) { width: 44px; height: 44px; }
.calendar-day-workout { background: rgb(76, 175, 80); }
.calendar-day-today { background: rgb(var(--v-theme-primary)); }
.calendar-day-exercises { display: block; width: 100%; margin: calc(var(--wmy-circle) + 6px) 0 0; padding: 8px 10px; border: 0; background: rgba(225, 245, 254, .9); text-align: left; cursor: pointer; }
.calendar-day-exercises:hover { box-shadow: inset 0 0 0 2px rgb(144, 202, 249); }
.calendar-day-dot { display: none; }

@media (max-width: 959.98px) {
  .calendar-day { --wmy-circle: 30px; display: flex; flex-direction: column; align-items: center; gap: 2px; min-height: 46px; padding: 6px 0; }
  .calendar-day-number { position: static; background: transparent; color: rgb(var(--v-theme-on-surface)); font-size: .9rem; font-weight: 600; }
  .calendar-day-number:not(.calendar-day-workout):not(.calendar-day-today) { width: var(--wmy-circle); height: var(--wmy-circle); }
  .calendar-day-workout { background: transparent; }
  .calendar-day-today { background: transparent; color: rgb(var(--v-theme-primary)); font-weight: 800; }
  .calendar-day-selected { background: rgb(var(--v-theme-primary)); color: white; font-weight: 800; }
  .calendar-day-exercises { display: none; }
  .calendar-day-dot { display: block; width: 6px; height: 6px; border-radius: 50%; background: rgb(76, 175, 80); }
  .calendar-day-dot-ghost { background: rgb(255, 152, 0); }
}
</style>
