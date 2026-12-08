<template>
  <VDialog id="wex-dialog-dlg-1" persistent max-width="640px" :model-value="true">
    <VCard>
      <VCardTitle class="text-subtitle-1 font-weight-medium pb-2 d-flex align-center">
        <VIcon start size="small" color="primary">{{ isEditMode ? 'mdi-pencil' : 'mdi-plus' }}</VIcon>
        {{ formTitle }}
        <VSpacer />
        <DialogCloseButton id="wex-dialog-close-btn" :disabled="saving || loading" @close="close" />
      </VCardTitle>

      <VCardText class="py-1">
        <VForm ref="formRef" @submit.prevent="save">
          <VTextField
            id="wex-dialog-name"
            v-model="item.name"
            required
            autofocus
            class="mb-2"
            density="compact"
            variant="outlined"
            label="Nombre del ejercicio"
            :disabled="saving || loading"
            :error-messages="errors?.name"
            :rules="[vrules.requiredField('Nombre')]"
            @keyup.enter="save"
          />

          <VCombobox
            id="wex-dialog-muscles"
            v-model="item.muscles"
            chips
            multiple
            class="mb-2"
            closable-chips
            density="compact"
            variant="outlined"
            :items="muscleOptions"
            label="Músculos afectados"
            :disabled="saving || loading"
          />

          <div class="mb-2">
            <div class="text-caption text-medium-emphasis">Agarre</div>
            <div class="d-flex flex-wrap">
              <VCheckbox
                v-for="option in GRIP_OPTIONS"
                :id="`wex-dialog-grip-${option.value}`"
                :key="option.value"
                hide-details
                density="compact"
                :label="option.title"
                :disabled="saving || loading"
                :model-value="grips.includes(option.value)"
                @update:model-value="(checked: boolean) => toggleGrip(option.value, checked)"
              />
            </div>
          </div>

          <VFileInput
            id="wex-dialog-files"
            v-model="pendingFiles"
            multiple
            class="mb-2"
            accept="image/*"
            density="compact"
            variant="outlined"
            label="Agregar fotos"
            prepend-icon="mdi-camera"
            :disabled="saving || loading"
          />

          <VRow density="compact">
            <VCol v-for="(photo, index) in photoItems" :key="index" cols="auto">
              <VCard class="pa-1" variant="outlined">
                <VImg cover width="96" height="96" class="rounded" :src="photo.url" />
                <div class="d-flex justify-center mt-1">
                  <VBtn
                    :id="`wex-dialog-photo-up-btn-${index}`"
                    icon
                    title="Subir"
                    size="x-small"
                    variant="text"
                    :disabled="index === 0 || saving || loading"
                    @click="movePhoto(index, -1)"
                  >
                    <VIcon>mdi-arrow-up</VIcon>
                  </VBtn>
                  <VBtn
                    :id="`wex-dialog-photo-down-btn-${index}`"
                    icon
                    title="Bajar"
                    size="x-small"
                    variant="text"
                    :disabled="index === photoItems.length - 1 || saving || loading"
                    @click="movePhoto(index, 1)"
                  >
                    <VIcon>mdi-arrow-down</VIcon>
                  </VBtn>
                  <VBtn
                    :id="`wex-dialog-photo-remove-btn-${index}`"
                    icon
                    color="error"
                    size="x-small"
                    title="Quitar"
                    variant="text"
                    :disabled="saving || loading"
                    @click="removePhoto(index)"
                  >
                    <VIcon>mdi-close</VIcon>
                  </VBtn>
                </div>
              </VCard>
            </VCol>
          </VRow>
        </VForm>
      </VCardText>

      <div class="d-flex justify-end px-4 pb-4">
        <VBtn id="wex-dialog-cancel-btn" class="mr-4" color="primary" variant="outlined" :disabled="saving || loading" @click="close">
          <VIcon start>mdi-close</VIcon>
          Cancelar
        </VBtn>
        <VBtn id="wex-dialog-save-btn" color="primary" variant="elevated" :loading="saving || loading" :disabled="saving || loading" @click="save">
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
import { GRIP_OPTIONS } from '~/constants/workout'

interface PhotoItem {
  value: string
  url: string
}

interface ExerciseItem {
  id?: number
  name?: string
  muscles?: string[]
  grip?: string | null
  photos?: string[]
  photos_urls?: string[]
}

const props = withDefaults(defineProps<{
  exercise?: Record<string, unknown> | null
  loading?: boolean
}>(), {
  exercise: null,
})

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', val: Record<string, unknown>): void
}>()

const { errors, clearErrors } = useValidationErrors()
const { vrules } = useVrules()

const muscleOptions = [
  'Abdomen', 'Antebrazo', 'Bíceps', 'Cardio', 'Cuádriceps',
  'Espalda', 'Glúteos', 'Hombros', 'Isquiotibiales', 'Oblicuos',
  'Pantorrillas', 'Pecho', 'Trapecio', 'Tríceps',
]

const formRef = ref()
const saving = ref(false)
const pendingFiles = ref<File[]>([])
const photoItems = ref<PhotoItem[]>([])
const item = ref<ExerciseItem>({ name: '', muscles: [] })
// One exercise is created per marked grip; none marked creates a single one without grip.
const grips = ref<string[]>([])

const isEditMode = computed(() => !!item.value.id)
const formTitle = computed(() => (isEditMode.value ? 'Editar Ejercicio' : 'Nuevo Ejercicio'))

watch(() => props.loading, val => {
  if (!val) saving.value = false
}, { immediate: true })

onMounted(() => {
  clearErrors()
  const source = props.exercise as ExerciseItem | null
  if (source && Object.keys(source).length > 0) {
    item.value = {
      id: source.id,
      name: source.name ?? '',
      muscles: source.muscles ?? [],
      grip: source.grip ?? null,
    }
    const paths = source.photos ?? []
    const urls = source.photos_urls ?? []
    photoItems.value = paths.map((path, index) => ({ value: path, url: urls[index] ?? path }))
    grips.value = source.grip ? [source.grip] : []
  }
})

// Keeps the canonical prono / neutral / supino order regardless of click order.
function toggleGrip(value: string, checked: boolean) {
  grips.value = GRIP_OPTIONS.map(option => option.value)
    .filter(grip => (grip === value ? checked : grips.value.includes(grip)))
}

watch(pendingFiles, files => {
  if (!files || files.length === 0) return

  for (const file of files) {
    const reader = new FileReader()
    reader.onload = () => {
      const url = reader.result as string
      photoItems.value.push({ value: url, url })
    }
    reader.readAsDataURL(file)
  }

  // Reset the input so the next selection only carries the new files.
  nextTick(() => {
    pendingFiles.value = []
  })
})

function movePhoto(index: number, delta: number) {
  const target = index + delta
  if (target < 0 || target >= photoItems.value.length) return
  const next = [...photoItems.value]
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved!)
  photoItems.value = next
}

function removePhoto(index: number) {
  photoItems.value = photoItems.value.filter((_, i) => i !== index)
}

function close() {
  clearErrors()
  emit('close')
}

async function save() {
  if (saving.value || props.loading) return
  const { valid } = (await formRef.value?.validate()) ?? { valid: false }
  if (!valid) return
  saving.value = true
  emit('save', {
    ...item.value,
    grip: grips.value[0] ?? null,
    grips: [...grips.value],
    photos: photoItems.value.map(photo => photo.value),
  })
}
</script>

<style scoped></style>