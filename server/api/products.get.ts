import { Errors } from 'typesense'
import { parseState, type ProductsResult } from '../../shared/search.ts'
import { SearchError, searchProducts } from '../../typesense/search.ts'

/**
 * Searches the products for the state in the URL's query with one multi search. The page asks
 * here, so the Typesense key stays on the server.
 */
export default defineEventHandler(async (event): Promise<ProductsResult> => {
  const state = parseState(getQuery(event))
  try {
    return await searchProducts(useTypesense(), state)
  } catch (error) {
    if (error instanceof SearchError && error.code === 404) {
      throw createError({
        statusCode: 503,
        statusMessage: `Typesense has no ${state.size} products yet. Run pnpm seed ${state.size}.`,
      })
    }
    if (error instanceof Errors.RequestUnauthorized) {
      throw createError({
        statusCode: 503,
        statusMessage: 'Typesense does not accept the API key in .env.',
      })
    }
    if (error instanceof SearchError) {
      console.error(error)
      throw createError({ statusCode: 502, statusMessage: 'Typesense could not run the search.' })
    }
    console.error(error)
    throw createError({
      statusCode: 503,
      statusMessage: 'Typesense does not answer. Is it running?',
    })
  }
})
