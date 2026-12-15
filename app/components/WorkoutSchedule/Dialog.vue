<template>
  <VDialog id="wsc-dialog-dlg-1" persistent max-width="560px" :model-value="true">
    <VCard>
      <VCardTitle class="text-subtitle-1 font-weight-medium pb-2 d-flex align-center">
        <VIcon start size="small" color="primary">mdi-calendar-sync</VIcon>
        {{ formTitle }}
        <VSpacer />
        <DialogCloseButton id="wsc-dialog-close-btn" :disabled="saving || loading" @close="close" />
      </VCardTitle>

      <VCardText class="py-1 px-1">
        <VForm ref="formRef" @submit.prevent="save">
          <VCombobox
            id="wsc-dialog-exercise"
            v-model="item.workout_exercise_id"
            clearable
            class="mb-2"
            item-value="id"
            density="compact"
            label="Ejercicio"
            autocomplete="off"
            item-title="title"
            variant="outlined"
            :return-object="false"
            :items="exerciseOptions"
            :disabled="saving || loading || isEditMode"
            :rules="[vrules.requiredField('Ejercicio')]"
          />
          <VTextField
            id="wsc-dialog-interval"
            v-model.number="item.interval_days"
            min="1"
            step="1"
            type="number"
            density="compact"
            variant="outlined"
            label="Repetir cada (días)"
            :disabled="saving || loading"
            :rules="[vrules.requiredField('Intervalo')]"
          />
        </VForm>
      </VCardText>

      <div class="d-flex justify-end px-2 pb-4">
        <VBtn id="wsc-dialog-cancel-btn" class="mr-4" color="primary" variant="outlined" :disabled="saving || loading" @click="close">
          <VIcon start>mdi-close</VIcon>
          Cancelar
        </VBtn>
        <VBtn id="wsc-dialog-save-btn" color="primary" variant="elevated" :loading="saving || loading" :disabled="saving || loading" @click="save">
          <VIcon start>mdi-content-save</VIcon>
          Guardar
        </VBtn>
      </div>
    </VCard>
  </VDialog>
</template>

<script setup lang="ts">
  import { useVrules } from '~/composables/useVrules'
  import { gripLabel } from '~/constants/workout'

  interface ScheduleItem {
    id?: number
    workout_exercise_id: number | null
    interval_days: number | string | null
  }

  const props = withDefaults(
    defineProps<{
      schedule?: Record<string, unknown> | null
      scheduledIds?: number[]
      loading?: boolean
    }>(),
    {
      schedule: null,
      scheduledIds: () => [],
    }
  )

  const emit = defineEmits<{
    (e: 'close'): void
    (e: 'save', val: Record<string, unknown>): void
  }>()

  const { WorkoutExercise } = useRepository()
  const { vrules } = useVrules()

  const formRef = ref()
  const saving = ref(false)
  const exerciseOptions = ref<{ id: number; title: string }[]>([])
  const item = ref<ScheduleItem>({ workout_exercise_id: null, interval_days: null })

  const isEditMode = computed(() => !!item.value.id)
  const formTitle = computed(() => (isEditMode.value ? 'Editar programación' : 'Nueva programación'))

  watch(
    () => props.loading,
    val => {
      if (!val) saving.value = false
    },
    { immediate: true }
  )

  onMounted(async () => {
    const source = props.schedule
    if (source && Object.keys(source).length > 0) {
      item.value = {
        id: source.id as number,
        workout_exercise_id: source.workout_exercise_id as number,
        interval_days: source.interval_days as number,
      }
    }

    const response = await WorkoutExercise.index<{ data: { id: number; name: string; grip?: string | null }[] }>({ itemsPerPage: -1 }).catch(() => null)
    // Exercises that already have a schedule are edited from their own row.
    const taken = new Set(props.scheduledIds)
    exerciseOptions.value = (response?.data ?? [])
      .filter(option => !taken.has(option.id) || option.id === item.value.workout_exercise_id)
      .map(option => {
        const gripText = gripLabel(option.grip)
        return { id: option.id, title: gripText ? `${option.name} · ${gripText}` : option.name }
      })
  })

  function close() {
    emit('close')
  }

  async function save() {
    if (saving.value || props.loading) return

    const { valid } = (await formRef.value?.validate()) ?? { valid: false }
    if (!valid) return

    saving.value = true
    emit('save', {
      id: item.value.id,
      workout_exercise_id: item.value.workout_exercise_id,
      interval_days: Number(item.value.interval_days),
    })
  }
</script>

<style scoped></style>
