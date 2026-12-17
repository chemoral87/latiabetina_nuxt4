<template>
  <VSheet rounded class="pa-1" color="white" elevation="3">
    <VRow density="compact">
      <VCol md="2" sm="4" cols="12">
        <VTextField
          id="cml-index-filter"
          v-model="filterInput"
          clearable
          hide-details
          label="Filtro"
          density="compact"
          variant="outlined"
          placeholder="Filtro"
          append-inner-icon="mdi-magnify"
        />
      </VCol>
      <VCol md="2" sm="4" cols="6">
        <VSelect
          id="cml-index-action"
          v-model="filterAction"
          clearable
          hide-details
          label="Acción"
          density="compact"
          variant="outlined"
          :items="actionOptions"
        />
      </VCol>
      <VCol cols="auto" class="d-flex align-center">
        <VBtn
          id="cml-refresh-btn"
          color="primary"
          :loading="loading"
          variant="outlined"
          @click="fetchData"
        >
          <VIcon start>mdi-reload</VIcon>
          Refrescar
        </VBtn>
      </VCol>
      <VCol cols="12">
        <ChurchMemberConsolidatorLogTable
          :loading="loading"
          :response="response"
          :highlight-id="highlightId"
          :initial-sort-by="lastOptions.sortBy"
          @sorting="handleSorting"
        />
      </VCol>
    </VRow>
  </VSheet>
</template>

<script setup lang="ts">
  import { useRowHighlight } from '~/composables/useRowHighlight'
  import { buildApiParams } from '~/utils/buildApiParams'

  interface LogResponse {
    data: unknown[]
    total: number
  }

  const { ChurchMember } = useRepository()
  const notify = useNotifyStore()
  const { highlightId } = useRowHighlight()

  const filterInput = ref('')
  const filterTerm = ref('')
  const filterAction = ref<string | null>(null)
  const loading = ref(false)
  const response = ref<LogResponse>({ data: [], total: 0 })

  type SortBy = { key: string; order: string }[]

  const lastOptions = ref<Record<string, unknown> & { sortBy: SortBy }>({
    page: 1,
    itemsPerPage: 10,
    sortBy: [{ key: 'id', order: 'desc' }],
  })

  const actionOptions = [
    { title: 'Asignado', value: 'assigned' },
    { title: 'Desasignado', value: 'unassigned' },
  ]

  useDebouncedFilter(filterInput, filterTerm)

  const { data: initialData } = await useAsyncData(
    'church-member-consolidator-logs',
    () =>
      ChurchMember.consolidatorLogsIndex<LogResponse>(
        buildApiParams(lastOptions.value)
      ).catch(() => ({ data: [] as unknown[], total: 0 })),
    { default: () => ({ data: [] as unknown[], total: 0 }) }
  )

  response.value = initialData.value ?? { data: [], total: 0 }

  async function fetchData(overrides: Record<string, unknown> = {}) {
    loading.value = true
    try {
      const params = buildApiParams({ ...lastOptions.value, ...overrides })
      if (filterTerm.value && !params.filter) params.filter = filterTerm.value
      if (filterAction.value && !params.action) params.action = filterAction.value
      response.value =
        (await ChurchMember.consolidatorLogsIndex<LogResponse>(params)) ?? {
          data: [],
          total: 0,
        }
    } catch (error) {
      notify.notify({
        error:
          (error as { response?: { data?: { message?: string } } }).response?.data
            ?.message || 'Error al cargar historial',
      })
      response.value = { data: [], total: 0 }
    } finally {
      loading.value = false
    }
  }

  // VDataTableServer emits @update:options on mount; ignore that first call.
  let initialLoaded = false

  function handleSorting(opts: Record<string, unknown>) {
    if (!initialLoaded) {
      initialLoaded = true
      return
    }
    fetchData(opts)
  }

  watch(filterTerm, () => fetchData({ page: 1 }))
  watch(filterAction, () => fetchData({ page: 1 }))
</script>

<style scoped></style>
