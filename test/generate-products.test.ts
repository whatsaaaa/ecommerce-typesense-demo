// The seeded generator (the plan's "a seeded generator writes the same files on every machine"):
// product 42 is the same product in every size, so the 100k and 500k files are the first lines of
// the 1m file, and nothing big is committed.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { departments } from '../shared/catalog.ts'
import { generateProducts } from '../scripts/generate-products.ts'

test('the first products are the same on every run', () => {
  assert.deepEqual([...generateProducts(200)], [...generateProducts(200)])
})

test('a smaller count is the start of a larger one', () => {
  const small = [...generateProducts(300)]
  const large = [...generateProducts(1000)]
  assert.deepEqual(small, large.slice(0, 300))
})

test('product 1 never changes, so a size added later matches the others', () => {
  const [first] = generateProducts(1)
  assert.equal(first?.name, 'Veldor One26 eco air fryer, beige')
  assert.equal(first?.category, 'Small appliances')
  assert.equal(first?.seller, 'Pavlović Interior')
})

test('products have what the page filters and sorts by', () => {
  const products = [...generateProducts(5000)]
  const sellers = new Map(
    Object.entries(departments).map(([name, spec]) => [name, spec.sellers.map((s) => s.name)]),
  )
  assert.equal(new Set(products.map((product) => product.id)).size, 5000)
  for (const product of products) {
    assert.ok(product.price % 10 === 9, `price ${product.price} ends in 9`)
    assert.ok(product.rating >= 2.5 && product.rating <= 5, `rating ${product.rating}`)
    assert.ok(product.old_price === undefined || product.old_price > product.price)
    assert.equal(product.on_sale, product.old_price !== undefined)
    assert.ok(sellers.get(product.department)?.includes(product.seller))
  }
  const onSale = products.filter((product) => product.on_sale).length / products.length
  assert.ok(onSale > 0.15 && onSale < 0.21, `on sale ${onSale}`)
})
