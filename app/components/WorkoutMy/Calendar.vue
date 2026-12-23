<template>
  <VTable class="calendar-grid rounded-lg overflow-hidden">
    <thead>
      <tr>
        <th v-for="day in weekDays" :key="day" class="calendar-weekday">{{ day }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="week in weeks" :key="week[0].date">
        <td v-for="day in week" :key="day.date" class="calendar-cell" :class="{ 'calendar-cell-muted': !day.currentMonth, 'calendar-cell-active': day.date === selected }">
          <WorkoutMyDayCell :day="day" :today="today" :selected="day.date === selected" @select="$emit('select', $event)" />
        </td>
      </tr>
    </tbody>
  </VTable>
</template>

<script setup lang="ts">
defineProps<{
  weekDays: string[]
  weeks: { date: string; day: number; currentMonth: boolean; exercises: { name: string; total: number; unit: string; grip?: string | null }[]; ghosts: { name: string; total: number; unit: string; grip?: string | null; ghost?: boolean; detail?: string }[] }[][]
  today: string
  selected: string
}>()
defineEmits<{ select: [date: string] }>()
</script>

<style scoped>
.calendar-grid { width: 100%; table-layout: fixed; overflow: hidden; border: 1px solid rgb(var(--v-theme-surface-variant)); border-radius: 8px; }
.calendar-grid :deep(table) { width: 100%; table-layout: fixed; }
.calendar-grid :deep(td.calendar-cell) { background: rgb(var(--v-theme-surface)); padding: 0 !important; vertical-align: top !important; overflow: hidden; border-right: 1px solid rgb(var(--v-theme-surface-variant)); border-bottom: 1px solid rgb(var(--v-theme-surface-variant)); }
.calendar-grid :deep(td.calendar-cell.calendar-cell-muted) { opacity: .45; }
.calendar-grid :deep(td.calendar-cell.calendar-cell-active) { position: relative; background: rgba(var(--v-theme-primary), .10); }
.calendar-grid :deep(td.calendar-cell.calendar-cell-active)::after { content: ''; position: absolute; inset: 0; box-sizing: border-box; border: 2px solid rgb(var(--v-theme-primary)); pointer-events: none; z-index: 1; }
.calendar-grid :deep(td.calendar-cell:nth-child(7n)) { border-right: 0; }
.calendar-grid :deep(tbody tr:last-child td.calendar-cell) { border-bottom: 0; }
.calendar-weekday { background: rgb(var(--v-theme-primary)); color: white; padding: 10px 8px; text-align: center; font-size: .75rem; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
.calendar-grid :deep(th.calendar-weekday:not(:last-child)) { border-right: 1px solid rgba(255, 255, 255, .24); }

@media (max-width: 959.98px) {
  .calendar-weekday { padding: 6px 2px; font-size: .65rem; }
}
</style>
