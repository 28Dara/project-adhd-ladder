import assert from 'node:assert/strict'
import { test } from 'node:test'
import { closeProgress } from '../dist/utils/close-progress.js'

const date = '2026-03-07'
const nextDate = '2026-03-08'
const thirdDate = '2026-03-09'

function progress({
  activities = [false, false],
  learning = [false, false],
  previousDayHadSteps = true,
} = {}) {
  function ladder(name, checks, totalSteps) {
    return Object.freeze({
      cards: Object.freeze(
        checks.map((checked, index) =>
          Object.freeze({
            _id: name + index,
            title: name + ' ' + index,
            checked,
          }),
        ),
      ),
      totalSteps,
    })
  }
  return Object.freeze({
    activeDate: date,
    activities: ladder('Activities', activities, 13),
    learning: ladder('Learning', learning, 20),
    life: Object.freeze({
      streakDays: 10,
      lastClosedTotal: 33,
      previousDayHadSteps,
    }),
  })
}

test('one or more steps extend the streak regardless of Health', () => {
  for (const level of [0, 1, 2, 3]) {
    const result = closeProgress(
      progress({ learning: [true, false] }),
      nextDate,
      new Map([[date, level]]),
    )
    assert.equal(result.life.streakDays, 11)
    assert.equal(result.life.previousDayHadSteps, true)
    assert.equal(result.life.lastClosedTotal, 34)
  }
})

test('without steps, green or yellow preserve the streak only after a day with steps', () => {
  for (const level of [2, 3]) {
    for (const previousDayHadSteps of [true, false]) {
      const result = closeProgress(
        progress({ previousDayHadSteps }),
        nextDate,
        new Map([[date, level]]),
      )
      assert.equal(result.life.streakDays, previousDayHadSteps ? 10 : 0)
      assert.equal(result.life.previousDayHadSteps, false)
    }
  }
})

test('without steps, orange or red reset the streak', () => {
  for (const level of [0, 1]) {
    const result = closeProgress(progress(), nextDate, new Map([[date, level]]))
    assert.equal(result.life.streakDays, 0)
  }
})

test('catch-up protects one empty day after steps and resets after a second', () => {
  const source = progress({ activities: [true] })
  const health = new Map([
    [date, 0],
    [nextDate, 2],
    [thirdDate, 3],
  ])
  const protectedRest = closeProgress(source, thirdDate, health)
  assert.equal(protectedRest.life.streakDays, 11)
  assert.equal(protectedRest.life.previousDayHadSteps, false)
  const consecutiveRest = closeProgress(protectedRest, '2026-03-10', health)
  assert.equal(consecutiveRest.life.streakDays, 0)
  assert.deepEqual(consecutiveRest, closeProgress(source, '2026-03-10', health))
  assert.equal(
    closeProgress(source, thirdDate, new Map([[nextDate, 1]])).life.streakDays,
    0,
  )
})

test('a week of inactivity consolidates 33 + 3 once, preserving cards and inputs', () => {
  const source = progress({ activities: [true, false], learning: [true, true] })
  const target = '2026-03-14'
  const health = new Map()
  const before = structuredClone(source)
  const result = closeProgress(source, target, health)
  assert.equal(result.activeDate, target)
  assert.equal(result.activities.totalSteps, 14)
  assert.equal(result.learning.totalSteps, 22)
  assert.deepEqual(result.life, {
    streakDays: 0,
    lastClosedTotal: 36,
    previousDayHadSteps: false,
  })
  for (const ladder of ['activities', 'learning']) {
    assert.deepEqual(
      result[ladder].cards,
      source[ladder].cards.map((card) => ({ ...card, checked: false })),
    )
  }
  assert.deepEqual(source, before)
  assert.equal(health.size, 0)
  assert.deepEqual(closeProgress(result, target, health), result)
  assert.deepEqual(closeProgress(source, date, health), source)
})

test('same-day closure does not need Health, and required levels and dates are explicit', () => {
  const source = progress()
  assert.throws(() => closeProgress(source, nextDate, new Map()), /Health/)
  assert.throws(
    () => closeProgress(source, '2026-03-06', new Map()),
    RangeError,
  )
  assert.throws(
    () => closeProgress(source, '2026-02-29', new Map()),
    RangeError,
  )
})
