<template>
  <VDialog :id="id" persistent max-width="500px" :model-value="true">
    <VCard>
      <VCardTitle class="text-subtitle-1 font-weight-medium pb-2 d-flex align-center">
        <VIcon start size="small" color="primary">{{ iconTitle }}</VIcon>
        {{ formTitle }}
        <VSpacer />
        <DialogCloseButton id="con-dialog-close-btn" :disabled="saving || loading" @close="close" />
      </VCardTitle>

      <VCardText class="py-1">
        <VForm ref="formRef" @submit.prevent="save">
          <OrganizationSelect
            v-model="item.org_id"
            hide-one
            autofocus
            class="mb-2"
            density="compact"
            variant="outlined"
            prevent-auto-select
            label="Organización"
             :required="!singleOrg"
             :permission="permission"
             :disabled="saving || loading"
             :error-messages="errors?.org_id"
             :rules="singleOrg ? [] : [vrules.requiredField('Organización')]"
           />
           <VTextField
            id="con-dialog-folio-number"
             v-model="item.folio_number"
             required
             pattern="[0-9]*"
             density="compact"
             variant="outlined"
             inputmode="numeric"
             label="Número de Folio"
             :disabled="saving || loading"
             :error-messages="errors?.folio_number"
             :rules="[vrules.requiredField('Número de Folio'), numericFolio]"
             @keyup.enter="save"
             @update:model-value="sanitizeFolio"
          />
          <MyDatePicker
            v-model="item.date"
            required
            class="mt-2"
            label="Fecha"
            density="compact"
            variant="outlined"
            :disabled="saving || loading"
            :error-messages="errors?.date"
            :rules="[vrules.requiredField('Fecha')]"
          />
        </VForm>
      </VCardText>

      <div class="d-flex justify-end px-4 pb-4">
        <VBtn id="con-dialog-cancel-btn" class="mr-4" color="primary" variant="outlined" :disabled="saving || loading" @click="close">
          <VIcon start>mdi-close</VIcon>
          Cancelar
        </VBtn>
        <VBtn id="con-dialog-save-btn" color="primary" variant="elevated" :loading="saving || loading" :disabled="saving || loading" @click="save">
          <VIcon start>mdi-content-save</VIcon>
          Guardar
        </VBtn>
      </div>
    </VCard>
  </VDialog>
</template>

<script setup lang="ts">
import { useValidationErrors } from "~/composables/useValidationErrors"
import { useVrules } from "~/composables/useVrules"
import { localDateTimeString } from "~/utils/date"

interface SheetItem {
  id?: number | null
  org_id?: number | string | null
  folio_number?: string
  date?: string | null
}

const props = withDefaults(defineProps<{
  id?: string
  sheet?: Record<string, unknown>
  loading?: boolean
  permission?: string
}>(), {
  id: "con-dialo-dlg-1",
  permission: "conso-sheet-index",
})

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', val: Record<string, unknown>): void
}>()

const { errors, clearErrors } = useValidationErrors()
const { vrules } = useVrules()
const auth = useAuthStore()
const singleOrg = computed(() => (auth.orgIdsFor(props.permission ?? "conso-sheet-index") ?? []).length === 1)

const formRef = ref()
const item = ref<SheetItem>({
  id: null,
  org_id: null,
  folio_number: "",
  date: "",
})
const saving = ref(false)

const numericFolio = (value: string) => /^\d+$/.test(value) || "El Número de Folio solo debe contener números"

function sanitizeFolio(value: string) {
  item.value.folio_number = value.replace(/\D/g, "")
}

const isEditMode = computed(() => !!item.value.id)
const iconTitle = computed(() => (isEditMode.value ? "mdi-pencil" : "mdi-plus"))
const formTitle = computed(() => (isEditMode.value ? "Editar Consolidado" : "Nuevo Consolidado"))

// Reset the local guard when the parent finishes the API call (success or error)
watch(() => props.loading, (val) => {
  if (!val) saving.value = false
}, { immediate: true })

watch(
  () => props.sheet,
  (val) => {
    if (val && Object.keys(val).length > 0) {
      item.value = { ...item.value, ...val } as SheetItem
    }
  },
  { immediate: true, deep: true },
)

onMounted(() => {
  if (props.sheet && Object.keys(props.sheet).length > 0) {
    item.value = { ...item.value, ...props.sheet } as SheetItem
  } else {
    // Default to today (local time — toISOString() is UTC and rolls to tomorrow after 18:00 in UTC-6)
    item.value.date = localDateTimeString().slice(0, 10)
  }
  clearErrors()
})

function close() {
  emit("close")
}

async function save() {
  if (singleOrg.value && !item.value.org_id) {
    item.value.org_id = auth.orgIdsFor(props.permission ?? "conso-sheet-index")[0] ?? null
  }
  if (saving.value || props.loading) return
  const { valid } = await formRef.value?.validate() ?? { valid: false }
  if (!valid) return
  if (saving.value || props.loading) return
  saving.value = true
  emit("save", { ...item.value })
}
</script>
