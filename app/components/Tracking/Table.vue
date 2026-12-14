<template>
  <div :id="id">
    <VDataTableServer
      v-model:sort-by="sortBy"
      must-sort
      :items="members"
      density="compact"
      :headers="headers"
      :items-length="total"
      :mobile-breakpoint="0"
      :loading="props.loading"
      class="elevation-1 xwidth1000"
      :hide-default-footer="props.hideFooter"
      @update:options="onUpdateOptions">
      <template #[`item.name`]="{ item }">
        <VIcon
          v-if="asRec(item).gender === 'female'"
          class="ma-0"
          color="pink"
          size="small"
          title="Femenino"
        >
          mdi-gender-female
        </VIcon>
        <VIcon
          v-else-if="asRec(item).gender === 'male'"
          class="ma-0"
          color="blue"
          size="small"
          title="Masculino"
        >
          mdi-gender-male
        </VIcon>
        {{ asRec(item).name }} {{ asRec(item).last_name }}
      </template>

      <template #[`item.cellphone`]="{ item }">
        {{ maskedCellphone(asRec(item).cellphone) }}
      </template>

      <template #[`item.years_old`]="{ item }">
        {{ asRec(item).years_old ?? "—" }}
      </template>

      <template #[`item.status`]="{ item }">
        <VChip size="small" variant="elevated" :color="statusColor(asRec(item).status as string)">
          {{ statusLabel(asRec(item).status as string) }}
        </VChip>
      </template>

      <template #[`item.last_contacted`]="{ item }">
        <div>
          <div>{{ formatHumanDate(String(asRec(item).last_contacted ?? "")) || "—" }}</div>
          <div v-if="asRec(item).last_contacted_by" class="text-caption text-medium-emphasis">
            {{ asRec(item).last_contacted_by }}
          </div>
        </div>
      </template>

      <template #[`item.creator`]="{ item }">
        {{
          asRec(item).creator ? `${(asRec(item).creator as Record<string, unknown>).name} ${(asRec(item).creator as Record<string, unknown>).last_name}` : "—"
        }}
      </template>

      <template #[`item.consolidators`]="{ item }">
        <template v-if="rowConsolidators(item).length">
          <div v-for="c in rowConsolidators(item)" :key="String(c.id)">
            {{ c.name }} {{ c.last_name }}
          </div>
        </template>
        <div
          v-for="g in groupConsolidators(item)"
          :key="'g' + g.id"
          class="font-italic"
          style="color: #e65100"
        >
          {{ g.name }} {{ g.last_name }}
        </div>
        <span v-if="!rowConsolidators(item).length && !groupConsolidators(item).length">—</span>
      </template>

      <template #[`item.org_id`]="{ item }">
        {{ orgLabel(asRec(item).org_id) }}
      </template>

      <template #[`item.actions`]="{ item }">
        <VBtn
          id="seg-table-view-btn"
          icon
          class="ma-1"
          size="small"
          color="primary"
          rounded="circle"
          variant="outlined"
          title="Ver miembro"
          @click="emit('view', item)"
        >
          <VIcon size="x-large">mdi-eye</VIcon>
        </VBtn>
      </template>

      <template #no-data>
        <div class="pa-4" :class="props.compact ? 'text-start' : 'text-center'">
          <VIcon color="grey-lighten-1">mdi-account-search</VIcon>
          <span class="text-body-1 text-grey ml-1"
            >No hay miembros para mostrar</span
          >
        </div>
      </template>
    </VDataTableServer>
  </div>
</template>

<script setup lang="ts">
import { formatHumanDate } from "~/utils/date";
import { useChurchMemberStatus } from "~/composables/useChurchMemberStatus";

interface Header {
  title: string;
  value: string;
  sortable?: boolean;
  align?: "start" | "center" | "end";
  width?: string;
}

const asRec = (i: unknown) => i as Record<string, unknown>;

const props = withDefaults(
  defineProps<{
    id?: string;
    members?: unknown[];
    orgs?: { id: number | string; name: string }[];
    loading?: boolean;
    total?: number;
    hideFooter?: boolean;
    compact?: boolean;
  }>(),
  {
    id: "cmp-tracking-table",
    members: () => [],
    orgs: () => [],
    loading: false,
    total: 0,
    hideFooter: false,
    compact: false,
  },
);

const emit = defineEmits<{
  (e: "view", val: unknown): void;
  (e: "update:options", val: Record<string, unknown>): void;
}>();

const auth = useAuthStore();
const { statusLabel, statusColor } = useChurchMemberStatus();

const singleOrg = computed(() => auth.hasSingleOrgFor("conso-sheet-index"));

const sortBy = ref<{ key: string; order: "asc" | "desc" }[]>([{ key: "last_contacted", order: "asc" }]);

function onUpdateOptions(opts: Record<string, unknown>) {
  emit("update:options", opts);
}

function orgLabel(id: unknown): string {
  const found = props.orgs.find((o) => String(o.id) === String(id));
  return found ? found.name : "—";
}

function maskedCellphone(value: unknown): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits ? `-${digits.slice(-6)}` : "—";
}

// Consolidators minus the member creator: the creator is already shown in the
// "Creado por" column, so repeating them here is noise.
function rowConsolidators(item: unknown): Record<string, unknown>[] {
  const rec = asRec(item);
  const list = Array.isArray(rec.consolidators)
    ? (rec.consolidators as Record<string, unknown>[])
    : [];
  return list.filter((c) => String(c.id) !== String(rec.created_by));
}

// Group-derived consolidators: mates of the creator's consolidator groups,
// excluding the creator (shown in "Creado por") and manually assigned ones.
function groupConsolidators(item: unknown): Record<string, unknown>[] {
  const rec = asRec(item);
  const creator = rec.creator as
    | { consolidator_groups?: { users?: Record<string, unknown>[] }[] }
    | undefined;
  const manual = new Set(rowConsolidators(item).map((c) => String(c.id)));
  const out: Record<string, unknown>[] = [];
  for (const g of creator?.consolidator_groups ?? []) {
    for (const u of g.users ?? []) {
      if (String(u.id) === String(rec.created_by)) continue;
      if (manual.has(String(u.id))) continue;
      if (!out.some((x) => String(x.id) === String(u.id))) out.push(u);
    }
  }
  return out;
}

const headers = computed<Header[]>(() => {
  if (props.compact) {
    return [
      { title: "", value: "actions", sortable: false, align: "center", width: "60px" },
      { title: "Nombre", value: "name" },
      { title: "Teléfono", value: "cellphone", sortable: false },
      { title: "Último contacto", value: "last_contacted", sortable: true },
    ];
  }
  const cols: Header[] = [
    {
      title: "",
      value: "actions",
      sortable: false,
      align: "center",
      width: "60px",
    },
    { title: "Nombre", value: "name" },
    { title: "Teléfono", value: "cellphone", sortable: false },
    { title: "Edad", value: "years_old", sortable: false },
    { title: "Estado", value: "status", sortable: false, align: "center" },
    { title: "Último contacto", value: "last_contacted", sortable: true },
    { title: "Creado por", value: "creator", sortable: false },
    { title: "Consolidadores", value: "consolidators", sortable: false },
  ];
  if (!singleOrg.value) {
    cols.push({ title: "Organización", value: "org_id", sortable: false });
  }
  return cols;
});
</script>

<style scoped></style>
