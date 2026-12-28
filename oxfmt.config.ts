import { defineConfig } from 'oxfmt'
import whatsaaaa from '@whatsaaaa/format-config/oxfmt'

export default defineConfig({
  ...whatsaaaa,
  // The products are generated: scripts/generate-products.ts writes them
  ignorePatterns: ['pnpm-lock.yaml', 'data/*.jsonl'],
})
