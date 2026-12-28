/** A product as Typesense stores it, which scripts/generate-products.ts writes. */
export interface Product {
  id: string
  name: string
  description: string
  brand: string
  department: string
  category: string
  color: string
  material: string
  seller: string
  seller_city: string
  /** In RSD. */
  price: number
  /** The price before a sale, in RSD. */
  old_price?: number
  on_sale: boolean
  /** From 2.5 to 5, in steps of 0.1. */
  rating: number
  review_count: number
  in_stock: boolean
  free_delivery: boolean
  /** How much people look at the product, 0 to 100,000: the collection's default order. */
  popularity: number
  /** When the product was added, in Unix seconds. */
  created_at: number
}

/** What a product card shows. */
export type ProductHit = Pick<
  Product,
  | 'id'
  | 'name'
  | 'brand'
  | 'department'
  | 'category'
  | 'color'
  | 'price'
  | 'old_price'
  | 'rating'
  | 'review_count'
  | 'seller'
  | 'seller_city'
  | 'in_stock'
  | 'free_delivery'
>
