# ecommerce-typesense-demo

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)

A one-page Nuxt demo of [Typesense](https://github.com/typesense/typesense) searching, sorting and filtering up to one million generated products.

## What it shows

One page lists products and lets you search them as you type, filter them and sort them. A switch above the results moves the same search between three collections of 100,000, 500,000 and 1,000,000 products, so you can see how Typesense's answer time grows with the data.

- **Search** looks at the product name, brand, category and description, tolerates typos (`laptp` finds laptops) and ranks name matches first.
- **Filters** are on the left, in a slideover on a phone: in stock, on sale, free delivery, category, price range, rating, brand and color. Each list shows how many products it holds in the current search, and a list you have chosen from keeps counting without its own filter, so you can add a second brand or color.
- **Sorts** are best match (with a query), most popular, price low to high and high to low, best rated, most reviewed and newest.
- **Result line**, such as `4,545 of 1,000,000 products · 38 ms`, shows Typesense's own search time.
- **The URL holds the state**: query, size, filters, sort and page. A reload or a shared link shows the same results, and the first page renders on the server.

The products are generated, with English names, invented brands, prices in RSD and sellers named after common Serbian surnames in Serbian cities. A card shows its category's icon instead of a photo. The page stops at page 200 of 24 products, because a deeper page costs Typesense more.

## How it works

1. `scripts/generate-products.ts` draws products from a seeded generator (mulberry32). It writes the 1m file, and the 100k and 500k files are its first lines, so product 42 is the same product in every size. The files are git-ignored: every machine generates the same ones.
2. `pnpm seed` creates one collection a size (`products_100k`, `products_500k`, `products_1m`) and imports each file in batches of 20,000 lines.
3. The page asks the Nuxt server route `GET /api/products` with the URL's query. The route turns it into one Typesense multi search: the main search returns the 24 products with counts for the facets nobody chose, and each chosen multi-select facet has one more search without its own filter. The Typesense key stays on the server.

| File                           | What it is                                                                        |
| ------------------------------ | --------------------------------------------------------------------------------- |
| `shared/search.ts`             | The search state, and how the URL's query becomes it and back                     |
| `typesense/search.ts`          | The state as a multi search, and the answers as the page's result                 |
| `typesense/collection.ts`      | The collection's schema                                                           |
| `server/api/products.get.ts`   | The route, with its errors: Typesense not running, a size not seeded, a wrong key |
| `scripts/generate-products.ts` | The generator                                                                     |

## Measured numbers

Measured on a 2020 MacBook Pro with an Intel Core i5 (8 threads, 16 GB) and Docker with 7.8 GB, with Typesense 30.2 in Docker and other programs running. Search times are Typesense's `search_time_ms` for the page's main search, the median of six runs; the filter case has three searches, so its route round trip is longer.

|                                                                    | 100k  | 500k   | 1m     |
| ------------------------------------------------------------------ | ----- | ------ | ------ |
| File                                                               | 50 MB | 251 MB | 502 MB |
| Generate all three files                                           | 12 s  |        |        |
| Import into Typesense                                              | 12 s  | 61 s   | 110 s  |
| Browse, most popular                                               | 31 ms | 168 ms | 387 ms |
| Text: `wireless headphones`                                        | 5 ms  | 16 ms  | 33 ms  |
| Typo: `laptp`                                                      | 8 ms  | 38 ms  | 70 ms  |
| Text, grey or beige `sofa`, best rated                             | 5 ms  | 14 ms  | 18 ms  |
| Browse, price low to high                                          | 34 ms | 209 ms | 498 ms |
| Browse, newest                                                     | 26 ms | 204 ms | 551 ms |
| Two categories, price range, 4+ stars, in stock, price low to high | 20 ms | 84 ms  | 153 ms |
| The same, whole route round trip                                   | 72 ms | 237 ms | 416 ms |
| Page 200, price low to high                                        | 52 ms | 240 ms | 539 ms |

Seeding all three sizes took 3 min 20 s. Typesense used 1.24 GiB of memory with all three loaded, and its Docker volume holds 2.5 GB. The numbers change from run to run with the machine's load: an earlier run on the same machine, with price counted by Typesense's default strategy, measured 87 ms for the 1m browse; that strategy returned one price range with a third of its count, so the page counts prices exhaustively.

Searches that sort or count every product, such as browsing everything, cost the most at 1m, where the exact price counts alone take about 360 ms. A search that names words stays under 100 ms.

## Run it locally

You need [Docker](https://docs.docker.com/get-docker/) with at least 1.5 GB of memory, 2.5 GB of free disk for Typesense and 0.8 GB more for the product files, Node.js (22.18 or later on 22, or 24.12 or later) and [pnpm](https://pnpm.io/installation).

1. Copy `.env.example` to `.env` and fill in any long random string as `TYPESENSE_API_KEY`. `.env` stays out of git.
2. Start Typesense, which `docker-compose.yml` pins to 30.2:

   ```sh
   docker compose up -d
   ```

3. Install the dependencies, then generate the products and import them:

   ```sh
   pnpm install
   pnpm seed
   ```

   This takes about three minutes. `pnpm seed 100k` loads only the sizes you name; the page shows an error for a size that is not loaded.

4. Start the page and open <http://localhost:3000>:

   ```sh
   pnpm dev
   ```

`docker compose down -v` stops Typesense and deletes the products.

## Commands

| Command                          | What it does                                    |
| -------------------------------- | ----------------------------------------------- |
| `pnpm dev`                       | Runs the page                                   |
| `pnpm build`                     | Builds it for production                        |
| `pnpm seed [sizes]`              | Generates the missing files, then imports them  |
| `pnpm generate:products [sizes]` | Writes the product files only                   |
| `pnpm test`                      | Runs the unit tests                             |
| `pnpm lint`                      | Lints with oxlint, ESLint and stylelint         |
| `pnpm format:check`              | Checks the format with oxfmt                    |
| `pnpm type-check`                | Type-checks the page, the scripts and the tests |

## License

[MIT](./LICENSE)
