import type { ProductHit } from './product.ts'

export const sizes = ['100k', '500k', '1m'] as const
export type Size = (typeof sizes)[number]

/** The size the page opens on, and the number of products in each. */
export const defaultSize: Size = '1m'
export const productCounts: Record<Size, number> = {
  '100k': 100_000,
  '500k': 500_000,
  '1m': 1_000_000,
}

export const perPage = 24

/**
 * The last page the page lets you reach, a fixed limit of 4,800 products. A deep page can cost
 * Typesense more: at 1m, page 200 by price took 539 ms, against 498 ms for
 * the first page by price. The depth effect is smaller than the machine's noise, so the limit is
 * not set by a time.
 */
export const maxPage = 200

/** The price ranges, in RSD. A range runs from `min` up to but not including `max`. */
export const priceRanges = [
  { id: 'under-5k', label: 'Under 5,000', min: 0, max: 5_000 },
  { id: '5k-20k', label: '5,000 to 20,000', min: 5_000, max: 20_000 },
  { id: '20k-100k', label: '20,000 to 100,000', min: 20_000, max: 100_000 },
  { id: 'over-100k', label: 'Over 100,000', min: 100_000, max: Number.MAX_SAFE_INTEGER },
] as const
export type PriceRangeId = (typeof priceRanges)[number]['id']

export const sorts = [
  { id: 'relevance', label: 'Best match' },
  { id: 'popular', label: 'Most popular' },
  { id: 'price-asc', label: 'Price, low to high' },
  { id: 'price-desc', label: 'Price, high to low' },
  { id: 'rating', label: 'Best rated' },
  { id: 'reviews', label: 'Most reviewed' },
  { id: 'newest', label: 'Newest' },
] as const
export type SortId = (typeof sorts)[number]['id']

export const ratingSteps = [4, 3] as const

export interface SearchState {
  q: string
  size: Size
  category: string[]
  brand: string[]
  color: string[]
  price: PriceRangeId[]
  /** The lowest rating wanted, or none. */
  rating: number | undefined
  in_stock: boolean
  on_sale: boolean
  free_delivery: boolean
  sort: SortId
  /** From 1. */
  page: number
}

/** A query string as vue-router and h3 give it. */
export type QueryInput = Record<string, string | null | (string | null)[] | undefined>

const maxText = 100

function strings(value: QueryInput[string]): string[] {
  const list = Array.isArray(value) ? value : [value]
  const seen = new Set<string>()
  for (const item of list) {
    // A backtick would end the quoting Typesense's filter syntax needs around a value
    const text = (item ?? '').replaceAll('`', '').trim().slice(0, maxText)
    if (text) seen.add(text)
  }
  return [...seen].slice(0, 20)
}

function first(value: QueryInput[string]): string {
  return (Array.isArray(value) ? value[0] : value) ?? ''
}

function flag(value: QueryInput[string]): boolean {
  return first(value) === '1'
}

export function defaultSort(q: string): SortId {
  return q ? 'relevance' : 'popular'
}

/** The state the URL stands for; what the URL gets wrong or leaves out takes its default. */
export function parseState(query: QueryInput): SearchState {
  const q = first(query.q).trim().slice(0, 200)
  const size = sizes.find((name) => name === first(query.size)) ?? defaultSize
  const sort = sorts.find((item) => item.id === first(query.sort))?.id
  const rating = ratingSteps.find((step) => String(step) === first(query.rating))
  const page = Number.parseInt(first(query.page), 10)
  return {
    q,
    size,
    category: strings(query.category),
    brand: strings(query.brand),
    color: strings(query.color),
    price: priceRanges.map((range) => range.id).filter((id) => strings(query.price).includes(id)),
    rating,
    in_stock: flag(query.in_stock),
    on_sale: flag(query.on_sale),
    free_delivery: flag(query.free_delivery),
    // Best match ranks by the query, so with none the page falls back to the most popular
    sort: !sort || (sort === 'relevance' && !q) ? defaultSort(q) : sort,
    page: Number.isFinite(page) ? Math.min(Math.max(page, 1), maxPage) : 1,
  }
}

/**
 * The state after a change. Anything but a page change goes back to the first page, and a sort
 * nobody chose follows the query: typing one moves the page to best match, clearing it back to
 * the most popular.
 */
export function applyPatch(state: SearchState, patch: Partial<SearchState>): SearchState {
  const next = { ...state, page: 1, ...patch }
  if (patch.sort === undefined && state.sort === defaultSort(state.q)) {
    next.sort = defaultSort(next.q)
  }
  return parseState(toQuery(next))
}

/** The URL's query for a state, leaving out everything that is at its default. */
export function toQuery(state: SearchState): Record<string, string | string[]> {
  const query: Record<string, string | string[]> = {}
  if (state.q) query.q = state.q
  if (state.size !== defaultSize) query.size = state.size
  if (state.category.length) query.category = state.category
  if (state.brand.length) query.brand = state.brand
  if (state.price.length) query.price = state.price
  if (state.rating) query.rating = String(state.rating)
  if (state.color.length) query.color = state.color
  if (state.in_stock) query.in_stock = '1'
  if (state.on_sale) query.on_sale = '1'
  if (state.free_delivery) query.free_delivery = '1'
  if (state.sort !== defaultSort(state.q)) query.sort = state.sort
  if (state.page > 1) query.page = String(state.page)
  return query
}

/**
 * The router location for a state. The path is required: Nuxt's minimal router resolves a location
 * with no path against the current address, so an empty query would keep the old one.
 */
export function toLocation(path: string, state: SearchState) {
  return { path, query: toQuery(state) }
}

/** How many products a facet value holds in the current search. */
export interface FacetCount {
  value: string
  count: number
}

/** What GET /api/products answers. */
export interface ProductsResult {
  hits: ProductHit[]
  found: number
  out_of: number
  /** Typesense's own time for the search that found the hits, in ms. */
  search_time_ms: number
  facet_counts: {
    category: FacetCount[]
    brand: FacetCount[]
    color: FacetCount[]
    price: FacetCount[]
  }
}
