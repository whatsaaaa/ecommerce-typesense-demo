import { Client } from 'typesense'
import type { MultiSearchRequestsSchema } from 'typesense/lib/Typesense/MultiSearch.js'
import type { ProductHit } from '../shared/product.ts'
import {
  perPage,
  productCounts,
  priceRanges,
  type FacetCount,
  type ProductsResult,
  type SearchState,
  type SortId,
} from '../shared/search.ts'
import { collectionName } from './collection.ts'

export function createClient({ url, apiKey }: { url: string; apiKey: string }): Client {
  const { protocol, hostname, port } = new URL(url)
  const https = protocol === 'https:'
  return new Client({
    nodes: [
      {
        host: hostname,
        port: Number(port) || (https ? 443 : 80),
        protocol: https ? 'https' : 'http',
      },
    ],
    apiKey,
    connectionTimeoutSeconds: 120,
    // A search that fails should show it, not run again
    numRetries: 0,
  })
}

/** Name, brand, category and description, the first counting most. */
const queryBy = 'name,brand,category,description'
const queryByWeights = '4,3,2,1'

/** What a card shows; the description is long and stays in Typesense. */
const includeFields =
  'id,name,brand,category,price,old_price,rating,review_count,seller,seller_city,in_stock,free_delivery'

const sortBy: Record<SortId, string> = {
  relevance: '_text_match:desc,popularity:desc',
  popular: 'popularity:desc',
  'price-asc': 'price:asc,popularity:desc',
  'price-desc': 'price:desc,popularity:desc',
  rating: 'rating:desc,review_count:desc',
  reviews: 'review_count:desc,rating:desc',
  newest: 'created_at:desc,popularity:desc',
}

/** The facets that take several values at once, each counted without its own filter. */
const multiFacets = ['category', 'brand', 'color', 'price'] as const
type MultiFacet = (typeof multiFacets)[number]

/** Typesense takes a backtick-quoted value as it is, with no escaping needed inside. */
function quoted(values: string[]): string {
  return `[${values.map((value) => `\`${value}\``).join(',')}]`
}

function priceFilter(state: SearchState): string {
  const clauses = priceRanges
    .filter((range) => state.price.includes(range.id))
    .map((range) =>
      range.id === 'over-100k' ? `price:>=${range.min}` : `price:[${range.min}..${range.max - 1}]`,
    )
  return clauses.length > 1 ? `(${clauses.join(' || ')})` : (clauses[0] ?? '')
}

/** The filter for a state, leaving out the facet named in `without`. */
export function filterBy(state: SearchState, without?: MultiFacet): string {
  const clauses = [
    without !== 'category' && state.category.length && `category:=${quoted(state.category)}`,
    without !== 'brand' && state.brand.length && `brand:=${quoted(state.brand)}`,
    without !== 'color' && state.color.length && `color:=${quoted(state.color)}`,
    without !== 'price' && priceFilter(state),
    state.rating && `rating:>=${state.rating}`,
    state.in_stock && 'in_stock:=true',
    state.on_sale && 'on_sale:=true',
    state.free_delivery && 'free_delivery:=true',
  ]
  return clauses.filter(Boolean).join(' && ')
}

function facetBy(facets: readonly MultiFacet[]): string {
  return facets
    .map((facet) =>
      facet === 'price'
        ? `price(${priceRanges.map((range) => `${range.id}:[${range.min}, ${range.max}]`).join(', ')})`
        : facet,
    )
    .join(',')
}

/**
 * The searches one page needs, as one multi search: the main one finds the products and counts
 * the facets nobody chose. A facet someone chose has one more search, with every filter but its
 * own, so its other values keep their counts and the person can add one.
 */
export function buildSearches(
  state: SearchState,
): MultiSearchRequestsSchema<ProductHit[], string>['searches'] {
  const collection = collectionName(state.size)
  const common = {
    collection,
    q: state.q || '*',
    query_by: queryBy,
    query_by_weights: queryByWeights,
    // Covers all 30 categories; a longer list, such as the brands, shows its biggest 30
    max_facet_values: 30,
    // The default strategy samples a facet and, with price ranges, drops all but one range
    // with counts far too low; exhaustive counts every product.
    facet_strategy: 'exhaustive' as const,
  }
  const chosen = multiFacets.filter((facet) => state[facet].length > 0)
  return [
    {
      ...common,
      filter_by: filterBy(state),
      facet_by: facetBy(multiFacets.filter((facet) => !chosen.includes(facet))),
      sort_by: sortBy[state.sort],
      include_fields: includeFields,
      per_page: perPage,
      page: state.page,
    },
    ...chosen.map((facet) => ({
      ...common,
      filter_by: filterBy(state, facet),
      facet_by: facetBy([facet]),
      per_page: 0,
    })),
  ]
}

interface FacetResult {
  field_name: string
  counts: { value: string; count: number }[]
}

interface SearchResponse {
  hits?: { document: ProductHit }[]
  found?: number
  out_of?: number
  search_time_ms?: number
  facet_counts?: FacetResult[]
  error?: string
  code?: number
}

/** A search that Typesense answered with an error, in the multi search's results. */
export class SearchError extends Error {
  override name = 'SearchError'
  /** The HTTP status Typesense gave the search. */
  readonly code: number

  constructor(message: string, code: number) {
    super(message)
    this.code = code
  }
}

function counts(responses: SearchResponse[], facet: MultiFacet): FacetCount[] {
  for (const response of responses) {
    const found = response.facet_counts?.find((item) => item.field_name === facet)
    if (found) return found.counts.map(({ value, count }) => ({ value, count }))
  }
  return []
}

/**
 * The page's result from the multi search's answers, in the order of buildSearches. `total` is
 * the products the size holds, as pnpm seed loads them: with a filter Typesense's own `out_of`
 * counts only the products the filter leaves, so it cannot say "of 1,000,000".
 */
export function summarize(responses: SearchResponse[], total: number): ProductsResult {
  for (const response of responses) {
    if (response.error) throw new SearchError(response.error, response.code ?? 500)
  }
  const [main] = responses
  if (!main) throw new SearchError('Typesense answered no search', 500)
  return {
    hits: (main.hits ?? []).map((hit) => hit.document),
    found: main.found ?? 0,
    out_of: total,
    search_time_ms: main.search_time_ms ?? 0,
    facet_counts: {
      category: counts(responses, 'category'),
      brand: counts(responses, 'brand'),
      color: counts(responses, 'color'),
      price: counts(responses, 'price'),
    },
  }
}

export async function searchProducts(client: Client, state: SearchState): Promise<ProductsResult> {
  const { results } = await client.multiSearch.perform<ProductHit[]>({
    searches: buildSearches(state),
  })
  return summarize(results as SearchResponse[], productCounts[state.size])
}
