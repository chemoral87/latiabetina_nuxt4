export const GRIP_OPTIONS = [
  { title: 'Prono', value: 'prono', icon: 'mdi-arrow-down-bold' },
  { title: 'Neutral', value: 'neutral', icon: 'mdi-arrow-left-right-bold' },
  { title: 'Supino', value: 'supino', icon: 'mdi-arrow-up-bold' },
]

export function gripIcon(grip?: string | null): string | undefined {
  return GRIP_OPTIONS.find(option => option.value === grip)?.icon
}

export function gripLabel(grip?: string | null): string | undefined {
  return GRIP_OPTIONS.find(option => option.value === grip)?.title
}
