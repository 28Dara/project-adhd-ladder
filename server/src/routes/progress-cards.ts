import { Types } from 'mongoose'
import type { AuthenticatedHandler } from '../middleware/require-auth.js'
import {
  mutateProgressCard,
  type CardMutation,
} from '../services/mutate-progress-card.js'
import { maxCardTitleLength, normalizeCardTitle } from '../utils/card-title.js'
import { readAuthBody } from '../utils/credentials.js'
import { HttpError } from '../utils/errors.js'

function readCardField(body: unknown, field: 'title' | 'checked'): unknown {
  const fields = readAuthBody(body)
  if (Object.keys(fields).length !== 1 || !Object.hasOwn(fields, field)) {
    throw new HttpError(400, `Expected only the ${field} field.`)
  }
  return fields[field]
}

function readTitle(body: unknown): string {
  const value = readCardField(body, 'title')
  const title = typeof value === 'string' ? normalizeCardTitle(value) : ''
  if (!title || title.length > maxCardTitleLength) {
    throw new HttpError(
      400,
      `Title must contain 1 to ${maxCardTitleLength} characters.`,
    )
  }
  return title
}

function readMutation(
  kind: CardMutation['kind'],
  id: string | undefined,
  body: unknown,
): CardMutation {
  if (kind === 'create') return { kind, title: readTitle(body) }

  if (!id || !/^[a-f0-9]{24}$/iu.test(id)) {
    throw new HttpError(400, 'Invalid card identifier.')
  }
  const cardId = new Types.ObjectId(id)
  if (kind === 'rename') return { kind, id: cardId, title: readTitle(body) }
  if (kind === 'delete') return { kind, id: cardId }

  const checked = readCardField(body, 'checked')
  if (typeof checked !== 'boolean') {
    throw new HttpError(400, 'Checked must be a boolean.')
  }
  return { kind, id: cardId, checked }
}

export function cardMutationHandler(
  kind: CardMutation['kind'],
): AuthenticatedHandler {
  return async (request, response) => {
    const { ladder, id } = request.params
    if (ladder !== 'activities' && ladder !== 'learning') {
      throw new HttpError(400, 'Invalid card ladder.')
    }

    const tokens = request.headersDistinct['x-day-token']
    if (tokens?.length !== 1 || !tokens[0].trim()) {
      throw new HttpError(400, 'A single X-Day-Token header is required.')
    }

    const mutation = readMutation(kind, id, request.body)
    const snapshot = await mutateProgressCard(
      response.locals.currentUser,
      ladder,
      tokens[0],
      mutation,
    )
    response.status(kind === 'create' ? 201 : 200).json(snapshot)
  }
}
