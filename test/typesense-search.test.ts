// GET /api/products turns the URL's state into one Typesense multi search (the plan's server
// route): the main search with 24 hits, and one search more for each multi-select facet chosen,
// so the other values of that facet keep their counts.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseState } from '../shared/search.ts'
import { buildSearches, filterBy, SearchError, summarize } from '../typesense/search.ts'

test('a text search on the 1m products asks for 24 hits of its own collection, best match first', () => {
  const [main, ...others] = buildSearches(parseState({ q: 'wireless headphones' }))
  assert.equal(others.length, 0)
  assert.equal(main?.collection, 'products_1m')
  assert.equal(main?.q, 'wireless headphones')
  assert.equal(main?.per_page, 24)
  assert.equal(main?.sort_by, '_text_match:desc,popularity:desc')
  assert.equal(main?.query_by, 'name,brand,category,description')
  assert.equal(main?.query_by_weights, '4,3,2,1')
})

test('browsing with no query lists every product by popularity, with every facet counted', () => {
  const [main] = buildSearches(parseState({ size: '100k' }))
  assert.equal(main?.collection, 'products_100k')
  assert.equal(main?.q, '*')
  assert.equal(main?.sort_by, 'popularity:desc')
  assert.equal(main?.filter_by, '')
  assert.equal(
    main?.facet_by,
    'category,brand,color,price(under-5k:[0, 5000], 5k-20k:[5000, 20000], 20k-100k:[20000, 100000], over-100k:[100000, 9007199254740991])',
  )
})

test('every search counts its facets exhaustively, or Typesense returns one price range with a third of its count', () => {
  const state = parseState({ category: 'Cats', brand: 'Kosbra', price: 'under-5k' })
  const searches = buildSearches(state)
  assert.equal(searches.length, 4)
  for (const search of searches) assert.equal(search.facet_strategy, 'exhaustive')
})

test('every filter goes into the filter, a chosen value quoted', () => {
  const state = parseState({
    category: 'Smart home',
    brand: ['Vori', 'Kosmi'],
    color: 'grey',
    price: ['5k-20k', 'over-100k'],
    rating: '4',
    in_stock: '1',
    on_sale: '1',
    free_delivery: '1',
  })
  assert.equal(
    filterBy(state),
    'category:=[`Smart home`] && brand:=[`Vori`,`Kosmi`] && color:=[`grey`] && (price:[5000..19999] || price:>=100000) && rating:>=4 && in_stock:=true && on_sale:=true && free_delivery:=true',
  )
})

test('a chosen facet has its own search without its own filter, and the main search does not count it', () => {
  const state = parseState({ q: 'sofa', color: ['grey', 'beige'], brand: 'Vori', in_stock: '1' })
  const [main, ...others] = buildSearches(state)
  assert.equal(main?.filter_by, 'brand:=[`Vori`] && color:=[`grey`,`beige`] && in_stock:=true')
  assert.equal(main?.facet_by?.includes('brand'), false)
  assert.equal(main?.facet_by?.includes('color'), false)
  assert.equal(others.length, 2)
  const color = others.find((search) => search.facet_by === 'color')
  assert.equal(color?.filter_by, 'brand:=[`Vori`] && in_stock:=true')
  assert.equal(color?.per_page, 0)
  assert.equal(color?.q, 'sofa')
  const brand = others.find((search) => search.facet_by === 'brand')
  assert.equal(brand?.filter_by, 'color:=[`grey`,`beige`] && in_stock:=true')
})

test('each sort orders by its field, with popularity breaking ties', () => {
  const sortOf = (sort: string) => buildSearches(parseState({ sort }))[0]?.sort_by
  assert.equal(sortOf('price-asc'), 'price:asc,popularity:desc')
  assert.equal(sortOf('price-desc'), 'price:desc,popularity:desc')
  assert.equal(sortOf('rating'), 'rating:desc,review_count:desc')
  assert.equal(sortOf('reviews'), 'review_count:desc,rating:desc')
  assert.equal(sortOf('newest'), 'created_at:desc,popularity:desc')
})

test('a deep page is asked for as it is', () => {
  assert.equal(buildSearches(parseState({ page: '17' }))[0]?.page, 17)
})

const hit = {
  id: '67186',
  name: 'Vori X45 durable wireless headphones, yellow',
  brand: 'Vori',
  category: 'Headphones',
  price: 41109,
  old_price: 60069,
  rating: 4.3,
  review_count: 0,
  seller: 'Petrović Elektronika',
  seller_city: 'Novi Sad',
  in_stock: true,
  free_delivery: true,
}

test('the answer takes the hits and times from the main search, the counts from whichever search made them', () => {
  const result = summarize(
    [
      {
        hits: [{ document: hit }],
        found: 4545,
        // With a filter Typesense counts only what the filter leaves
        out_of: 183_882,
        search_time_ms: 38,
        facet_counts: [{ field_name: 'brand', counts: [{ value: 'Vori', count: 120 }] }],
      },
      {
        found: 90000,
        search_time_ms: 9,
        facet_counts: [{ field_name: 'color', counts: [{ value: 'grey', count: 7 }] }],
      },
    ],
    1_000_000,
  )
  assert.deepEqual(result.hits, [hit])
  assert.equal(result.found, 4545)
  assert.equal(result.out_of, 1_000_000)
  assert.equal(result.search_time_ms, 38)
  assert.deepEqual(result.facet_counts.brand, [{ value: 'Vori', count: 120 }])
  assert.deepEqual(result.facet_counts.color, [{ value: 'grey', count: 7 }])
  assert.deepEqual(result.facet_counts.category, [])
})

test('a collection that is not seeded is an error with Typesense status', () => {
  assert.throws(
    () => summarize([{ error: 'Not found: `products_500k`', code: 404 }], 500_000),
    (error) => error instanceof SearchError && error.code === 404,
  )
})
