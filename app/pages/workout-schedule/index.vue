<template>
  <VContainer :fluid="true">
    <VSheet rounded color="white">
      <VRow>
        <VCol cols="auto" class="d-flex align-center">
          <VIcon class="mr-2" color="primary">mdi-calendar-sync</VIcon>
          <span class="text-h6">Programaciones</span>
        </VCol>

        <VCol cols="auto" class="ml-auto d-flex align-center">
          <VBtn id="wsc-refresh-btn" class="mr-4" color="primary" :loading="loading" variant="outlined" @click="refresh">
            <VIcon start>mdi-reload</VIcon>
            Refrescar
          </VBtn>
          <VBtn id="wsc-new-btn" color="success" :disabled="!canManage" @click="newSchedule">
            <VIcon start>mdi-plus</VIcon>
            Nueva Programación
          </VBtn>
        </VCol>

        <VCol cols="12">
          <WorkoutScheduleTable
            v-model:dialog-delete="dialogDelete"
            :loading="loading"
            :response="response"
            :removing-id="removingId"
            :highlight-id="highlightId"
            @edit="editSchedule"
            @delete="deleteSchedule"
            @sorting="handleSorting"
          />
        </VCol>
      </VRow>
    </VSheet>

    <WorkoutScheduleDialog v-if="dialog" :loading="saving" :schedule="schedule" :scheduled-ids="scheduledIds" @close="closeDialog" @save="saveSchedule" />
  </VContainer>
</template>

<script setup lang="ts">
  import { buildApiParams } from '~/utils/buildApiParams'

  definePageMeta({
    title: 'Programaciones',
    icon: 'mdi-calendar-sync',
    permission: ['workout-my-index', 'workout-index'],
    middleware: ['authenticated', 'permission'],
  })

  const { WorkoutSchedule } = useRepository()
  const auth = useAuthStore()

  const response = ref<{ data: unknown[]; total: number }>({ data: [], total: 0 })
  const loading = ref(false)
  const saving = ref(false)
  const dialog = ref(false)
  const schedule = ref<Record<string, unknown> | null>(null)
  const dialogDelete = ref(false)
  const { highlightId, removingId, removeWithAnimation } = useRowHighlight()

  const canManage = computed(() => auth.hasPermission('workout-my-manage', 'workout-manage'))
  const scheduledIds = computed(() => (response.value.data as { workout_exercise_id: number }[]).map(row => row.workout_exercise_id))

  const lastOptions = ref<Record<string, unknown>>({ page: 1, itemsPerPage: 10 })

  {
    const initialResponse = await WorkoutSchedule.index(buildApiParams(lastOptions.value)).catch(() => ({ data: [], total: 0 }))
    response.value = initialResponse as { data: unknown[]; total: number }
  }

  async function loadSchedules(opts: Record<string, unknown>) {
    try {
      loading.value = true
      lastOptions.value = opts
      response.value = await WorkoutSchedule.index(buildApiParams(opts))
    } catch (e) {
      console.error('Error al cargar programaciones', e)
    } finally {
      loading.value = false
    }
  }

  let initialLoaded = false

  function handleSorting(opts: Record<string, unknown>) {
    if (!initialLoaded) {
      initialLoaded = true
      return
    }
    loadSchedules(opts)
  }

  function refresh() {
    if (lastOptions.value) {
      loadSchedules(lastOptions.value)
    }
  }

  function newSchedule() {
    useValidationErrors().clearErrors()
    schedule.value = null
    dialog.value = true
  }

  function editSchedule(item: unknown) {
    useValidationErrors().clearErrors()
    schedule.value = { ...(item as Record<string, unknown>) }
    dialog.value = true
  }

  async function saveSchedule(item: Record<string, unknown>) {
    try {
      saving.value = true
      if (item.id) {
        await WorkoutSchedule.update(item.id as number, { interval_days: item.interval_days })
      } else {
        await WorkoutSchedule.create({ workout_exercise_id: item.workout_exercise_id, interval_days: item.interval_days })
      }
      dialog.value = false
      schedule.value = null
      await loadSchedules(lastOptions.value)
    } catch (e) {
      console.error('Error al guardar la programación', e)
    } finally {
      saving.value = false
    }
  }

  async function deleteSchedule(item: unknown) {
    const row = item as Record<string, unknown>
    try {
      saving.value = true
      await WorkoutSchedule.delete(row.id as number)
      dialogDelete.value = false
      await removeWithAnimation(response, row.id as number)
    } catch (e) {
      console.error('Error al eliminar la programación', e)
    } finally {
      saving.value = false
    }
  }

  function closeDialog() {
    dialog.value = false
    schedule.value = null
    useValidationErrors().clearErrors()
  }
</script>

<style scoped></style>
