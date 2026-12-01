import { Types } from 'mongoose'
import { MAX_CARD_TITLE_LENGTH } from '../config/constants.js'
import { ERROR_MESSAGES } from '../config/error-messages.js'
import type { AuthenticatedHandler } from '../middleware/require-auth.js'
import {
  mutateProgressCard,
  type CardMutation,
} from '../services/mutate-progress-card.js'
import { normalizeCardTitle } from '../utils/card-title.js'
import { readAuthBody } from '../utils/credentials.js'
import { readDayToken } from '../utils/day-token.js'
import { HttpError } from '../utils/errors.js'

function readCardField(body: unknown, field: 'title' | 'checked'): unknown {
  const fields = readAuthBody(body)
  if (Object.keys(fields).length !== 1 || !Object.hasOwn(fields, field)) {
    throw new HttpError(400, ERROR_MESSAGES.CARD_FIELD_ONLY[field])
  }
  return fields[field]
}

function readTitle(body: unknown): string {
  const value = readCardField(body, 'title')
  const title = typeof value === 'string' ? normalizeCardTitle(value) : ''
  if (!title || title.length > MAX_CARD_TITLE_LENGTH) {
    throw new HttpError(400, ERROR_MESSAGES.CARD_TITLE)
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
    throw new HttpError(400, ERROR_MESSAGES.CARD_ID)
  }
  const cardId = new Types.ObjectId(id)
  if (kind === 'rename') return { kind, id: cardId, title: readTitle(body) }
  if (kind === 'delete') return { kind, id: cardId }

  const checked = readCardField(body, 'checked')
  if (typeof checked !== 'boolean') {
    throw new HttpError(400, ERROR_MESSAGES.CARD_CHECKED)
  }
  return { kind, id: cardId, checked }
}

export function cardMutationHandler(
  kind: CardMutation['kind'],
): AuthenticatedHandler {
  return async (request, response) => {
    const { ladder, id } = request.params
    if (ladder !== 'activities' && ladder !== 'learning') {
      throw new HttpError(400, ERROR_MESSAGES.CARD_LADDER)
    }

    const token = readDayToken(request.headersDistinct['x-day-token'])

    const mutation = readMutation(kind, id, request.body)
    const snapshot = await mutateProgressCard(
      response.locals.currentUser,
      ladder,
      token,
      mutation,
    )
    response.status(kind === 'create' ? 201 : 200).json(snapshot)
  }
}
