<template>
  <VChip size="small" color="primary" variant="tonal" class="calendar-exercise">
    <span class="calendar-exercise-name">{{ shortName }}</span>
    <strong>{{ exercise.total }} {{ exercise.unit }}</strong>
  </VChip>
</template>

<script setup lang="ts">
  const props = defineProps<{ exercise: { name: string; total: number; unit: string } }>()
  const shortName = computed(() =>
    props.exercise.name
      .split(/\s+/)
      .filter(Boolean)
      .map(word => word.slice(0, 2))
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
  .calendar-exercise strong {
    color: rgb(var(--v-theme-primary));
    text-align: right;
  }
</style>
