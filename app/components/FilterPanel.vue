<script setup lang="ts">
import { activeFilterCount } from '#shared/format'
import { priceRanges, ratingSteps, type ProductsResult, type SearchState } from '#shared/search'

const props = withDefaults(
  defineProps<{
    state: SearchState
    facets: ProductsResult['facet_counts'] | undefined
    /** Whether the panel has its own heading: the slideover has a title, so it has none. */
    heading?: boolean
  }>(),
  { heading: true },
)
const emit = defineEmits<{ change: [patch: Partial<SearchState>] }>()

const priceLabels = Object.fromEntries(priceRanges.map((range) => [range.id, range.label]))
const filters = computed(() => activeFilterCount(props.state))

/** The ranges in their order, each with its count. */
const priceCounts = computed(() =>
  priceRanges.map((range) => ({
    value: range.id,
    count: props.facets?.price.find((item) => item.value === range.id)?.count ?? 0,
  })),
)

function clear() {
  emit('change', {
    category: [],
    brand: [],
    color: [],
    price: [],
    rating: undefined,
    in_stock: false,
    on_sale: false,
    free_delivery: false,
  })
}
</script>

<template>
  <form class="flex flex-col gap-6" aria-label="Filters" @submit.prevent>
    <div v-if="heading || filters" class="flex items-center justify-between">
      <h2 v-if="heading" class="ws-prompt">Filters</h2>
      <UButton
        v-if="filters"
        color="neutral"
        variant="link"
        size="sm"
        class="ml-auto"
        :label="`Clear ${filters}`"
        @click="clear"
      />
    </div>

    <fieldset class="flex flex-col gap-3">
      <legend class="font-mono text-overline text-text-secondary uppercase">Availability</legend>
      <USwitch
        class="mt-2"
        label="In stock"
        :model-value="state.in_stock"
        @update:model-value="emit('change', { in_stock: $event })"
      />
      <USwitch
        label="On sale"
        :model-value="state.on_sale"
        @update:model-value="emit('change', { on_sale: $event })"
      />
      <USwitch
        label="Free delivery"
        :model-value="state.free_delivery"
        @update:model-value="emit('change', { free_delivery: $event })"
      />
    </fieldset>

    <FacetGroup
      title="Category"
      :counts="facets?.category ?? []"
      :chosen="state.category"
      @change="emit('change', { category: $event })"
    />
    <FacetGroup
      title="Price, RSD"
      :counts="priceCounts"
      :chosen="state.price"
      :labels="priceLabels"
      @change="emit('change', { price: $event as SearchState['price'] })"
    />

    <fieldset>
      <legend class="font-mono text-overline text-text-secondary uppercase">Rating, stars</legend>
      <div class="ws-segmented mt-2" role="group" aria-label="Lowest rating in stars">
        <button
          type="button"
          :aria-pressed="state.rating === undefined"
          @click="emit('change', { rating: undefined })"
        >
          Any
        </button>
        <button
          v-for="step in ratingSteps"
          :key="step"
          type="button"
          :aria-pressed="state.rating === step"
          @click="emit('change', { rating: step })"
        >
          {{ step }}+
        </button>
      </div>
    </fieldset>

    <FacetGroup
      title="Brand"
      :counts="facets?.brand ?? []"
      :chosen="state.brand"
      @change="emit('change', { brand: $event })"
    />
    <FacetGroup
      title="Color"
      :counts="facets?.color ?? []"
      :chosen="state.color"
      @change="emit('change', { color: $event })"
    />
  </form>
</template>
