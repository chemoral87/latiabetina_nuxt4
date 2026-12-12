<template>
  <VChip size="small" color="primary" variant="tonal" class="calendar-exercise">
    <span class="calendar-exercise-name">
      <VIcon v-if="icon" size="14" :title="label" class="calendar-exercise-grip">{{ icon }}</VIcon>
      {{ shortName }}
    </span>
    <strong>{{ exercise.total }} {{ exercise.unit }}</strong>
  </VChip>
</template>

<script setup lang="ts">
  import { gripIcon, gripLabel } from '~/constants/workout'

  const props = defineProps<{ exercise: { name: string; total: number; unit: string; grip?: string | null } }>()
  const icon = computed(() => gripIcon(props.exercise.grip))
  const label = computed(() => gripLabel(props.exercise.grip))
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
  }

  @media (max-width: 959.98px) {
    .calendar-exercise { font-size: .7rem; }
    .calendar-exercise strong { display: none; }
  }
</style>
