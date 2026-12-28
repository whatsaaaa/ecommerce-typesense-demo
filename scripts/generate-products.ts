import { createWriteStream, mkdirSync, renameSync } from 'node:fs'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { colors, departments, materials } from '../shared/catalog.ts'
import type { Product } from '../shared/product.ts'
import { productCounts, sizes, type Size } from '../shared/search.ts'

const seed = 20261228
/** 1 December 2026, in Unix seconds: "now" for created_at, so the files never depend on the date. */
const epoch = Date.UTC(2026, 11, 1) / 1000
const threeYears = 3 * 365 * 86_400

/** mulberry32: a small seeded generator, so every machine writes the same products. */
function mulberry32(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}

const syllables =
  'ar vel no ta ri kos mi lan dor sa vi ra zen tro ka lo mar is on el bra vo ster nik'.split(' ')
const models = ['X', 'S', 'Pro', 'Air', 'Max', 'Lite', 'One', 'Neo']
const adjectives = [
  'compact',
  'lightweight',
  'durable',
  'premium',
  'classic',
  'modern',
  'eco',
  'pro',
  'ultra',
  'everyday',
]
const notes = [
  'Ships within two days.',
  'Comes with a two-year warranty.',
  'A favourite for everyday use.',
  'Easy to clean and store.',
  'Packed in recyclable materials.',
]

/**
 * Makes the products one after another, the same ones every time: product 42 is the same product
 * whatever the count, so the 100k and 500k files are the first lines of the 1m file.
 */
export function* generateProducts(count: number): Generator<Product> {
  const random = mulberry32(seed)
  const between = (min: number, max: number) => Math.floor(min + random() * (max - min + 1))
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!
  const chance = (probability: number) => random() < probability

  // Invented brands, 40 for each department and none a real one
  const brands = new Map<string, string[]>()
  for (const department of Object.keys(departments)) {
    const names = new Set<string>()
    while (names.size < 40) {
      const word = Array.from({ length: between(2, 3) }, () => pick(syllables)).join('')
      names.add(word[0]!.toUpperCase() + word.slice(1))
    }
    brands.set(department, [...names])
  }
  const entries = Object.entries(departments).map(([department, spec]) => ({
    department,
    sellers: spec.sellers,
    brands: brands.get(department)!,
    categories: Object.entries(spec.categories),
  }))

  for (let id = 1; id <= count; id++) {
    const { department, sellers, brands, categories } = pick(entries)
    const [category, { nouns, price: range }] = pick(categories)
    const noun = pick(nouns)
    const brand = pick(brands)
    const model = `${pick(models)}${between(1, 99)}`
    const color = pick(colors)
    const material = pick(materials)
    const adjective = pick(adjectives)
    const seller = pick(sellers)

    // Squaring the draw leaves most prices in the low part of the category's range; they end in 9
    const price = Math.floor((range[0] + random() ** 2.2 * (range[1] - range[0])) / 10) * 10 + 9
    const onSale = chance(0.18)
    const oldPrice = onSale ? Math.floor((price * (1.1 + random() * 0.4)) / 10) * 10 + 9 : undefined

    yield {
      id: String(id),
      name: `${brand} ${model} ${adjective} ${noun}, ${color}`,
      description: `${brand} ${model}: ${adjective} ${noun} in ${color}, made with ${material}. ${pick(notes)} Sold by ${seller.name} in ${seller.city}.`,
      brand,
      department,
      category,
      color,
      material,
      seller: seller.name,
      seller_city: seller.city,
      price,
      ...(oldPrice === undefined ? {} : { old_price: oldPrice }),
      on_sale: onSale,
      rating: Math.round((2.5 + random() ** 0.6 * 2.5) * 10) / 10,
      review_count: Math.floor(random() ** 3 * 5000),
      in_stock: chance(0.86),
      free_delivery: price > 5000 || chance(0.2),
      popularity: Math.floor(random() ** 4 * 100_000),
      created_at: epoch - between(0, threeYears),
    }
  }
}

export const dataDirectory = fileURLToPath(new URL('../data/', import.meta.url))

export function fileFor(size: Size): string {
  return `${dataDirectory}products-${size}.jsonl`
}

/** Writes the files for the sizes in one pass, each the first lines of the largest. */
export async function writeFiles(names: Size[]): Promise<void> {
  mkdirSync(dataDirectory, { recursive: true })
  const targets = names.map((name) => ({
    limit: productCounts[name],
    // Written under a temporary name: an interrupted run leaves no short file that looks complete
    stream: createWriteStream(`${fileFor(name)}.part`),
    name,
  }))
  const largest = Math.max(...targets.map((target) => target.limit))
  let written = 0
  for (const product of generateProducts(largest)) {
    written++
    const line = JSON.stringify(product) + '\n'
    for (const { limit, stream } of targets) {
      if (written <= limit && !stream.write(line)) await once(stream, 'drain')
    }
  }
  for (const { stream, name } of targets) {
    stream.end()
    await once(stream, 'finish')
    renameSync(`${fileFor(name)}.part`, fileFor(name))
  }
}

if (import.meta.main) {
  const requested = process.argv.slice(2) as Size[]
  const names = requested.length ? requested : [...sizes]
  const unknown = names.filter((name) => !sizes.includes(name))
  if (unknown.length) {
    console.error(`Unknown size ${unknown.join(', ')}. Use ${sizes.join(', ')}.`)
    process.exit(1)
  }
  const started = performance.now()
  await writeFiles(names)
  console.log(`Wrote ${names.join(', ')} in ${Math.round((performance.now() - started) / 1000)} s`)
}
