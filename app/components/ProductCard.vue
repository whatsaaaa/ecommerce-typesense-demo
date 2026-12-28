<script setup lang="ts">
import type { ProductHit } from '#shared/product'
import { discountPercent, formatNumber, formatPrice } from '#shared/format'
import { categoryIcons, fallbackIcon } from '~/utils/category-icons'

const props = defineProps<{ product: ProductHit }>()

const discount = computed(() => discountPercent(props.product.price, props.product.old_price))
</script>

<template>
  <UCard as="article" :aria-labelledby="`product-${product.id}`" class="product">
    <div class="product-top">
      <span class="product-icon" aria-hidden="true">
        <UIcon :name="categoryIcons[product.category] ?? fallbackIcon" class="size-7" />
      </span>
      <div class="min-w-0">
        <p class="font-mono text-caption text-text-secondary">{{ product.brand }}</p>
        <p class="text-caption text-text-secondary">{{ product.category }}</p>
      </div>
    </div>

    <h3 :id="`product-${product.id}`" class="product-name mt-3 text-body-sm font-semibold">
      {{ product.name }}
    </h3>

    <p class="mt-2 flex items-center gap-1 text-body-sm">
      <UIcon name="i-lucide-star" class="size-4" aria-hidden="true" />
      <span class="font-mono">{{ product.rating.toFixed(1) }}</span>
      <span class="text-text-secondary">({{ formatNumber(product.review_count) }} reviews)</span>
    </p>

    <p class="mt-3 flex flex-wrap items-baseline gap-x-2">
      <span class="font-mono text-label font-semibold">{{ formatPrice(product.price) }}</span>
      <template v-if="discount">
        <s class="font-mono text-caption text-text-secondary">
          <span class="ws-visually-hidden">Was </span>{{ formatPrice(product.old_price!) }}
        </s>
        <UBadge color="neutral" variant="outline" :label="`-${discount}%`" />
      </template>
    </p>

    <p class="mt-2 flex flex-wrap gap-x-3 text-caption text-text-secondary">
      <span>{{ product.in_stock ? 'In stock' : 'Out of stock' }}</span>
      <span v-if="product.free_delivery">Free delivery</span>
    </p>

    <p class="mt-2 text-caption text-text-secondary">
      {{ product.seller }}, {{ product.seller_city }}
    </p>
  </UCard>
</template>

<style scoped>
.product-top {
  display: flex;
  align-items: center;
  gap: var(--ws-space-12);
}

.product-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 3rem;
  height: 3rem;
  border: var(--ws-border-width-thin) solid var(--ws-color-field-border);
  border-radius: var(--ws-radius-md);
}

/* Two lines, so the cards of a row stay as tall as each other */
.product-name {
  display: -webkit-box;
  min-height: 2lh;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
</style>
