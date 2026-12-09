<template>
  <VDialog id="wmy-dialog-dlg-1" persistent max-width="760px" :model-value="true">
    <VCard>
      <VCardTitle class="text-subtitle-1 font-weight-medium pb-2 d-flex align-center">
        <VIcon start size="small" color="primary">{{ isEditMode ? 'mdi-pencil' : 'mdi-plus' }}</VIcon>
        {{ formTitle }}
        <VSpacer />
        <DialogCloseButton id="wmy-dialog-close-btn" :disabled="saving || loading" @close="close" />
      </VCardTitle>

      <VCardText class="py-1">
        <VForm ref="formRef" @submit.prevent="save">
          <VRow density="compact">
            <VCol sm="6" cols="12">
              <MyDatePicker
                id="wmy-dialog-date"
                v-model="item.date"
                required
                class="mb-2"
                label="Fecha"
                density="compact"
                :clearable="false"
                variant="outlined"
                :disabled="saving || loading"
                :error-messages="errors?.date"
                :rules="[vrules.requiredField('Fecha')]"
              />
            </VCol>
          </VRow>

          <div class="d-flex align-center mb-1">
            <VBtn
              id="wmy-dialog-toggle-notes-btn"
              size="x-small"
              variant="text"
              color="primary"
              :disabled="saving || loading"
              :prepend-icon="showNotes ? 'mdi-chevron-up' : 'mdi-note-plus-outline'"
              @click="showNotes = !showNotes"
            >
              {{ showNotes ? 'Ocultar nota' : 'Agregar nota' }}
            </VBtn>
          </div>
          <VTextarea
            v-if="showNotes"
            id="wmy-dialog-notes"
            v-model="item.notes"
            rows="1"
            auto-grow
            class="mb-2"
            density="compact"
            variant="outlined"
            label="Notas (opcional)"
            :disabled="saving || loading"
          />

          <div class="text-subtitle-2 my-2">Ejercicios</div>

          <VCard v-for="(row, index) in rows" :key="index" class="pa-3 mb-2" variant="outlined">
            <div class="d-flex align-center mb-1">
              <span class="text-caption text-medium-emphasis">Ejercicio {{ index + 1 }}</span>
              <VSpacer />
              <VBtn
                :id="`wmy-dialog-remove-entry-btn-${index}`"
                icon
                color="error"
                size="x-small"
                variant="text"
                title="Quitar ejercicio"
                :disabled="saving || loading"
                @click="removeRow(index)"
              >
                <VIcon>mdi-delete-outline</VIcon>
              </VBtn>
            </div>
            <VRow density="compact">
              <VCol cols="12">
                <VCombobox
                  :id="`wmy-dialog-exercise-${index}`"
                  v-model="row.workout_exercise_id"
                  clearable
                  item-value="id"
                  density="compact"
                  label="Ejercicio"
                  autocomplete="off"
                  item-title="title"
                  variant="outlined"
                  :return-object="false"
                  :items="exerciseOptions"
                  :disabled="saving || loading"
                />
              </VCol>
              <VCol sm="3" cols="6">
                <VTextField
                  :id="`wmy-dialog-weight-${index}`"
                  v-model="row.weight"
                  min="0"
                  step="0.5"
                  label="Peso"
                  type="number"
                  density="compact"
                  variant="outlined"
                  :disabled="saving || loading"
                />
              </VCol>
              <VCol sm="3" cols="6">
                <VSelect
                  :id="`wmy-dialog-weight-unit-${index}`"
                  v-model="row.weight_unit"
                  label="Unidad"
                  density="compact"
                  item-title="title"
                  item-value="value"
                  variant="outlined"
                  :items="weightUnits"
                  :disabled="saving || loading"
                />
              </VCol>
              <VCol sm="3" cols="6">
                <VTextField
                  :id="`wmy-dialog-reps-${index}`"
                  v-model="row.reps"
                  min="0"
                  label="Reps"
                  type="number"
                  density="compact"
                  variant="outlined"
                  :disabled="saving || loading"
                />
              </VCol>
              <VCol sm="3" cols="6">
                <VTextField
                  :id="`wmy-dialog-duration-${index}`"
                  v-model="row.duration_seconds"
                  min="1"
                  step="1"
                  type="number"
                  label="Segundos"
                  density="compact"
                  variant="outlined"
                  :disabled="saving || loading"
                />
              </VCol>
            </VRow>
          </VCard>

          <VBtn
            id="wmy-dialog-add-entry-btn"
            block
            class="mb-1"
            size="small"
            color="primary"
            variant="outlined"
            :disabled="saving || loading"
            @click="addRow"
          >
            <VIcon start>mdi-plus</VIcon>
            Agregar ejercicio
          </VBtn>

          <div v-if="entriesError" class="text-error text-caption">{{ entriesError }}</div>
        </VForm>
      </VCardText>

      <div class="d-flex justify-end px-4 pb-4">
        <VBtn id="wmy-dialog-cancel-btn" class="mr-4" color="primary" variant="outlined" :disabled="saving || loading" @click="close">
          <VIcon start>mdi-close</VIcon>
          Cancelar
        </VBtn>
        <VBtn id="wmy-dialog-save-btn" color="primary" variant="elevated" :loading="saving || loading" :disabled="saving || loading" @click="save">
          <VIcon start>mdi-content-save</VIcon>
          Guardar
        </VBtn>
      </div>
    </VCard>
  </VDialog>
</template>

<script setup lang="ts">
  import { useValidationErrors } from '~/composables/useValidationErrors'
  import { useVrules } from '~/composables/useVrules'
  import { gripLabel } from '~/constants/workout'

  interface EntryRow {
    workout_exercise_id: number | string | null
    weight: number | string | null
    weight_unit: 'kg' | 'lb'
    reps: number | string | null
    duration_seconds: number | string | null
  }

  interface WorkoutItem {
    id?: number
    date?: string
    notes?: string | null
    entries?: {
      workout_exercise_id: number | string | null
      weight: number | string | null
      weight_unit: 'lb' | 'kg'
      reps: number | string | null
      duration_seconds: number | string | null
    }[]
  }

  const props = withDefaults(
    defineProps<{
      workout?: Record<string, unknown> | null
      loading?: boolean
    }>(),
    {
      workout: null,
    }
  )

  const emit = defineEmits<{
    (e: 'close'): void
    (e: 'save', val: Record<string, unknown>): void
  }>()

  const { WorkoutExercise } = useRepository()
  const { errors, clearErrors } = useValidationErrors()
  const { vrules } = useVrules()

  const formRef = ref()
  const saving = ref(false)
  const entriesError = ref('')
  const exerciseOptions = ref<{ id: number; name: string; title: string }[]>([])
  const weightUnits = [
    { title: 'Libras (lb)', value: 'lb' },
    { title: 'Kilogramos (kg)', value: 'kg' },
  ]
  const rows = ref<EntryRow[]>([])
  const item = ref<WorkoutItem>({ date: today(), notes: '' })
  const showNotes = ref(false)

  const isEditMode = computed(() => !!item.value.id)
  const formTitle = computed(() => (isEditMode.value ? 'Editar Entrenamiento' : 'Nuevo Entrenamiento'))

  watch(
    () => props.loading,
    val => {
      if (!val) saving.value = false
    },
    { immediate: true }
  )

  onMounted(async () => {
    clearErrors()
    const source = props.workout as WorkoutItem | null
    if (source && Object.keys(source).length > 0) {
      item.value = {
        id: source.id,
        date: source.date ?? today(),
        notes: source.notes ?? '',
      }
      showNotes.value = !!source.notes
      rows.value = (source.entries ?? []).map(entry => ({
        workout_exercise_id: entry.workout_exercise_id,
        weight: entry.weight,
        weight_unit: entry.weight_unit ?? 'kg',
        reps: entry.reps,
        duration_seconds: entry.duration_seconds,
      }))
    }
    if (rows.value.length === 0) addRow()

    const response = await WorkoutExercise.index<{ data: { id: number; name: string; grip?: string | null }[] }>({ itemsPerPage: -1 }).catch(() => null)
    exerciseOptions.value = (response?.data ?? []).map(option => {
      const gripText = gripLabel(option.grip)
      return { ...option, title: gripText ? `${option.name} · ${gripText}` : option.name }
    })
  })

  function today(): string {
    const now = new Date()
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    return local.toISOString().slice(0, 10)
  }

  function addRow() {
    rows.value.push({ workout_exercise_id: null, weight: null, weight_unit: 'lb', reps: null, duration_seconds: null })
  }

  function removeRow(index: number) {
    rows.value = rows.value.filter((_, i) => i !== index)
  }

  function close() {
    clearErrors()
    emit('close')
  }

  async function save() {
    if (saving.value || props.loading) return
    entriesError.value = ''

    const { valid } = (await formRef.value?.validate()) ?? { valid: false }
    if (!valid) return

    const entries = rows.value
      .filter(row => row.workout_exercise_id !== null && row.workout_exercise_id !== '')
      .map((row, index) => ({
        workout_exercise_id: row.workout_exercise_id,
        weight: row.weight === '' ? null : row.weight,
        weight_unit: row.weight_unit,
        reps: row.reps === '' ? null : row.reps,
        duration_seconds: row.duration_seconds === '' ? null : row.duration_seconds,
        order: index,
      }))

    if (entries.length === 0) {
      entriesError.value = 'Agrega al menos un ejercicio'
      return
    }

    saving.value = true
    emit('save', {
      id: item.value.id,
      date: item.value.date,
      notes: item.value.notes,
      entries,
    })
  }
</script>

<style scoped></style>
