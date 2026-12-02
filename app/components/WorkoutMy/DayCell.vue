<template>
  <div class="calendar-day">
    <button
      :id="`wmy-calendar-day-${day.date}`"
      type="button"
      class="calendar-day-number"
      :aria-label="`${day.date}${day.exercises.length ? `, ${day.exercises.length} ejercicio(s)` : ''}`"
      :class="{ 'calendar-day-today': day.date === today, 'calendar-day-workout': day.exercises.length }"
      @click="$emit('select', day.date)">{{ day.day }}</button>
    <button
      v-if="day.exercises.length"
      type="button"
      class="calendar-day-exercises"
      :aria-label="`Ver ${day.date}`"
      @click="$emit('select', day.date)">
      <WorkoutMyExerciseChip v-for="exercise in day.exercises" :key="`${exercise.name}|${exercise.grip ?? ''}`" :exercise="exercise" />
    </button>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  day: { date: string; day: number; currentMonth: boolean; exercises: { name: string; total: number; unit: string; grip?: string | null }[] }
  today: string
}>()
defineEmits<{ select: [date: string] }>()
</script>

<style scoped>
.calendar-day { position: relative; display: block; width: 100%; min-height: 70px; padding: 10px 0; margin: 0; box-sizing: border-box; text-align: left; vertical-align: top; }
.calendar-day-number { position: absolute; top: 10px; left: 10px; display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; margin: 0; padding: 0; border: 0; border-radius: 50%; background: rgb(255, 152, 0); color: white; font: inherit; font-size: 1rem; font-weight: 700; cursor: pointer; }
.calendar-day-number:not(.calendar-day-workout):not(.calendar-day-today) { width: 44px; height: 44px; }
.calendar-day-workout { background: rgb(76, 175, 80); }
.calendar-day-today { background: rgb(var(--v-theme-primary)); }
.calendar-day-exercises { display: block; width: 100%; margin: 46px 0 0; padding: 8px 10px; border: 0; background: rgba(225, 245, 254, .9); text-align: left; cursor: pointer; }
.calendar-day-exercises:hover { box-shadow: inset 0 0 0 2px rgb(144, 202, 249); }

@media (max-width: 700px) {
  .calendar-day { min-height: 60px; }
}
</style>
