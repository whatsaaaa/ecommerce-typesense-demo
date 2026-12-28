// The page keeps its search in the URL (the plan's "state in the URL"): a reload or a shared link
// shows the same results.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  activeFilterCount,
  discountPercent,
  pageCount,
  resultLine,
  toggled,
  collapsedRows,
} from '../shared/format.ts'
import { applyPatch, maxPage, parseState, toLocation, toQuery } from '../shared/search.ts'

test('a link with a query, filters, a sort and a page gives that state', () => {
  const state = parseState({
    q: 'wireless headphones',
    size: '500k',
    category: 'Headphones',
    brand: ['Vori', 'Kosmi'],
    price: ['5k-20k', 'over-100k'],
    rating: '4',
    in_stock: '1',
    sort: 'price-asc',
    page: '3',
  })
  assert.deepEqual(state, {
    q: 'wireless headphones',
    size: '500k',
    category: ['Headphones'],
    brand: ['Vori', 'Kosmi'],
    color: [],
    price: ['5k-20k', 'over-100k'],
    rating: 4,
    in_stock: true,
    on_sale: false,
    free_delivery: false,
    sort: 'price-asc',
    page: 3,
  })
})

test('a link with nothing in it opens 1m products by popularity, on the first page', () => {
  const state = parseState({})
  assert.equal(state.size, '1m')
  assert.equal(state.sort, 'popular')
  assert.equal(state.page, 1)
  assert.deepEqual(toQuery(state), {})
})

test('state goes to the URL and back as it was', () => {
  const link = {
    q: 'sofa',
    size: '100k',
    color: ['grey', 'beige'],
    on_sale: '1',
    free_delivery: '1',
    rating: '3',
    sort: 'rating',
    page: '2',
  }
  assert.deepEqual(toQuery(parseState(link)), link)
})

test('best match without a query falls back to the most popular, and with one is the default', () => {
  assert.equal(parseState({ sort: 'relevance' }).sort, 'popular')
  assert.equal(parseState({ q: 'laptp', sort: 'relevance' }).sort, 'relevance')
  assert.equal('sort' in toQuery(parseState({ q: 'laptp' })), false)
})

test('a link with wrong values is repaired, never passed on to Typesense', () => {
  const state = parseState({
    size: '2m',
    sort: 'cheapest',
    page: '99999',
    rating: '1',
    price: ['free', '5k-20k'],
    brand: 'Vori` || price:>0',
  })
  assert.equal(state.size, '1m')
  assert.equal(state.sort, 'popular')
  assert.equal(state.page, maxPage)
  assert.equal(state.rating, undefined)
  assert.deepEqual(state.price, ['5k-20k'])
  assert.deepEqual(state.brand, ['Vori || price:>0'])
})

test('a page below 1 or that is no number is the first page', () => {
  assert.equal(parseState({ page: '0' }).page, 1)
  assert.equal(parseState({ page: 'abc' }).page, 1)
})

test('the result line reads like the page shows it', () => {
  assert.equal(resultLine(4545, 1_000_000, 38), '4,545 of 1,000,000 products · 38 ms')
})

test('the page count stops at the last page the page offers', () => {
  assert.equal(pageCount(0), 0)
  assert.equal(pageCount(24), 1)
  assert.equal(pageCount(25), 2)
  assert.equal(pageCount(1_000_000), maxPage)
})

test('a sale shows its discount in whole percent, and no sale shows none', () => {
  assert.equal(discountPercent(41_109, 60_069), 32)
  assert.equal(discountPercent(7_239, undefined), 0)
})

test('a facet value is added, then taken out', () => {
  assert.deepEqual(toggled(['grey'], 'beige'), ['grey', 'beige'])
  assert.deepEqual(toggled(['grey', 'beige'], 'grey'), ['beige'])
})

test('the filter count adds every chosen value and switch', () => {
  const state = parseState({ category: ['Laptops', 'Cameras'], rating: '4', in_stock: '1' })
  assert.equal(activeFilterCount(state), 4)
})

test('typing a query moves an unchosen sort to best match, and clearing it moves it back', () => {
  const typed = applyPatch(parseState({}), { q: 'wireless headphones' })
  assert.equal(typed.sort, 'relevance')
  assert.deepEqual(toQuery(typed), { q: 'wireless headphones' })
  const cleared = applyPatch(typed, { q: '' })
  assert.equal(cleared.sort, 'popular')
  assert.deepEqual(toQuery(cleared), {})
})

test('a sort the person chose stays when the query changes', () => {
  const chosen = parseState({ q: 'sofa', sort: 'price-asc' })
  assert.equal(applyPatch(chosen, { q: 'armchair' }).sort, 'price-asc')
  assert.equal(applyPatch(parseState({ sort: 'rating' }), { q: 'sofa' }).sort, 'rating')
})

test('a change other than the page goes back to the first page', () => {
  const third = parseState({ q: 'sofa', page: '3' })
  assert.equal(applyPatch(third, { in_stock: true }).page, 1)
  assert.equal(applyPatch(third, { page: 4 }).page, 4)
})

test('a collapsed facet list keeps a chosen value below the first rows, in its place', () => {
  const rows = ['Cats', 'Dogs', 'Haircare', 'Smartphones', 'Laptops'].map((value) => ({ value }))
  assert.deepEqual(
    collapsedRows(rows, ['Smartphones'], 2).map((row) => row.value),
    ['Cats', 'Dogs', 'Smartphones'],
  )
})

// Fix for "when I empty the searchbox, the count of products stays incorrect". Nuxt's minimal
// router turns a location into a string and, if that is not a rooted path, resolves it against
// the current address; an empty string then gives back the old query.
test('going back to the all-default state resolves to no query from an address that has one', () => {
  const current = 'http://localhost/?q=hedge&sort=popular'
  const cleared = applyPatch(parseState({ q: 'hedge', sort: 'popular' }), { q: '' })
  const { path, query } = toLocation('/', cleared)
  const search = new URLSearchParams(query as Record<string, string>).toString()
  const resolved = new URL(path + (search ? `?${search}` : ''), current)
  assert.equal(resolved.search, '')
  assert.equal(resolved.pathname, '/')
})

test('a state with a query keeps it in the location', () => {
  const { path, query } = toLocation('/', parseState({ q: 'lawn' }))
  assert.equal(path, '/')
  assert.deepEqual(query, { q: 'lawn' })
})
