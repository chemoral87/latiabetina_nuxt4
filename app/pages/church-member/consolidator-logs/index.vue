<template>
  <VContainer class="" :fluid="true">
    <ChurchMemberConsolidatorLogPanel />
  </VContainer>
</template>

<script setup lang="ts">
  definePageMeta({
    title: 'Historial de Consolidadores',
    icon: 'mdi-history',
    permission: 'church-member-consolidator-logs-index',
    middleware: ['authenticated', 'permission'],
  })
</script>

<style scoped></style>
