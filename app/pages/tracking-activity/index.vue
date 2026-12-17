<template>
  <VContainer :fluid="true" class="page-tracking-activity">
    <VSheet rounded color="white" elevation="3">
      <VTabs id="ta-tabs" v-model="tab" color="primary" density="compact">
        <VTab id="ta-tab-activity" value="activity" prepend-icon="mdi-chart-box-outline">
          Actividad
        </VTab>
        <VTab
          v-if="canViewHistory"
          id="ta-tab-history"
          value="history"
          prepend-icon="mdi-history"
        >
          Historial de asignaciones
        </VTab>
      </VTabs>
    </VSheet>

    <VTabsWindow v-model="tab">
      <VTabsWindowItem value="activity">
        <VSheet rounded class="pa-1" color="white" elevation="3">
          <VRow density="compact">
            <VCol md="4" sm="6" cols="12">
              <MyDateMonthPicker
                id="ta-month-picker"
                v-model="selectedMonth"
                label="Mes"
                hide-details
              />
            </VCol>
            <VCol cols="auto" class="d-flex align-center">
              <VBtn id="ta-refresh-btn" color="primary" :loading="loading" variant="outlined" @click="fetchSummary">
                <VIcon start>mdi-reload</VIcon>
                Refrescar
              </VBtn>
            </VCol>

            <VCol cols="12">
              <ChurchMemberConsolidatorSummaryTable
                :items="summary"
                @select="viewDetail"
              />
            </VCol>
          </VRow>
        </VSheet>
      </VTabsWindowItem>

      <VTabsWindowItem v-if="canViewHistory" value="history">
        <ChurchMemberConsolidatorLogPanel />
      </VTabsWindowItem>
    </VTabsWindow>
  </VContainer>
</template>

<script setup lang="ts">
import { buildApiParams } from "~/utils/buildApiParams";

definePageMeta({
  title: "Actividad General",
  icon: "mdi-chart-box-outline",
  permission: "church-member-index",
  middleware: ["authenticated", "permission"],
  color: "orange-lighten-4",
});

interface Person {
  name?: string;
  last_name?: string;
  email?: string;
}

interface SummaryItem {
  created_by: number;
  total: number;
  distinct_members: number;
  active_members: number;
  inactive_members: number;
  creator?: Person;
}

const route = useRoute();
const { ChurchMemberTrackingLog } = useRepository();
const notify = useNotifyStore();
const auth = useAuthStore();
const canViewHistory = computed(() =>
  auth.hasPermission("church-member-consolidator-logs-index"),
);
const tab = ref<"activity" | "history">("activity");
const now = new Date();
const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
const selectedMonth = ref<string>((route.query.month as string) || currentMonth);
const loading = ref(false);
const summary = ref<SummaryItem[]>([]);

async function fetchSummary() {
  loading.value = true;
  try {
    const params: Record<string, unknown> = {};
    if (selectedMonth.value) params.year_month = selectedMonth.value;
    const result = await ChurchMemberTrackingLog.allLogsSummary<SummaryItem[]>(params);
    summary.value = result ?? [];
  } catch (error) {
    notify.notify({
      error: (error as { response?: { data?: { message?: string } } }).response?.data?.message || "Error al cargar resumen",
    });
    summary.value = [];
  } finally {
    loading.value = false;
  }
}

function viewDetail(consolidator: SummaryItem) {
  navigateTo({
    path: `/tracking-activity/${consolidator.created_by}`,
    query: selectedMonth.value ? { month: selectedMonth.value } : {},
  });
}

watch(selectedMonth, () => fetchSummary());

{
  const { data: initialData } = await useAsyncData(
    "tracking-activity-summary",
    () => ChurchMemberTrackingLog.allLogsSummary<SummaryItem[]>(buildApiParams({ year_month: selectedMonth.value })).catch(() => [] as SummaryItem[]),
    { default: () => [] as SummaryItem[] },
  );
  summary.value = initialData.value ?? [];
}
</script>

<style scoped></style>
