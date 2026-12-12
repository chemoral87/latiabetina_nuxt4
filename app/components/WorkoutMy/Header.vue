<template>
  <div class="d-flex flex-wrap align-center mb-5 ga-2">
    <div class="d-flex align-center">
      <VIcon size="28" class="mr-3" color="primary">mdi-dumbbell</VIcon>
      <div>
        <div class="text-h5 font-weight-bold">Mis entrenamientos</div>
        <div class="text-body-2 text-medium-emphasis">Planifica y revisa tu progreso</div>
      </div>
    </div>
    <VSpacer />
    <div class="calendar-nav d-flex align-center ga-1">
      <VBtn id="wmy-calendar-prev-btn" icon color="primary" variant="tonal" aria-label="Mes anterior" @click="$emit('change', -1)"><VIcon>mdi-chevron-left</VIcon></VBtn>
      <div class="calendar-month-title text-subtitle-1 font-weight-bold text-capitalize">{{ title }}</div>
      <VBtn id="wmy-calendar-next-btn" icon color="primary" variant="tonal" aria-label="Mes siguiente" @click="$emit('change', 1)"><VIcon>mdi-chevron-right</VIcon></VBtn>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ title: string }>()
defineEmits<{ change: [offset: number] }>()
</script>

<style scoped>
.calendar-month-title { min-width: 150px; text-align: center; }

@media (max-width: 959.98px) {
  .calendar-nav { width: 100%; justify-content: center; }
  .calendar-month-title { min-width: 0; }
}
</style>
