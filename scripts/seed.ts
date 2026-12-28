/**
 * Sets Typesense up for the demo: generates the product files that are missing, then creates the
 * collection of each size afresh and imports its file.
 *
 *   pnpm seed          all three sizes
 *   pnpm seed 100k 1m  only the sizes named
 */
import { createReadStream, existsSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { Errors } from 'typesense'
import { sizes, type Size } from '../shared/search.ts'
import { collectionName, collectionSchema } from '../typesense/collection.ts'
import { clientFromEnv } from './env.ts'
import { fileFor, writeFiles } from './generate-products.ts'

const batchSize = 20_000

const requested = process.argv.slice(2) as Size[]
const chosen = requested.length ? requested : [...sizes]
const unknown = chosen.filter((name) => !sizes.includes(name))
if (unknown.length) {
  console.error(`Unknown size ${unknown.join(', ')}. Use ${sizes.join(', ')}.`)
  process.exit(1)
}

const client = clientFromEnv()
try {
  await client.health.retrieve()
} catch {
  console.error('Typesense does not answer. Start it with: docker compose up -d')
  process.exit(1)
}

const missing = chosen.filter((name) => !existsSync(fileFor(name)))
if (missing.length) {
  console.log(`Generating ${missing.join(', ')}`)
  await writeFiles(missing)
}

async function importSize(size: Size) {
  const name = collectionName(size)
  try {
    await client.collections(name).delete()
  } catch (error) {
    if (!(error instanceof Errors.ObjectNotFound)) throw error
  }
  await client.collections().create(collectionSchema(size))

  const started = performance.now()
  let imported = 0
  let batch: string[] = []
  const flush = async () => {
    // Given a string, the client answers with Typesense's text: one JSON result a line
    const response = await client
      .collections(name)
      .documents()
      .import(batch.join('\n'), { action: 'create' })
    const failed = response
      .split('\n')
      .map((line) => JSON.parse(line) as { success: boolean })
      .filter((result) => !result.success)
    if (failed.length) {
      console.error(`${failed.length} products were not imported:`, failed.slice(0, 3))
      process.exit(1)
    }
    imported += batch.length
    batch = []
    const seconds = Math.round((performance.now() - started) / 1000)
    process.stdout.write(`\r${name}: ${imported.toLocaleString('en')} products, ${seconds} s`)
  }

  for await (const line of createInterface({ input: createReadStream(fileFor(size)) })) {
    batch.push(line)
    if (batch.length === batchSize) await flush()
  }
  if (batch.length) await flush()
  process.stdout.write('\n')
}

for (const size of chosen) await importSize(size)
