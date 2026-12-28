import {
  applyPatch,
  parseState,
  toLocation,
  toQuery,
  type ProductsResult,
  type SearchState,
} from '#shared/search'

/** What the page shows when the route did not answer. */
export interface Failure {
  message: string
}

/**
 * The page's search. Its state is the URL's query, so a reload or a shared link shows the same
 * results, and the first page is rendered on the server.
 */
export async function useProductSearch() {
  const route = useRoute()
  const router = useRouter()
  const state = computed(() => parseState(route.query))

  const { data, error, status } = await useAsyncData(
    'products',
    () => $fetch<ProductsResult>('/api/products', { query: toQuery(state.value) }),
    { watch: [state] },
  )

  const failure = computed<Failure | undefined>(() => {
    if (!error.value) return undefined
    return { message: error.value.statusMessage || 'The search failed.' }
  })

  /** Changes the state. Typing replaces the history entry, so Back does not step through every letter. */
  async function update(patch: Partial<SearchState>, { replace = false } = {}) {
    const location = toLocation(route.path, applyPatch(state.value, patch))
    await (replace ? router.replace(location) : router.push(location))
    if (import.meta.client && patch.page !== undefined) {
      document.querySelector('.window-main')?.scrollTo({ top: 0 })
    }
  }

  return {
    state,
    result: data,
    failure,
    pending: computed(() => status.value === 'pending'),
    update,
  }
}
