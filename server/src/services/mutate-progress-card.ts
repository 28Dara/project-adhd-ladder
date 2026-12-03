import { Types } from 'mongoose'
import { MAX_LADDER_CARDS, MIN_LADDER_CARDS } from '../config/constants.js'
import {
  ERROR_MESSAGES,
  PROGRESS_MISSING_MESSAGE,
} from '../config/error-messages.js'
import { Progress } from '../models/progress.js'
import { databaseAccountDate } from '../utils/account-date.js'
import { dayChangedError } from '../utils/day-token.js'
import { HttpError } from '../utils/errors.js'
import { toProgressSnapshot } from '../utils/progress-snapshot.js'
import { ensureCurrentProgress } from './ensure-current-progress.js'

export type CardLadder = 'activities' | 'learning'

export type CardMutation =
  | { kind: 'create'; title: string }
  | { kind: 'rename'; id: Types.ObjectId; title: string }
  | { kind: 'check'; id: Types.ObjectId; checked: boolean }
  | { kind: 'delete'; id: Types.ObjectId }

type CardChange =
  | (Extract<CardMutation, { kind: 'create' }> & { id: Types.ObjectId })
  | Exclude<CardMutation, { kind: 'create' }>

function updatedCards(cards: string, change: CardChange) {
  if (change.kind === 'create') {
    const card = { _id: change.id, title: change.title, checked: false }
    return {
      $cond: [
        { $lt: [{ $size: cards }, MAX_LADDER_CARDS] },
        { $concatArrays: [cards, { $literal: [card] }] },
        cards,
      ],
    }
  }

  const isTarget = { $eq: ['$$card._id', change.id] }
  if (change.kind === 'delete') {
    return {
      $cond: [
        { $gt: [{ $size: cards }, MIN_LADDER_CARDS] },
        { $filter: { input: cards, as: 'card', cond: { $not: [isTarget] } } },
        cards,
      ],
    }
  }

  const fields =
    change.kind === 'rename'
      ? { title: change.title, checked: false }
      : { checked: change.checked }
  const differs =
    change.kind === 'rename'
      ? { $ne: ['$$card.title', { $literal: change.title }] }
      : { $ne: ['$$card.checked', change.checked] }

  return {
    $map: {
      input: cards,
      as: 'card',
      in: {
        $cond: [
          { $and: [isTarget, differs] },
          { $mergeObjects: ['$$card', { $literal: fields }] },
          '$$card',
        ],
      },
    },
  }
}

async function explainUnmatchedWrite(
  owner: Types.ObjectId,
  ladder: CardLadder,
  change: CardChange,
): Promise<never> {
  if (change.kind === 'create') {
    if (!(await Progress.exists({ owner }))) {
      throw new Error(PROGRESS_MISSING_MESSAGE)
    }
  } else {
    // Both indexed paths are needed to distinguish a missing card from a foreign card.
    const cardOwner = await Progress.findOne({
      $or: [
        { 'activities.cards._id': change.id },
        { 'learning.cards._id': change.id },
      ],
    })
      .select('owner activities.cards._id learning.cards._id -_id')
      .lean()
    if (cardOwner && !cardOwner.owner.equals(owner)) {
      throw new HttpError(403, ERROR_MESSAGES.CARD_FORBIDDEN)
    }
    if (!cardOwner?.[ladder].cards.some((card) => card._id.equals(change.id))) {
      throw new HttpError(404, ERROR_MESSAGES.CARD_NOT_FOUND)
    }
  }

  throw dayChangedError()
}

export async function mutateProgressCard(
  account: Parameters<typeof ensureCurrentProgress>[0],
  ladder: CardLadder,
  dayToken: string,
  mutation: CardMutation,
) {
  const current = await ensureCurrentProgress(account)
  const owner = current.owner
  const change: CardChange =
    mutation.kind === 'create'
      ? { ...mutation, id: new Types.ObjectId() }
      : mutation
  const path = `${ladder}.cards`
  const cards = `$${path}`
  const nextCards = updatedCards(cards, change)

  const progress = await Progress.findOneAndUpdate(
    {
      owner,
      dayToken,
      ...(change.kind === 'create' ? {} : { [`${path}._id`]: change.id }),
      $expr: {
        $eq: ['$activeDate', databaseAccountDate(account.timeZone)],
      },
    },
    [
      {
        $set: {
          [path]: nextCards,
          revision: {
            $cond: [
              { $ne: [cards, nextCards] },
              { $add: ['$revision', 1] },
              '$revision',
            ],
          },
        },
      },
    ],
    {
      returnDocument: 'after',
      updatePipeline: true,
      collation: { locale: 'simple' },
    },
  ).lean()

  if (!progress) return explainUnmatchedWrite(owner, ladder, change)

  // The returned document is the result of this atomic operation, including no-ops.
  if (change.kind === 'create' || change.kind === 'delete') {
    const cardExists = progress[ladder].cards.some((card) =>
      card._id.equals(change.id),
    )
    if (change.kind === 'create' && !cardExists) {
      throw new HttpError(409, ERROR_MESSAGES.CARD_LIMIT_REACHED)
    }
    if (change.kind === 'delete' && cardExists) {
      throw new HttpError(409, ERROR_MESSAGES.LAST_CARD)
    }
  }

  return toProgressSnapshot(progress)
}
