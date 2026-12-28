<script setup lang="ts">
import type { FacetCount } from '#shared/search'
import { formatNumber, toggled } from '#shared/format'

const props = defineProps<{
  title: string
  /** The values with their counts, most products first. */
  counts: FacetCount[]
  /** The values chosen. */
  chosen: string[]
  /** How to name a value, when it is not the value itself. */
  labels?: Record<string, string>
}>()
const emit = defineEmits<{ change: [values: string[]] }>()

const shown = 8
const expanded = ref(false)

/** A chosen value stays in the list even when the search no longer has products with it. */
const rows = computed(() => {
  const rows = [...props.counts]
  for (const value of props.chosen) {
    if (!rows.some((row) => row.value === value)) rows.push({ value, count: 0 })
  }
  return rows
})
const visible = computed(() => (expanded.value ? rows.value : rows.value.slice(0, shown)))
</script>

<template>
  <fieldset class="facet">
    <legend class="font-mono text-overline text-text-secondary uppercase">{{ title }}</legend>
    <ul class="mt-2 flex flex-col gap-2">
      <li v-for="row in visible" :key="row.value" class="facet-row">
        <UCheckbox
          :model-value="chosen.includes(row.value)"
          :label="labels?.[row.value] ?? row.value"
          @update:model-value="emit('change', toggled(chosen, row.value))"
        />
        <span class="font-mono text-caption text-text-secondary">{{
          formatNumber(row.count)
        }}</span>
      </li>
    </ul>
    <UButton
      v-if="rows.length > shown"
      class="mt-2"
      color="neutral"
      variant="link"
      size="sm"
      :label="expanded ? 'Show fewer' : `Show all ${rows.length}`"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    />
  </fieldset>
</template>

<style scoped>
.facet-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ws-space-8);
}
</style>
