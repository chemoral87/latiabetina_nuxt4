<template>
  <VChip size="small" class="calendar-exercise" :color="exercise.ghost ? 'warning' : 'primary'" :variant="exercise.ghost ? 'outlined' : 'tonal'" :class="{ 'calendar-exercise-pending': exercise.ghost }" :title="exercise.ghost ? `Programado · ${exercise.detail ?? ''}` : undefined">
    <span class="calendar-exercise-name">
      <VIcon v-if="icon" size="14" :title="label" class="calendar-exercise-grip">{{ icon }}</VIcon>
      {{ shortName }}
    </span>
    <strong v-if="exercise.ghost" class="calendar-exercise-ghost">{{ exercise.detail }}</strong>
    <strong v-else>{{ exercise.total }} {{ exercise.unit }}<template v-if="nextLabel"> · {{ nextLabel }}</template></strong>
  </VChip>
</template>

<script setup lang="ts">
  import { gripIcon, gripLabel } from '~/constants/workout'
  import { formatShortDate } from '~/utils/date'

  const props = defineProps<{ exercise: { name: string; total: number; unit: string; grip?: string | null; ghost?: boolean; detail?: string; next?: string } }>()
  const icon = computed(() => gripIcon(props.exercise.grip))
  const label = computed(() => gripLabel(props.exercise.grip))
  const nextLabel = computed(() => (props.exercise.next ? formatShortDate(props.exercise.next).replace(/\s\d{4}$/, '') : ''))
  const shortName = computed(() =>
    props.exercise.name
      .split(/\s+/)
      .filter(Boolean)
      .map(word => word.slice(0, 4))
      .join(' ')
  )
</script>

<style scoped>
  .calendar-exercise {
    display: flex;
    width: 100%;
    max-width: 100%;
    overflow: hidden;
    color: rgb(var(--v-theme-on-surface-variant));
  }
  .calendar-exercise :deep(.v-chip__content) {
    display: grid;
    flex: 1 1 auto;
    grid-template-columns: minmax(0, 1fr) auto;
    min-width: 0;
  }
  .calendar-exercise-name {
    overflow: hidden;
    color: rgb(var(--v-theme-on-surface));
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .calendar-exercise-grip {
    margin-inline-end: 2px;
    vertical-align: text-bottom;
  }
  .calendar-exercise strong {
    color: rgb(var(--v-theme-primary));
    text-align: right;
    white-space: nowrap;
  }
  .calendar-exercise-ghost {
    color: rgb(var(--v-theme-warning));
    font-size: .7rem;
  }
  .calendar-exercise.calendar-exercise-pending {
    color: rgb(var(--v-theme-warning));
    border-color: rgb(var(--v-theme-warning));
    background: rgba(var(--v-theme-warning), .14);
  }
  .calendar-exercise strong.calendar-exercise-ghost {
    color: rgb(var(--v-theme-warning));
  }

  @media (max-width: 959.98px) {
    .calendar-exercise { font-size: .7rem; }
    .calendar-exercise strong { display: none; }
  }
</style>
