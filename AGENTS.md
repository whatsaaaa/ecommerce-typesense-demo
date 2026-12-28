# ecommerce-typesense-demo

A one-page Nuxt demo that searches, sorts and filters up to one million generated products in Typesense

This file is for coding agents. `CLAUDE.md` imports it.

## House rules

- Never use the em dash. Use a plain dash (-) instead.
- Never edit a generated file by hand: `pnpm-lock.yaml`, `data/*.jsonl` and anything else a tool writes. Change its source and run the tool instead.
- Commits are signed. No commit or pull request carries an AI or agent attribution line.
- Write English. Serbian appears only in sample names and places, with Serbia as the example country and prices in RSD.

## This project

- The app only demonstrates Typesense search over a large catalog: keep the code as simple as the demonstration allows, and add nothing the demo does not show. No LLM, no product photos, no cart.
- `scripts/generate-products.ts` is seeded and deterministic: product N is the same in every size, and the 100k and 500k files are the first lines of the 1m file. Changing what it draws changes every product, so change it only on purpose and update the README's numbers.
- `shared/search.ts` is the one place that turns the URL's query into a search state and back. `typesense/search.ts` turns a state into one multi search. `server/api/products.get.ts` is the only code that reaches Typesense from the app, so the key stays on the server.
- There is no CI: `.no-mistakes.yaml` says `no_ci: true`. The checks are `pnpm lint`, `pnpm format:check`, `pnpm type-check`, `pnpm build` and `pnpm test`.
- `docker-compose.yml` pins Typesense. Bump it on purpose and re-measure the README's numbers.
