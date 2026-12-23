<template>
  <VContainer :fluid="true">
    <VSheet rounded color="white">
      <VRow>
        <VCol md="3" cols="12">
          <VSelect
            id="wex-index-muscles-filter"
            v-model="selectedMuscles"
            chips
            multiple
            clearable
            hide-details
            closable-chips
            density="compact"
            variant="outlined"
            :items="muscleOptions"
            label="Músculos afectados"
          />
        </VCol>
        <VCol md="3" cols="12">
          <VTextField
            id="wex-index-filter"
            v-model="filterInput"
            clearable
            hide-details
            density="compact"
            variant="outlined"
            append-inner-icon="mdi-magnify"
            placeholder="Buscar ejercicio..."
          />
        </VCol>

        <VCol cols="auto" class="d-flex align-center">
          <VBtnToggle id="wex-view-toggle" v-model="displayMode" divided mandatory class="mr-4" color="primary" density="compact" variant="outlined">
            <VBtn id="wex-view-table-btn" value="table" aria-label="Vista de tabla">
              <VIcon>mdi-table</VIcon>
            </VBtn>
            <VBtn id="wex-view-card-btn" value="cards" aria-label="Vista de tarjetas">
              <VIcon>mdi-view-grid</VIcon>
            </VBtn>
          </VBtnToggle>
          <VBtn id="wex-refresh-btn" color="primary" :loading="loading" variant="outlined" @click="refreshExercises">
            <VIcon start>mdi-reload</VIcon>
            Refrescar
          </VBtn>
        </VCol>
        <VCol cols="auto" class="d-flex align-center">
          <VBtn id="wex-new-btn" color="success" :disabled="!canManage" @click="newExercise">
            <VIcon start>mdi-plus</VIcon>
            Nuevo
          </VBtn>
        </VCol>

        <VCol cols="12">
          <VRow v-if="displayMode === 'cards'" id="wex-card-list">
            <VCol v-for="item in exercises" :key="item.id" lg="3" md="4" sm="6" cols="12">
              <VCard :id="`wex-card-${item.id}`" height="100%" variant="outlined">
                <VImg v-if="photosOf(item).length" cover height="180" alt="Foto del ejercicio" :src="photosOf(item)[0]" />
                <VCardItem>
                  <VCardTitle class="text-subtitle-1">
                    <VIcon v-if="gripIcon(item.grip)" size="18" class="mr-2" color="primary" :title="gripLabel(item.grip)">{{ gripIcon(item.grip) }}</VIcon>
                    {{ item.name }}
                  </VCardTitle>
                  <VCardSubtitle>
                    <VChip v-for="muscle in musclesOf(item)" :key="muscle" class="ma-1" size="small" variant="tonal">
                      {{ muscle }}
                    </VChip>
                    <span v-if="musclesOf(item).length === 0">Sin músculos asignados</span>
                  </VCardSubtitle>
                </VCardItem>
                <VCardActions>
                  <VBtn :id="`wex-card-edit-btn-${item.id}`" size="small" variant="outlined" @click="editExercise(item)">
                    <VIcon start>mdi-pencil</VIcon>
                    Editar
                  </VBtn>
                  <VBtn :id="`wex-card-delete-btn-${item.id}`" size="small" color="error" variant="text" @click="confirmDelete(item)">
                    <VIcon start>mdi-delete</VIcon>
                    Eliminar
                  </VBtn>
                </VCardActions>
              </VCard>
            </VCol>
            <VCol v-if="exercises.length === 0" cols="12" class="text-center text-medium-emphasis pa-6"> No se encontraron ejercicios </VCol>
            <VCol cols="12" class="d-flex flex-wrap justify-center align-center ga-4 mt-2">
              <VSelect
                id="wex-cards-per-page"
                hide-details
                density="compact"
                label="Por página"
                variant="outlined"
                class="wex-per-page"
                :items="perPageOptions"
                :model-value="Number(lastOptions.itemsPerPage)"
                @update:model-value="changePerPage"
              />
              <VPagination
                id="wex-cards-pagination"
                color="primary"
                :total-visible="7"
                :length="pageCount"
                :model-value="Number(lastOptions.page)"
                @update:model-value="changePage"
              />
            </VCol>
          </VRow>
          <WorkoutExerciseTable
            v-else
            v-model:dialog-delete="exerciseDialogDelete"
            :loading="loading"
            :response="response"
            :search="filterExercise"
            :removing-id="removingId"
            :highlight-id="highlightId"
            :initial-sort-by="lastOptions.sortBy"
            :items-per-page-options="perPageOptions"
            :initial-items-per-page="Number(lastOptions.itemsPerPage)"
            @edit="editExercise"
            @delete="deleteExercise"
            @sorting="handleSorting"
          />
        </VCol>
      </VRow>
    </VSheet>

    <DialogDelete v-if="cardDialogDelete" :loading="saving" :dialog="cardDeleteDialog" @close="cardDialogDelete = false" @ok="deleteExercise(deleteDialogItem)" />

    <WorkoutExerciseDialog v-if="exerciseDialog" :loading="saving" :exercise="exercise" @close="closeDialog" @save="saveExercise" />
  </VContainer>
</template>

<script setup lang="ts">
  import { buildApiParams } from '~/utils/buildApiParams'
  import { gripIcon, gripLabel } from '~/constants/workout'

  definePageMeta({
    title: 'Ejercicios',
    icon: 'mdi-dumbbell',
    permission: 'workout-exercise-index',
    middleware: ['authenticated', 'permission'],
  })

  const { WorkoutExercise } = useRepository()
  const auth = useAuthStore()

  const filterInput = ref('')
  const filterExercise = ref('')
  const selectedMuscles = ref<string[]>([])
  const muscleOptions = [
    'Abdomen',
    'Antebrazo',
    'Bíceps',
    'Cara',
    'Cardio',
    'Cuádriceps',
    'Espalda',
    'Glúteos',
    'Hombros',
    'Isquiotibiales',
    'Oblicuos',
    'Pantorrillas',
    'Pecho',
    'Trapecio',
    'Tríceps',
  ]
  const displayMode = ref<'table' | 'cards'>('table')
  const exercise = ref<Record<string, unknown> | null>(null)
  const response = ref<{ data: unknown[]; total: number }>({ data: [], total: 0 })
  const loading = ref(false)
  const saving = ref(false)
  const exerciseDialog = ref(false)
  const exerciseDialogDelete = ref(false)
  const cardDialogDelete = ref(false)
  const cardDeleteDialog = ref<Record<string, unknown>>({})
  const { highlightId, prependCreated, updateRow, removingId, removeWithAnimation } = useRowHighlight()

  const canManage = computed(() => auth.hasPermission('workout-exercise-manage'))
  const exercises = computed(() => (response.value.data ?? []) as Array<Record<string, unknown> & { id: number; name: string; grip?: string | null }>)

  function musclesOf(item: Record<string, unknown>): string[] {
    return Array.isArray(item.muscles) ? (item.muscles as string[]) : []
  }

  function photosOf(item: Record<string, unknown>): string[] {
    return Array.isArray(item.photos_urls) ? (item.photos_urls as string[]) : []
  }

  function confirmDelete(item: Record<string, unknown>) {
    deleteDialogItem.value = item
    cardDeleteDialog.value = {
      title: '¿Eliminar ejercicio?',
      text: 'Se eliminará 1 registro: ',
      strong: item.name,
      payload: item,
    }
    cardDialogDelete.value = true
  }

  const deleteDialogItem = ref<Record<string, unknown> | null>(null)

  const lastOptions = ref<Record<string, unknown> & { sortBy: { key: string; order: string }[] }>({
    page: 1,
    itemsPerPage: 10,
    sortBy: [{ key: 'name', order: 'asc' }],
  })

  {
    const apiParams = buildApiParams(lastOptions.value)
    const initialResponse = await WorkoutExercise.index(apiParams).catch(() => ({ data: [], total: 0 }))
    response.value = initialResponse as { data: unknown[]; total: number }
  }

  useDebouncedFilter(filterInput, filterExercise)

  watch(
    selectedMuscles,
    () => {
      loadExercises(lastOptions.value)
    },
    { deep: true }
  )

  async function loadExercises(opts: Record<string, unknown>) {
    try {
      loading.value = true
      lastOptions.value = opts as typeof lastOptions.value
      const params = buildApiParams(opts)
      if (filterExercise.value && !params.filter) params.filter = filterExercise.value
      if (selectedMuscles.value.length) params.muscles = selectedMuscles.value
      response.value = await WorkoutExercise.index(params)
    } catch (error) {
      console.error(error)
    } finally {
      loading.value = false
    }
  }

  async function refreshExercises() {
    if (lastOptions.value) {
      await loadExercises(lastOptions.value)
    }
  }

  const pageCount = computed(() => Math.max(1, Math.ceil((response.value.total || 0) / Number(lastOptions.value.itemsPerPage || 10))))

  const perPageOptions = [10, 15, 30]

  function changePage(page: number) {
    loadExercises({ ...lastOptions.value, page })
  }

  function changePerPage(value: number) {
    if (!value) return
    loadExercises({ ...lastOptions.value, page: 1, itemsPerPage: value })
  }

  let initialLoaded = false

  function handleSorting(opts: Record<string, unknown>) {
    if (!initialLoaded) {
      initialLoaded = true
      return
    }
    loadExercises(opts)
  }

  function newExercise() {
    useValidationErrors().clearErrors()
    exercise.value = {}
    exerciseDialog.value = true
  }

  function editExercise(val: unknown) {
    useValidationErrors().clearErrors()
    exercise.value = { ...(val as Record<string, unknown>) }
    exerciseDialog.value = true
  }

  async function deleteExercise(val: unknown) {
    const item = val as Record<string, unknown>
    try {
      saving.value = true
      await WorkoutExercise.delete(item.id as number)
      exerciseDialogDelete.value = false
      cardDialogDelete.value = false
      await removeWithAnimation(response, item.id as number)
    } catch (e) {
      console.error('Error al eliminar el ejercicio', e)
    } finally {
      saving.value = false
    }
  }

  async function saveExercise(item: Record<string, unknown>) {
    const payload: Record<string, unknown> = { ...item }
    const grips = (payload.grips as string[] | undefined) ?? []
    delete payload.grips
    try {
      saving.value = true
      if (payload.id) {
        const res = await WorkoutExercise.update<Record<string, unknown>>(payload.id as number, payload)
        const updated = (res as Record<string, unknown>)?.data as Record<string, unknown> | undefined
        if (updated) updateRow(response, updated)
      } else {
        for (const grip of grips.length ? grips : [null]) {
          const res = await WorkoutExercise.create<Record<string, unknown>>({ ...payload, grip })
          const created = (res as Record<string, unknown>)?.data as Record<string, unknown> | undefined
          if (created) prependCreated(response, created)
        }
      }
      exerciseDialog.value = false
      exercise.value = null
    } catch (e) {
      console.error('Error al guardar el ejercicio', e)
    } finally {
      saving.value = false
    }
  }

  function closeDialog() {
    exerciseDialog.value = false
    exercise.value = null
    useValidationErrors().clearErrors()
  }
</script>

<style scoped>
  .wex-per-page {
    max-width: 140px;
  }
</style>
