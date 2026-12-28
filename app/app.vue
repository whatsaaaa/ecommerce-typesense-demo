<script setup lang="ts">
import { activeFilterCount, formatNumber, pageCount, resultLine } from '#shared/format'
import { perPage, productCounts, sizes, sorts, type SortId } from '#shared/search'

const { state, result, failure, pending, update } = await useProductSearch()

// The text in the field leads the URL: it waits for a pause in the typing, then goes to the URL
const text = ref(state.value.q)
let timer: ReturnType<typeof setTimeout> | undefined
function typed(value: string) {
  text.value = value
  clearTimeout(timer)
  timer = setTimeout(() => update({ q: value.trim() }, { replace: true }), 250)
}
// Back, Forward and a link change the URL's query: the field follows
watch(
  () => state.value.q,
  (q) => {
    if (q !== text.value.trim()) text.value = q
  },
)
onBeforeUnmount(() => clearTimeout(timer))

const sortItems = computed(() =>
  sorts.map((sort) => ({
    label: sort.label,
    value: sort.id,
    // Best match ranks by the query, so it needs one
    disabled: sort.id === 'relevance' && !state.value.q,
  })),
)

const filtersOpen = ref(false)
const filters = computed(() => activeFilterCount(state.value))
const pages = computed(() => pageCount(result.value?.found ?? 0))
const total = computed(() => pages.value * perPage)

const heading = computed(() => {
  if (!result.value) return ''
  return resultLine(result.value.found, result.value.out_of, result.value.search_time_ms)
})

/** What the live region says, for a screen reader, when a search ends. */
const announcement = computed(() => {
  if (pending.value) return 'Searching'
  if (failure.value) return failure.value.message
  return heading.value
})
</script>

<template>
  <UApp>
    <NuxtRouteAnnouncer />
    <div class="window ws-term">
      <header class="ws-tab-bar">
        <span class="ws-tab-bar__brand">ecommerce-typesense</span>
        <div class="ws-tab-bar__end">
          <a class="ws-arrow" href="https://typesense.org/docs/30.2/api/search.html">
            typesense docs
          </a>
        </div>
      </header>

      <main class="window-main">
        <div class="px-4 pt-6 pb-12 lg:px-12 lg:pt-10 lg:pb-16">
          <header class="max-w-content">
            <h1 class="font-mono text-h1-compact lg:text-h1">Product search</h1>
            <p class="mt-2 text-lead text-text-secondary">
              Search, sort and filter up to one million generated products. Typesense answers as you
              type, and says how long it took.
            </p>
          </header>

          <form class="toolbar mt-8" role="search" @submit.prevent>
            <UFormField label="Search products" name="q" class="toolbar-search">
              <UInput
                :model-value="text"
                type="search"
                autocomplete="off"
                placeholder="Try wireless headphones or laptp"
                maxlength="200"
                :ui="{ root: 'w-full' }"
                @update:model-value="typed(String($event))"
              />
            </UFormField>

            <div class="toolbar-field">
              <span class="font-mono text-label" aria-hidden="true">Products</span>
              <div class="ws-segmented" role="group" aria-label="Number of products">
                <button
                  v-for="size in sizes"
                  :key="size"
                  type="button"
                  :aria-pressed="state.size === size"
                  :title="`${formatNumber(productCounts[size])} products`"
                  @click="update({ size })"
                >
                  {{ size }}
                </button>
              </div>
            </div>

            <UFormField label="Sort by" name="sort" class="toolbar-sort">
              <USelect
                :model-value="state.sort"
                :items="sortItems"
                :ui="{ base: 'w-full' }"
                @update:model-value="update({ sort: $event as SortId })"
              />
            </UFormField>
          </form>

          <p class="ws-visually-hidden" aria-live="polite">{{ announcement }}</p>

          <div class="layout mt-8">
            <aside class="filters-wide" aria-label="Filters">
              <FilterPanel :state="state" :facets="result?.facet_counts" @change="update" />
            </aside>

            <section aria-labelledby="results-title" :aria-busy="pending" class="min-w-0">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <h2 id="results-title" class="ws-prompt">{{ failure ? 'No results' : heading }}</h2>
                <UButton
                  class="filters-open"
                  color="neutral"
                  variant="outline"
                  icon="i-lucide-sliders-horizontal"
                  :label="filters ? `Filters (${filters})` : 'Filters'"
                  @click="filtersOpen = true"
                />
              </div>

              <aside v-if="failure" class="ws-callout ws-callout--danger mt-6">
                <p class="ws-callout__title">The search failed</p>
                <p>{{ failure.message }}</p>
              </aside>

              <template v-else-if="result">
                <p v-if="result.found === 0" class="mt-4 max-w-content text-body-sm">
                  No product matches. Try fewer filters or another word.
                </p>
                <ul v-else class="results mt-6" :class="{ 'results-pending': pending }">
                  <li v-for="product in result.hits" :key="product.id">
                    <ProductCard :product="product" />
                  </li>
                </ul>

                <nav v-if="pages > 1" class="mt-8 flex justify-center" aria-label="Pages">
                  <UPagination
                    :page="state.page"
                    :total="total"
                    :items-per-page="perPage"
                    :sibling-count="1"
                    show-edges
                    @update:page="update({ page: $event })"
                  />
                </nav>
                <p
                  v-if="pages > 1 && result.found > total"
                  class="mt-3 text-center text-caption text-text-secondary"
                >
                  Showing the first {{ formatNumber(total) }} products. Narrow the search to see the
                  rest.
                </p>
              </template>
            </section>
          </div>
        </div>
      </main>

      <AppStatusLine />
    </div>

    <USlideover v-model:open="filtersOpen" side="left" title="Filters">
      <template #body>
        <FilterPanel
          :state="state"
          :facets="result?.facet_counts"
          :heading="false"
          @change="update"
        />
      </template>
    </USlideover>
  </UApp>
</template>
