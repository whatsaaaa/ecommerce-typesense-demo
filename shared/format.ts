import { maxPage, perPage, type SearchState } from './search.ts'

const number = new Intl.NumberFormat('en')

export function formatNumber(value: number): string {
  return number.format(value)
}

/** A price in RSD, such as "12,869 RSD". */
export function formatPrice(price: number): string {
  return `${number.format(price)} RSD`
}

/** The percentage a sale takes off the old price, whole, or none when there is no sale. */
export function discountPercent(price: number, oldPrice: number | undefined): number {
  if (!oldPrice || oldPrice <= price) return 0
  return Math.round((1 - price / oldPrice) * 100)
}

/** The pages the page offers for a number of products: it stops at maxPage. */
export function pageCount(found: number): number {
  return Math.min(Math.ceil(found / perPage), maxPage)
}

/** The line over the results, such as "4,545 of 1,000,000 products · 38 ms". */
export function resultLine(found: number, outOf: number, searchTimeMs: number): string {
  return `${formatNumber(found)} of ${formatNumber(outOf)} ${outOf === 1 ? 'product' : 'products'} · ${searchTimeMs} ms`
}

/** The list with a value added, or taken out when it is in it. */
export function toggled<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

/** A collapsed facet list: the first `shown` rows, and every chosen row below them, in order. */
export function collapsedRows<T extends { value: string }>(
  rows: readonly T[],
  chosen: readonly string[],
  shown: number,
): T[] {
  return rows.filter((row, index) => index < shown || chosen.includes(row.value))
}

/** How many filters are on: every chosen value, rating and switch counts one. */
export function activeFilterCount(state: SearchState): number {
  return (
    state.category.length +
    state.brand.length +
    state.color.length +
    state.price.length +
    (state.rating ? 1 : 0) +
    Number(state.in_stock) +
    Number(state.on_sale) +
    Number(state.free_delivery)
  )
}
