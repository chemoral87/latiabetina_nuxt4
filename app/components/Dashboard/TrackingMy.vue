<template>
  <div>
    <div class="text-subtitle-1 font-weight-bold mb-2">
      <VIcon class="mr-1" size="small">mdi-account-search</VIcon>
      Seguimiento
    </div>
    <VSheet rounded="lg" elevation="3" class="pa-1 xmaxheight280">
      <TrackingTable compact :total="total" :loading="loading" :members="members" :hide-footer="true" @view="viewMember" />
    </VSheet>
  </div>
</template>

<script setup lang="ts">
const { ChurchMember } = useRepository()
const trackingFilter = useTrackingFilterStore()
const members = ref<Record<string, unknown>[]>([])
const total = ref(0)
const loading = ref(true)

onMounted(async () => {
  const params: Record<string, unknown> = {
    status: 'ACTIVO',
    has_phone: true,
    pending_contact: true,
    itemsPerPage: 3,
    sortBy: ['last_contacted'],
    sortDesc: ['false'],
  }
  if (trackingFilter.gender) params.gender = trackingFilter.gender

  const res = await ChurchMember.trackingMy<{ data: Record<string, unknown>[]; total: number }>(params).catch(() => ({
    data: [],
    total: 0,
  }))
  members.value = res?.data ?? []
  total.value = res?.total ?? members.value.length
  loading.value = false
})

function viewMember(item: unknown) {
  const id = (item as Record<string, unknown>)?.id
  if (id != null) navigateTo(`/church-member-my/${id}?from=tracking-my`)
}
</script>
