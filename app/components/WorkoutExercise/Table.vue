<template>
  <div id="cmp-workout-exercise-table">
    <VDataTableServer
      id="wex-table-items-dt-1"
      v-model:page="page"
      v-model:sort-by="sortBy"
      v-model:items-per-page="itemsPerPage"
      mustSort
      striped="odd"
      :items="items"
      density="compact"
      :headers="headers"
      :loading="loading"
      class="elevation-1"
      :items-length="total"
      :row-props="rowProps"
      :search="props.search"
      items-per-page-text="Filas por página"
      :items-per-page-options="props.itemsPerPageOptions ?? [10, 15, 30]"
      @update:options="onUpdateOptions"
    >
      <template #[`item.name`]="{ item }">
        <VIcon v-if="gripIcon(item.grip)" size="18" class="mr-2" color="primary" :title="gripLabel(item.grip)">{{ gripIcon(item.grip) }}</VIcon>
        {{ item.name }}
      </template>

      <template #[`item.muscles`]="{ item }">
        <VChip v-for="m in musclesOf(item)" :key="m" class="ma-1" size="small" variant="tonal">
          {{ m }}
        </VChip>
        <span v-if="musclesOf(item).length === 0" class="text-medium-emphasis">—</span>
      </template>

      <template #[`item.photos`]="{ item }">
        <VImg
          v-for="(url, i) in photosOf(item).slice(0, 3)"
          :key="i"
          cover
          :src="url"
          width="40"
          height="40"
          class="rounded ma-1"
        />
        <span v-if="photosOf(item).length === 0" class="text-medium-emphasis">Sin fotos</span>
      </template>

      <template #[`item.actions`]="{ item }">
        <VBtn
          :id="`wex-table-edit-btn-${item.id}`"
          icon
          class="ma-1"
          size="small"
          title="Editar"
          color="primary"
          rounded="circle"
          variant="outlined"
          @click="emit('edit', item)"
        >
          <VIcon size="x-large">mdi-pencil</VIcon>
        </VBtn>
        <VBtn
          :id="`wex-table-delete-btn-${item.id}`"
          icon
          class="ma-1"
          size="small"
          color="error"
          rounded="circle"
          title="Eliminar"
          variant="outlined"
          @click="confirmDelete(item)"
        >
          <VIcon size="x-large">mdi-delete</VIcon>
        </VBtn>
      </template>

      <template #no-data>
        <div class="text-center pa-4">
          <VIcon color="grey-lighten-1">mdi-dumbbell</VIcon>
          <span class="text-body-1 text-grey">No se encontraron ejercicios</span>
        </div>
      </template>
    </VDataTableServer>

    <DialogDelete
      v-if="dialogDelete"
      :dialog="dialogDeleteProp"
      @ok="item => emit('delete', item)"
      @close="emit('update:dialogDelete', false)"
    />
  </div>
</template>

<script setup lang="ts">
import { rowPropsFor } from '~/composables/useRowHighlight'
import { gripIcon, gripLabel } from '~/constants/workout'

interface Header {
  title: string
  value: string
  sortable: boolean
  align?: 'start' | 'center' | 'end'
  width?: string
}

const props = withDefaults(defineProps<{
  dialogDelete: unknown
  response?: { total?: number; data?: unknown[] } | null
  loading?: boolean
  search?: string
  highlightId?: number | null
  removingId?: number | string | null
  initialSortBy?: { key: string; order: string }[]
  initialItemsPerPage?: number
  itemsPerPageOptions?: number[]
}>(), {
  initialSortBy: () => [{ key: 'name', order: 'asc' }],
  initialItemsPerPage: 10,
})

const emit = defineEmits<{
  (e: 'update:dialogDelete', val: boolean): void
  (e: 'sorting', val: Record<string, unknown>): void
  (e: 'edit', val: unknown): void
  (e: 'delete', val: unknown): void
}>()

const page = ref(1)
const itemsPerPage = ref(props.initialItemsPerPage)
const sortBy = ref<{ key: string; order: 'asc' | 'desc' }[]>([...props.initialSortBy] as { key: string; order: 'asc' | 'desc' }[])
const dialogDeleteProp = ref<Record<string, unknown>>({})

const headers: Header[] = [
  { title: 'Nombre', value: 'name', align: 'start', sortable: true },
  { title: 'Músculos', value: 'muscles', align: 'start', sortable: false },
  { title: 'Fotos', value: 'photos', align: 'start', sortable: false },
  { title: 'Acciones', value: 'actions', align: 'center', sortable: false, width: '160px' },
]

const total = computed(() => props.response?.total ?? 0)
const items = computed(() => props.response?.data ?? [])
const loading = computed(() => props.loading ?? false)

const rowProps = rowPropsFor(
  () => props.highlightId,
  () => props.removingId,
)

function musclesOf(item: unknown): string[] {
  const muscles = (item as { muscles?: string[] }).muscles
  return Array.isArray(muscles) ? muscles : []
}

function photosOf(item: unknown): string[] {
  const urls = (item as { photos_urls?: string[] }).photos_urls
  return Array.isArray(urls) ? urls : []
}

function onUpdateOptions(val: Record<string, unknown>) {
  emit('sorting', val)
}

function confirmDelete(item: unknown) {
  dialogDeleteProp.value = {
    title: '¿Eliminar ejercicio?',
    text: 'Se eliminará 1 registro: ',
    strong: (item as Record<string, unknown>).name,
    payload: item,
  }
  emit('update:dialogDelete', true)
}
</script>

<style scoped></style>