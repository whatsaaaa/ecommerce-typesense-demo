import type { CollectionCreateSchema } from 'typesense/lib/Typesense/Collections.js'
import type { Size } from '../shared/search.ts'

export function collectionName(size: Size): string {
  return `products_${size}`
}

/** One collection a size. Every field a filter, facet or sort uses is indexed; text is searched. */
export function collectionSchema(size: Size): CollectionCreateSchema {
  return {
    name: collectionName(size),
    default_sorting_field: 'popularity',
    fields: [
      { name: 'name', type: 'string' },
      { name: 'description', type: 'string' },
      { name: 'brand', type: 'string', facet: true },
      { name: 'department', type: 'string', facet: true },
      { name: 'category', type: 'string', facet: true },
      { name: 'color', type: 'string', facet: true },
      { name: 'material', type: 'string', facet: true },
      { name: 'seller', type: 'string', facet: true },
      { name: 'seller_city', type: 'string', facet: true },
      { name: 'price', type: 'int32', facet: true },
      // Only a card shows it, so it takes no index
      { name: 'old_price', type: 'int32', optional: true, index: false },
      { name: 'on_sale', type: 'bool', facet: true },
      { name: 'in_stock', type: 'bool', facet: true },
      { name: 'free_delivery', type: 'bool', facet: true },
      { name: 'rating', type: 'float', facet: true },
      { name: 'review_count', type: 'int32' },
      { name: 'popularity', type: 'int32' },
      { name: 'created_at', type: 'int64' },
    ],
  }
}
