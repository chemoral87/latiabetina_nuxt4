<template>
  <VContainer :fluid="true" class="page-tracking-activity-detail">
    <VSheet rounded class="pa-1" color="white" elevation="3">
      <VRow density="compact">
        <VCol cols="12" class="d-flex align-center flex-wrap ga-2">
          <VIcon color="primary">mdi-account-search</VIcon>
          <span id="tad-consolidator-name" class="text-h6">{{ consolidatorName }}</span>
          <span v-if="consolidatorEmail" id="tad-consolidator-email" class="text-grey">
            ({{ consolidatorEmail }})
          </span>
        </VCol>

        <VCol md="4" sm="6" cols="12">
          <MyDateMonthPicker id="tad-month-picker" v-model="selectedMonth" label="Mes" hide-details />
        </VCol>
        <VCol cols="auto" class="d-flex align-center">
          <VBtn id="tad-refresh-btn" color="primary" :loading="loading" variant="outlined" @click="fetchLogs">
            <VIcon start>mdi-reload</VIcon>
            Refrescar
          </VBtn>
        </VCol>

        <VCol cols="12">
          <ChurchMemberAllTrackingLogTable
            :loading="loading"
            :response="response"
            @sorting="handleSorting"
          />
        </VCol>
      </VRow>
    </VSheet>
  </VContainer>
</template>

<script setup lang="ts">
import { buildApiParams } from "~/utils/buildApiParams";

definePageMeta({
  title: "Actividad del consolidador",
  icon: "mdi-account-search",
  permission: "church-member-index",
  middleware: ["authenticated", "permission"],
  color: "orange-lighten-4",
  back: "/tracking-activity",
});

interface Person {
  name?: string;
  last_name?: string;
  email?: string;
}

interface SummaryItem {
  created_by: number;
  creator?: Person;
}

const route = useRoute();
const { ChurchMemberTrackingLog } = useRepository();
const notify = useNotifyStore();

const consolidatorId = Number(route.params.id);
const now = new Date();
const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
const selectedMonth = ref<string>((route.query.month as string) || currentMonth);
const loading = ref(false);
const response = ref<{ data: unknown[]; total: number }>({ data: [], total: 0 });
// Resolved from the summary endpoint (no dedicated consolidator show endpoint without user-index).
const consolidator = ref<Person | null>(null);
const lastOptions = ref<{
  page: number;
  itemsPerPage: number;
  sortBy: { key: string; order: string }[];
}>({ page: 1, itemsPerPage: 10, sortBy: [{ key: "contact_datetime", order: "desc" }] });

const consolidatorName = computed(
  () =>
    [consolidator.value?.name, consolidator.value?.last_name].filter(Boolean).join(" ") ||
    `Consolidador #${consolidatorId}`,
);
const consolidatorEmail = computed(() => consolidator.value?.email ?? "");

function logParams(options: Record<string, unknown> = lastOptions.value) {
  const params = buildApiParams(options);
  params.consolidator_id = consolidatorId;
  if (selectedMonth.value) params.year_month = selectedMonth.value;
  return params;
}

async function fetchLogs(overrides: Record<string, unknown> = {}) {
  loading.value = true;
  try {
    const requestOptions = { ...lastOptions.value, ...overrides };
    const params = logParams(requestOptions);
    const result = await ChurchMemberTrackingLog.allLogs<{ data?: unknown[]; total?: number }>(params);
    response.value = { data: result?.data ?? [], total: result?.total ?? 0 };
    lastOptions.value = requestOptions;
  } catch (error) {
    notify.notify({
      error: (error as { response?: { data?: { message?: string } } }).response?.data?.message || "Error al cargar la actividad",
    });
    response.value = { data: [], total: 0 };
  } finally {
    loading.value = false;
  }
}

// VDataTableServer emits @update:options on mount; skip that first emit.
let initialLoaded = false;
function handleSorting(options: Record<string, unknown>) {
  if (!initialLoaded) {
    initialLoaded = true;
    return;
  }
  fetchLogs(options);
}

watch(selectedMonth, () => fetchLogs({ page: 1 }));

// Keep the app-bar back button on the month the user is looking at.
watchEffect(() => {
  route.meta.back = selectedMonth.value
    ? `/tracking-activity?month=${selectedMonth.value}`
    : "/tracking-activity";
});

{
  const { data } = await useAsyncData(
    `tracking-activity-detail-${consolidatorId}`,
    async () => {
      const [summary, logs] = await Promise.all([
        ChurchMemberTrackingLog.allLogsSummary<SummaryItem[]>({}).catch(() => [] as SummaryItem[]),
        ChurchMemberTrackingLog.allLogs<{ data?: unknown[]; total?: number }>(logParams()).catch(
          () => ({ data: [] as unknown[], total: 0 }),
        ),
      ]);
      return { summary, logs };
    },
    { default: () => ({ summary: [] as SummaryItem[], logs: { data: [] as unknown[], total: 0 } }) },
  );

  consolidator.value =
    (data.value?.summary ?? []).find((item) => item.created_by === consolidatorId)?.creator ?? null;
  response.value = { data: data.value?.logs?.data ?? [], total: data.value?.logs?.total ?? 0 };
}
</script>

<style scoped></style>
