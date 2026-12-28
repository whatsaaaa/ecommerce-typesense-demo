// A million generated products have no photos, so a card shows its category's icon (the plan's
// "category icons instead of photos"): no category may show a blank.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { departments } from '../shared/catalog.ts'
import { categoryIcons } from '../app/utils/category-icons.ts'

const lucide = JSON.parse(
  readFileSync(new URL('../node_modules/@iconify-json/lucide/icons.json', import.meta.url), 'utf8'),
) as { icons: Record<string, unknown>; aliases?: Record<string, unknown> }

test('every category has an icon', () => {
  const categories = Object.values(departments).flatMap((spec) => Object.keys(spec.categories))
  assert.deepEqual(
    categories.filter((category) => !(category in categoryIcons)),
    [],
  )
})

test('every icon is one lucide has', () => {
  for (const [category, icon] of Object.entries(categoryIcons)) {
    const name = icon.replace('i-lucide-', '')
    assert.ok(name in lucide.icons || name in (lucide.aliases ?? {}), `${category}: ${icon}`)
  }
})
