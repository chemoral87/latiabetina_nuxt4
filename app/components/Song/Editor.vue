<template>
  <VCard id="cmp-song-editor">
    <VCardTitle class="d-flex align-center">
      <VIcon class="mr-2" color="primary">{{ isEditMode ? "mdi-pencil" : "mdi-music-note-plus" }}</VIcon>
      <span class="text-h5">{{ formTitle }}</span>
    </VCardTitle>

    <VCardText class="py-1">
      <VForm ref="formRef" @submit.prevent="save">
        <VRow density="compact">
          <VCol md="4" cols="12">
            <VTextField
              id="song-editor-title"
              v-model="item.title"
              required
              autofocus
              label="Título"
              density="compact"
              variant="outlined"
              :disabled="disabled"
              :error-messages="errors?.title"
              :rules="[vrules.requiredField('Título')]"
              @keyup.enter="save"
            />
          </VCol>
          <VCol md="4" cols="12">
            <VTextField
              id="song-editor-artist"
              v-model="item.artist"
              density="compact"
              variant="outlined"
              :disabled="disabled"
              label="Autor / Artista"
              :error-messages="errors?.artist"
            />
          </VCol>
          <VCol md="2" cols="6">
            <VTextField
              id="song-editor-key"
              v-model="item.key"
              density="compact"
              label="Tonalidad"
              variant="outlined"
              :disabled="disabled"
              placeholder="C, D, Em..."
            />
          </VCol>
          <VCol md="2" cols="6">
            <VTextField
              id="song-editor-tempo"
              v-model="item.tempo"
              label="Tempo"
              density="compact"
              variant="outlined"
              :disabled="disabled"
              placeholder="90 bpm"
            />
          </VCol>
        </VRow>
      </VForm>

      <div class="d-flex align-center flex-wrap my-3">
        <VBtn id="song-editor-paste-btn" size="small" color="primary" class="mr-2 mb-1" variant="outlined" @click="pasteDialog = true">
          <VIcon start>mdi-content-paste</VIcon>
          Pegar letra
        </VBtn>
        <VBtn id="song-editor-add-section-btn" size="small" color="primary" class="mr-2 mb-1" variant="outlined" @click="addSection">
          <VIcon start>mdi-plus</VIcon>
          Agregar sección
        </VBtn>
        <VBtn id="song-editor-add-tab-btn" size="small" color="primary" class="mr-2 mb-1" variant="outlined" @click="addTab">
          <VIcon start>mdi-plus</VIcon>
          Agregar tab
        </VBtn>
        <VBtn id="song-import-json-btn" size="small" color="primary" class="mr-2 mb-1" variant="outlined" @click="triggerImportJson">
          <VIcon start>mdi-file-upload-outline</VIcon>
          Cargar JSON
        </VBtn>
        <VBtn id="song-import-midi-btn" size="small" color="primary" class="mr-2 mb-1" variant="outlined" @click="triggerImportMidi">
          <VIcon start>mdi-file-music-outline</VIcon>
          Cargar MIDI
        </VBtn>
        <VBtn id="song-export-json-btn" class="mb-1" size="small" color="primary" variant="outlined" @click="exportJson">
          <VIcon start>mdi-file-download-outline</VIcon>
          Exportar JSON
        </VBtn>
        <input id="song-json-file-input" ref="jsonFileInput" type="file" style="display: none" accept=".json,application/json" @change="onJsonFileChange" />
        <input id="song-midi-file-input" ref="midiFileInput" type="file" style="display: none" accept=".mid,.midi,audio/midi" @change="onMidiFileChange" />
      </div>

      <div v-if="content.sections.length === 0 && content.tabs.length === 0" class="text-center text-grey py-6">
        <VIcon size="48" class="mb-2">mdi-music-note-plus</VIcon>
        <div>Pega la letra o agrega una sección para empezar.</div>
      </div>

      <div v-for="(section, si) in content.sections" :key="section.id" class="section-editor mb-3" :class="{ 'section-odd': si % 2 === 0 }">
        <div style="gap: 8px" class="d-flex align-center mb-2">
          <VTextField :id="`song-section-name-${section.id}`" v-model="section.name" hide-details label="Sección" density="compact" variant="outlined" class="flex-grow-1" :disabled="disabled" />
          <VTextField :id="`song-section-times-${section.id}`" v-model.number="section.times" :min="1" :max="10" hide-details label="Veces" type="number" density="compact" variant="outlined" :disabled="disabled" style="max-width: 90px" title="Veces que se repite la sección" @update:model-value="(v: unknown) => { const n = Number(v); section.times = !Number.isFinite(n) || n < 1 ? 1 : Math.floor(n); }" />
          <VMenu
            :id="`song-section-menu-${section.id}`"
            :model-value="openDropdown === `section-${section.id}`"
            @update:model-value="(v: boolean) => openDropdown = v ? `section-${section.id}` : null"
          >
            <template #activator="{ props }">
              <VBtn v-bind="props" size="small" variant="text" :disabled="disabled" title="Herramientas de sección">
                <VIcon>mdi-dots-vertical</VIcon>
              </VBtn>
            </template>
            <VList density="compact">
              <VListItem @click="addLine(section); openDropdown = null">
                <template #prepend><VIcon size="small">mdi-plus</VIcon></template>
                <VListItemTitle>Agregar línea</VListItemTitle>
              </VListItem>
              <VListItem @click="duplicateSection(si); openDropdown = null">
                <template #prepend><VIcon size="small">mdi-content-duplicate</VIcon></template>
                <VListItemTitle>Duplicar sección</VListItemTitle>
              </VListItem>
              <VDivider />
              <VListItem @click="confirmDeleteSectionId = section.id; openDropdown = null">
                <template #prepend><VIcon size="small" color="error">mdi-delete</VIcon></template>
                <VListItemTitle class="text-error">Eliminar sección</VListItemTitle>
              </VListItem>
            </VList>
          </VMenu>
          <VSelect
            :id="`song-section-order-${section.id}`"
            hide-details
            density="compact"
            :model-value="si"
            variant="outlined"
            :disabled="disabled"
            placeholder="Mover a..."
            style="max-width: 200px"
            :items="content.sections.map((s, i) => ({ title: i === 0 ? 'Inicio' : `Después de ${s.name}`, value: i }))"
            @update:model-value="(v: number) => moveSection(si, v)"
          />
        </div>

        <div v-for="(line, li) in section.lines" :key="line.id" class="line-editor mb-2">
          <div style="gap: 8px" class="d-flex align-center mb-1">
            <span style="min-width: 48px" class="text-caption text-grey">Línea {{ li + 1 }}</span>
            <VTextField :id="`song-line-times-${line.id}`" v-model.number="line.times" :min="1" :max="10" hide-details label="Veces" type="number" density="compact" variant="outlined" :disabled="disabled" style="max-width: 90px" title="Veces que se repite la línea" @update:model-value="(v: unknown) => { const n = Number(v); line.times = !Number.isFinite(n) || n < 1 ? 1 : Math.floor(n); }" />
            <span v-if="line.times > 1" class="text-caption text-primary">×{{ line.times }}</span>
          </div>

          <SongEditorLineTable
            :line="line"
            :notes-text="notesText"
            :chords-text="chordsText"
            :active-syllable-id="activeSyllableId"
            :is-notes-visible="isNotesRowVisible(line)"
            @text-input="onTextInput"
            @keydown="onSyllableKeydown"
            @notes-change="onNotesChange"
            @chords-change="onChordsChange"
            @set-active="setActiveSyllable"
          />

          <div v-if="line.syllables.length === 0" class="mt-1">
            <VBtn :id="`song-line-add-syllable-btn-${line.id}`" size="x-small" variant="text" color="primary" @click="addSyllable(line)">
              <VIcon start size="small">mdi-plus</VIcon>
              Agregar sílaba
            </VBtn>
          </div>
          <div style="gap: 4px" class="d-flex align-center flex-wrap mt-1">
            <VBtn size="x-small" variant="text" color="primary" title="Agregar sílaba a la izquierda" :disabled="disabled || !getActiveSyllableInLine(line)" @click="addSyllableBefore(line, getActiveSyllableInLine(line)!)">
              <VIcon start size="small">mdi-plus</VIcon>
              Sílaba izquierda
            </VBtn>
            <VBtn size="x-small" variant="text" color="primary" title="Agregar sílaba a la derecha" :disabled="disabled || !getActiveSyllableInLine(line)" @click="addSyllableAfter(line, getActiveSyllableInLine(line)!)">
              <VIcon start size="small">mdi-plus</VIcon>
              Sílaba derecha
            </VBtn>
            <VMenu
              :id="`song-line-menu-${line.id}`"
              :model-value="openDropdown === `line-${line.id}`"
              @update:model-value="(v: boolean) => openDropdown = v ? `line-${line.id}` : null"
            >
              <template #activator="{ props }">
                <VBtn v-bind="props" size="x-small" variant="text" color="primary" :disabled="disabled" title="Herramientas de línea">
                  <VIcon start size="small">mdi-dots-vertical</VIcon>
                  Herramientas
                </VBtn>
              </template>
              <VList density="compact">
                <VListItem :disabled="!getActiveSyllableInLine(line)" @click="removeSyllable(line, getActiveSyllableInLine(line)!); clearActiveSyllable(); openDropdown = null">
                  <template #prepend><VIcon size="small" color="error">mdi-minus</VIcon></template>
                  <VListItemTitle class="text-error">Quitar sílaba</VListItemTitle>
                </VListItem>
                <VDivider />
                <VListItem @click="splitLineSyllables(line); openDropdown = null">
                  <template #prepend><VIcon size="small">mdi-set-center</VIcon></template>
                  <VListItemTitle>Dividir sílabas</VListItemTitle>
                </VListItem>
                <VListItem :disabled="disabled || line.syllables.length < 2" @click="breakLine(section, li); openDropdown = null">
                  <template #prepend><VIcon size="small">mdi-format-page-break</VIcon></template>
                  <VListItemTitle>Romper línea</VListItemTitle>
                </VListItem>
                <VListItem :disabled="disabled || li === section.lines.length - 1" @click="splitSectionAtLine(si, li); openDropdown = null">
                  <template #prepend><VIcon size="small">mdi-plus-box-multiple-outline</VIcon></template>
                  <VListItemTitle>Nueva Sección</VListItemTitle>
                </VListItem>
                <VDivider />
                <VListItem :disabled="disabled || li === 0" @click="pasteLineUp(section, li); openDropdown = null">
                  <template #prepend><VIcon size="small">mdi-content-paste</VIcon></template>
                  <VListItemTitle>Pegar línea arriba</VListItemTitle>
                </VListItem>
                <VListItem :disabled="disabled || li === section.lines.length - 1" @click="pasteLineDown(section, li); openDropdown = null">
                  <template #prepend><VIcon size="small">mdi-content-paste</VIcon></template>
                  <VListItemTitle>Pegar línea abajo</VListItemTitle>
                </VListItem>
                <VDivider />
                <VListItem @click="toggleNotes(line); openDropdown = null">
                  <template #prepend><VIcon size="small" :color="isNotesRowVisible(line) ? 'primary' : undefined">mdi-music-note</VIcon></template>
                  <VListItemTitle>{{ isNotesRowVisible(line) ? "Ocultar notas" : "Notas" }}</VListItemTitle>
                </VListItem>
                <VListItem @click="duplicateLine(section, li); openDropdown = null">
                  <template #prepend><VIcon size="small">mdi-content-duplicate</VIcon></template>
                  <VListItemTitle>Duplicar línea</VListItemTitle>
                </VListItem>
                <VListItem :disabled="li === 0 || disabled" @click="moveLine(section, li, -1); openDropdown = null">
                  <template #prepend><VIcon size="small">mdi-arrow-up</VIcon></template>
                  <VListItemTitle>Mover arriba</VListItemTitle>
                </VListItem>
                <VListItem :disabled="li === section.lines.length - 1 || disabled" @click="moveLine(section, li, 1); openDropdown = null">
                  <template #prepend><VIcon size="small">mdi-arrow-down</VIcon></template>
                  <VListItemTitle>Mover abajo</VListItemTitle>
                </VListItem>
                <VDivider />
                <VListItem @click="removeLine(section, li); openDropdown = null">
                  <template #prepend><VIcon size="small" color="error">mdi-delete</VIcon></template>
                  <VListItemTitle class="text-error">Eliminar línea</VListItemTitle>
                </VListItem>
              </VList>
            </VMenu>
          </div>
        </div>
      </div>

      <VCard v-for="tab in content.tabs" :key="tab.id" variant="tonal" class="section-editor mb-3">
        <VCardText>
          <div class="d-flex align-center mb-2">
            <VTextField :id="`song-tab-title-${tab.id}`" v-model="tab.title" label="Tab" class="mr-2" hide-details density="compact" variant="outlined" :disabled="disabled" />
            <VBtn :id="`song-tab-remove-btn-${tab.id}`" size="small" color="error" variant="text" title="Eliminar tab" @click="removeTab(tab)">
              <VIcon>mdi-delete</VIcon>
            </VBtn>
          </div>
          <VTextarea :id="`song-tab-content-${tab.id}`" v-model="tab.tablature" rows="4" auto-grow class="tab-input" density="compact" label="Tablatura" variant="outlined" :disabled="disabled" placeholder="e|--------------------------------" />
        </VCardText>
      </VCard>
    </VCardText>

    <div class="d-flex justify-end px-4 pb-4">
      <VBtn id="song-editor-cancel-btn" class="mr-4" variant="text" color="primary" :disabled="disabled" @click="close">Cancelar</VBtn>
      <VBtn id="song-editor-save-continue-btn" class="mr-2" color="primary" variant="outlined" :loading="saving || loading" :disabled="saving || loading" @click="saveAndContinue">
        <VIcon start>mdi-content-save-plus</VIcon>
        Guardar y continuar
      </VBtn>
      <VBtn id="song-editor-save-btn" color="primary" variant="elevated" :loading="saving || loading" :disabled="saving || loading" @click="save">
        <VIcon start>mdi-content-save</VIcon>
        Guardar
      </VBtn>
    </div>

    <SongPasteDialog v-if="pasteDialog" @apply="applyPasted" @close="pasteDialog = false" />
    <SongMidiImportDialog
      v-if="midiDialog && midiTracks.length"
      :tracks="midiTracks"
      :has-lyrics="songHasLyrics(content)"
      :can-overwrite-key="!!item.key?.trim()"
      :can-overwrite-tempo="!!item.tempo?.trim()"
      :syllable-count="flattenSyllables(content).length"
      @apply="applyMidiImport"
      @close="closeMidiDialog"
    />
    <SongEditorHistoryFab :can-redo="canRedo" :can-undo="canUndo" @redo="redo" @undo="undo" />

    <VDialog max-width="400" :model-value="!!confirmDeleteSectionId" @update:model-value="(v: boolean) => { if (!v) confirmDeleteSectionId = null }">
      <VCard>
        <VCardTitle class="text-h6">Eliminar sección</VCardTitle>
        <VCardText>¿Estás seguro de que quieres eliminar esta sección? Esta acción no se puede deshacer.</VCardText>
        <VCardActions>
          <VSpacer />
          <VBtn variant="text" @click="confirmDeleteSectionId = null">Cancelar</VBtn>
          <VBtn color="error" variant="flat" @click="removeSection(confirmDeleteSectionId!); confirmDeleteSectionId = null">Eliminar</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>
  </VCard>
</template>

<script setup lang="ts">
import { useValidationErrors } from "~/composables/useValidationErrors"
import { useVrules } from "~/composables/useVrules"
import { useSongEditorHistory } from "~/composables/useSongEditorHistory"
import { useSongEditorNavigation } from "~/composables/useSongEditorNavigation"
import { useSongEditorNotes } from "~/composables/useSongEditorNotes"
import {
  defaultSong,
  newLine,
  newSection,
  newSyllable,
  newTab,
  type Song,
  type SongContent,
  type SongLine,
  type SongSection,
  type SongSyllable,
  type SongTab,
} from "~/types/song"
import {
  exportSongToJson,
  importSongFromJson,
  normalizeContent,
} from "~/utils/songSerializer"
import { parsePastedLyrics } from "~/utils/songParser"
import { splitLine, uid } from "~/utils/syllables"
import {
  flattenSyllables,
  importSongFromMidi,
  listMidiTracks,
  parseMidiSongFile,
  songHasLyrics,
  validateMidiFileMeta,
  type MidiImportMode,
  type MidiTrackChoice,
} from "~/utils/midiSongImport"
import type { MidiFile } from "~/utils/midiParser"

const props = defineProps<{
  song?: Record<string, unknown>
  loading?: boolean
  permission?: string
}>()

const emit = defineEmits<{
  (e: "close"): void
  (e: "save", val: Record<string, unknown>): void
  (e: "save-and-continue", val: Record<string, unknown>): void
}>()

const { vrules } = useVrules()
const { errors, clearErrors } = useValidationErrors()
const notifyJson = useNotifyStore()

const formRef = ref()
const saving = ref(false)
const pasteDialog = ref(false)
const jsonFileInput = ref<HTMLInputElement | null>(null)
const midiFileInput = ref<HTMLInputElement | null>(null)
const midiDialog = ref(false)
const midiParsed = ref<MidiFile | null>(null)
const midiTracks = ref<MidiTrackChoice[]>([])
const midiFileName = ref("")

// Core song state
const item = ref<Song>(defaultSong())
const content = computed<SongContent>({
  get: () => normalizeContent(item.value.content),
  set: (v) => {
    item.value.content = v
  },
})

// Composables
const {
  activeSyllableId,
  setActiveSyllable,
  clearActiveSyllable,
  getActiveSyllableInLine,
  onSyllableKeydown,
  onGlobalKeydown,
  onDocClick,
} = useSongEditorNavigation(content)

const { isNotesRowVisible, toggleNotes } = useSongEditorNotes()

const openDropdown = ref<string | null>(null)
const confirmDeleteSectionId = ref<string | null>(null)

const {
  canUndo,
  canRedo,
  isHistoryRestoring,
  lastSnapshotJson,
  undo,
  redo,
  onHistoryKeydown,
} = useSongEditorHistory(item)

const isEditMode = computed(() => !!item.value.id)
const formTitle = computed(() => (isEditMode.value ? "Editar canción" : "Nueva canción"))
const disabled = computed(() => props.loading || saving.value)

watch(
  () => props.loading,
  (val) => {
    if (!val) saving.value = false
  },
  { immediate: true },
)

watch(
  () => props.song,
  (val) => {
    if (val && Object.keys(val).length > 0) {
      isHistoryRestoring.value = true
      item.value = {
        ...defaultSong(),
        ...val,
        content: normalizeContent(val.content),
      } as Song
      lastSnapshotJson.value = JSON.stringify(item.value)
      nextTick(() => {
        isHistoryRestoring.value = false
      })
    }
  },
  { immediate: true, deep: true },
)

onMounted(() => {
  if (props.song && Object.keys(props.song).length > 0) {
    isHistoryRestoring.value = true
    item.value = {
      ...defaultSong(),
      ...props.song,
      content: normalizeContent(props.song.content),
    } as Song
  }
  if (!isEditMode.value) item.value.org_id = null
  clearErrors()
  lastSnapshotJson.value = JSON.stringify(item.value)
  nextTick(() => {
    isHistoryRestoring.value = false
  })
  document.addEventListener("click", onDocClick)
  document.addEventListener("keydown", onGlobalKeydown)
  document.addEventListener("keydown", onHistoryKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener("click", onDocClick)
  document.removeEventListener("keydown", onGlobalKeydown)
  document.removeEventListener("keydown", onHistoryKeydown)
})

// Section / Line helpers
function addSection() {
  content.value.sections.push(newSection(`Sección ${content.value.sections.length + 1}`))
}
function removeSection(sectionId: string) {
  const idx = content.value.sections.findIndex((s) => s.id === sectionId)
  if (idx !== -1) content.value.sections.splice(idx, 1)
}
function moveSection(fromIndex: number, toIndex: number) {
  if (fromIndex === toIndex || toIndex < 0 || toIndex >= content.value.sections.length) return
  const [moved] = content.value.sections.splice(fromIndex, 1)
  if (moved) content.value.sections.splice(toIndex, 0, moved)
}
function duplicateSection(index: number) {
  const section = content.value.sections[index]
  if (!section) return
  const cloned: SongSection = {
    id: uid("sec"),
    name: section.name,
    times: section.times,
    lines: section.lines.map((line) => ({
      id: uid("ln"),
      times: (line as SongLine).times ?? 1,
      syllables: line.syllables.map((s) => ({ id: uid("sy"), text: s.text, chords: [...(s.chords || [])], notes: [...(s.notes || [])] })),
    })),
  }
  content.value.sections.splice(index + 1, 0, cloned)
}
function addLine(section: SongSection) {
  section.lines.push(newLine())
}
function removeLine(section: SongSection, index: number) {
  section.lines.splice(index, 1)
}
function duplicateLine(section: SongSection, index: number) {
  const line = section.lines[index]
  if (!line) return
  const cloned: SongLine = {
    id: uid("ln"),
    times: (line as SongLine).times ?? 1,
    syllables: line.syllables.map((s) => ({ id: uid("sy"), text: s.text, chords: [...(s.chords || [])], notes: [...(s.notes || [])] })),
  }
  section.lines.splice(index + 1, 0, cloned)
}
function moveLine(section: SongSection, index: number, direction: number) {
  const newIndex = index + direction
  if (newIndex < 0 || newIndex >= section.lines.length) return
  const [moved] = section.lines.splice(index, 1)
  if (moved) section.lines.splice(newIndex, 0, moved)
}
function breakLine(section: SongSection, index: number) {
  const line = section.lines[index] as SongLine | undefined
  if (!line || line.syllables.length < 2) return
  const activeId = activeSyllableId.value
  let breakAt = Math.ceil(line.syllables.length / 2)
  if (activeId) {
    const idx = line.syllables.findIndex((s) => s.id === activeId)
    if (idx > 0 && idx < line.syllables.length) breakAt = idx
  }
  if (breakAt <= 0 || breakAt >= line.syllables.length) return
  const removed = line.syllables.splice(breakAt)
  const newLineItem = newLine(removed.map((s) => newSyllable(s.text)))
  for (let i = 0; i < removed.length; i++) {
    newLineItem.syllables[i]!.chords = [...(removed[i]!.chords || [])]
    newLineItem.syllables[i]!.notes = [...(removed[i]!.notes || [])]
  }
  section.lines.splice(index + 1, 0, newLineItem)
  clearActiveSyllable()
}
function splitSectionAtLine(sectionIndex: number, lineIndex: number) {
  const section = content.value.sections[sectionIndex]
  if (!section) return
  const moved = section.lines.splice(lineIndex + 1)
  content.value.sections.splice(sectionIndex + 1, 0, newSection(`Sección ${content.value.sections.length + 1}`, moved))
  clearActiveSyllable()
}
function parseLineFromText(text: string): SongLine {
  const trimmed = text.trim()
  if (!trimmed) return newLine()
  const syllables = trimmed.split(/\s+/).map((w) => newSyllable(w))
  return newLine(syllables)
}
function pasteLineUp(section: SongSection, index: number) {
  if (index === 0) return
  const currentLine = section.lines[index] as SongLine
  const prevLine = section.lines[index - 1] as SongLine
  prevLine.syllables.push(...currentLine.syllables)
  section.lines.splice(index, 1)
}
function pasteLineDown(section: SongSection, index: number) {
  if (index >= section.lines.length - 1) return
  const currentLine = section.lines[index] as SongLine
  const nextLine = section.lines[index + 1] as SongLine
  nextLine.syllables.push(...currentLine.syllables)
  section.lines.splice(index, 1)
}

// Syllable helpers
function addSyllable(line: SongLine) {
  line.syllables.push(newSyllable())
}
function addSyllableAfter(line: SongLine, syllable: SongSyllable) {
  const idx = line.syllables.findIndex((s) => s.id === syllable.id)
  const created = newSyllable()
  line.syllables.splice(idx === -1 ? line.syllables.length : idx + 1, 0, created)
  activeSyllableId.value = created.id
  nextTick(() => {
    activeSyllableId.value = created.id
    const el = document.querySelector("td.cell-lyric.is-active input.text-input") as HTMLInputElement | null
    el?.focus()
  })
}
function addSyllableBefore(line: SongLine, syllable: SongSyllable) {
  const idx = line.syllables.findIndex((s) => s.id === syllable.id)
  const created = newSyllable()
  line.syllables.splice(idx === -1 ? 0 : idx, 0, created)
  activeSyllableId.value = created.id
  nextTick(() => {
    activeSyllableId.value = created.id
    const el = document.querySelector("td.cell-lyric.is-active input.text-input") as HTMLInputElement | null
    el?.focus()
  })
}
function removeSyllable(line: SongLine, syllable: SongSyllable) {
  const idx = line.syllables.findIndex((s) => s.id === syllable.id)
  if (idx !== -1) line.syllables.splice(idx, 1)
}
function parseChordNoteList(value: string): string[] {
  return value.split(/[, ]+/).map((s) => s.trim()).filter(Boolean)
}
function chordsText(syllable: SongSyllable): string {
  return (syllable.chords || []).join(" ")
}
function notesText(syllable: SongSyllable): string {
  return (syllable.notes || []).join(" ")
}
function onChordsChange(syllable: SongSyllable, event: Event) {
  syllable.chords = parseChordNoteList((event.target as HTMLInputElement).value)
}
function onNotesChange(syllable: SongSyllable, event: Event) {
  syllable.notes = parseChordNoteList((event.target as HTMLInputElement).value)
}
function onTextInput(syllable: SongSyllable, value: string) {
  syllable.text = value
}
function splitLineSyllables(line: SongLine) {
  const text = line.syllables.map((s) => s.text).join("")
  line.syllables = splitLine(text).map((t) => newSyllable(t))
}
function mergeLine(line: SongLine) {
  const text = line.syllables.map((s) => s.text).join("")
  const first = line.syllables[0]
  if (!first) return
  line.syllables = [newSyllable(text)]
  line.syllables[0]!.chords = [...first.chords]
  line.syllables[0]!.notes = [...first.notes]
}
function addTab() {
  content.value.tabs.push(newTab())
}
function removeTab(tab: SongTab) {
  const idx = content.value.tabs.findIndex((t) => t.id === tab.id)
  if (idx !== -1) content.value.tabs.splice(idx, 1)
}
function applyPasted(text: string, mode: "replace" | "append") {
  const parsed = parsePastedLyrics(text)
  if (mode === "replace") content.value = parsed
  else {
    for (const s of parsed.sections) content.value.sections.push(s)
    for (const t of parsed.tabs) content.value.tabs.push(t)
  }
  pasteDialog.value = false
}
function triggerImportJson() {
  jsonFileInput.value?.click()
}
function triggerImportMidi() {
  midiFileInput.value?.click()
}
function closeMidiDialog() {
  midiDialog.value = false
  midiParsed.value = null
  midiTracks.value = []
  midiFileName.value = ""
}
function onMidiFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    validateMidiFileMeta(file.name, file.type, file.size)
  } catch (err) {
    notifyJson.notify({ error: (err as Error).message })
    if (input) input.value = ""
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    try {
      const parsed = parseMidiSongFile(reader.result as ArrayBuffer)
      const tracks = listMidiTracks(parsed)
      if (!tracks.length) {
        notifyJson.notify({ error: "El archivo no tiene notas" })
        return
      }
      midiParsed.value = parsed
      midiTracks.value = tracks
      midiFileName.value = file.name
      midiDialog.value = true
    } catch (err) {
      notifyJson.notify({ error: (err as Error).message })
    } finally {
      if (input) input.value = ""
    }
  }
  reader.onerror = () => {
    notifyJson.notify({ error: "No se pudo leer el archivo." })
    if (input) input.value = ""
  }
  reader.readAsArrayBuffer(file)
}
function applyMidiImport(payload: {
  track: MidiTrackChoice
  mode: MidiImportMode
  overwriteTempo: boolean
  overwriteKey: boolean
  appendLeftover: boolean
}) {
  if (!midiParsed.value) return
  try {
    const keptId = item.value.id
    const keptOrg = item.value.org_id
    const result = importSongFromMidi(midiParsed.value, item.value, payload)
    item.value = {
      ...item.value,
      ...result.song,
      content: normalizeContent(result.song.content),
      id: keptId,
      org_id: keptOrg,
    } as Song
    notifyJson.notify({ success: `MIDI cargado: ${item.value.title || midiFileName.value}` })
    if (result.warning) notifyJson.notify({ warning: result.warning })
    closeMidiDialog()
  } catch (err) {
    notifyJson.notify({ error: (err as Error).message })
  }
}
function onJsonFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    try {
      const text = reader.result as string
      const parsed = JSON.parse(text)
      const imported = importSongFromJson(parsed)
      item.value = { ...defaultSong(), ...imported, content: normalizeContent(imported.content), org_id: null, id: item.value.id } as Song
      if (imported.title) item.value.title = imported.title as string
      if (imported.artist) item.value.artist = imported.artist as string
      if (imported.key) item.value.key = imported.key as string
      if (imported.tempo) item.value.tempo = imported.tempo as string
      notifyJson.notify({ success: `JSON cargado: ${imported.title || file.name}` })
    } catch (err) {
      notifyJson.notify({ error: `Error al cargar JSON: ${(err as Error).message}` })
    } finally {
      if (input) input.value = ""
    }
  }
  reader.onerror = () => {
    notifyJson.notify({ error: "No se pudo leer el archivo." })
    if (input) input.value = ""
  }
  reader.readAsText(file)
}
function exportJson() {
  const payload = exportSongToJson(item.value)
  const jsonStr = JSON.stringify(payload, null, 2)
  const blob = new Blob([jsonStr], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  const slug = (item.value.title || "cancion").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "")
  a.href = url
  a.download = `${slug || "cancion"}.json`
  document.body.appendChild(a)
  a.click()
  setTimeout(() => {
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, 0)
  notifyJson.notify({ success: "JSON exportado." })
}
function close() {
  emit("close")
}
async function save() {
  if (saving.value || props.loading) return
  const form = formRef.value
  const { valid } = form ? await form.validate() : { valid: true }
  if (!valid) return
  if (saving.value || props.loading) return
  saving.value = true
  const payload: Record<string, unknown> = { ...item.value }
  payload.content = JSON.parse(JSON.stringify(content.value))
  payload.org_id = null
  if (isEditMode.value) delete payload.org_id
  emit("save", payload)
}
async function saveAndContinue() {
  if (saving.value || props.loading) return
  const form = formRef.value
  const { valid } = form ? await form.validate() : { valid: true }
  if (!valid) return
  if (saving.value || props.loading) return
  saving.value = true
  const payload: Record<string, unknown> = { ...item.value }
  payload.content = JSON.parse(JSON.stringify(content.value))
  payload.org_id = null
  if (isEditMode.value) delete payload.org_id
  emit("save-and-continue", payload)
}

defineExpose({ exportJson, triggerImportJson, triggerImportMidi, getSong: () => item.value })
</script>

<style scoped>
.section-editor {
  padding: 16px;
  border-radius: 4px;
}
.section-odd {
  background-color: rgba(var(--v-border-color), 0.06);
}
.tab-input :deep(textarea) {
  font-family: "Consolas", "Monaco", monospace;
  font-size: 12px;
}
</style>
