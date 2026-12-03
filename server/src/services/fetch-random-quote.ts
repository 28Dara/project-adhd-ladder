import {
  maxQuoteAuthorLength,
  maxQuoteTextLength,
} from '../models/daily-quote.js'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import { HttpError } from '../utils/errors.js'

const quoteUrl = 'https://dummyjson.com/quotes/random'
const maxResponseBytes = 16_384

export async function fetchRandomQuote() {
  try {
    const response = await fetch(quoteUrl, {
      signal: AbortSignal.timeout(5_000),
      redirect: 'error',
      credentials: 'omit',
    })
    if (!response.ok || !response.body) {
      await response.body?.cancel()
      throw new Error('Quote response unavailable.')
    }

    const chunks: Uint8Array[] = []
    let size = 0
    for await (const chunk of response.body) {
      size += chunk.byteLength
      if (size > maxResponseBytes) throw new Error('Quote response too large.')
      chunks.push(chunk)
    }

    const data: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'))
    if (
      typeof data !== 'object' ||
      data === null ||
      !('id' in data) ||
      typeof data.id !== 'number' ||
      !Number.isSafeInteger(data.id) ||
      data.id < 1 ||
      !('quote' in data) ||
      typeof data.quote !== 'string' ||
      !('author' in data) ||
      typeof data.author !== 'string'
    )
      throw new Error('Invalid quote data.')

    const text = data.quote.trim()
    const author = data.author.trim()
    if (
      !text ||
      text.length > maxQuoteTextLength ||
      !author ||
      author.length > maxQuoteAuthorLength
    ) {
      throw new Error('Invalid quote content.')
    }
    return { providerId: data.id, text, author }
  } catch {
    throw new HttpError(502, ERROR_MESSAGES.QUOTE_PROVIDER_UNAVAILABLE)
  }
}
