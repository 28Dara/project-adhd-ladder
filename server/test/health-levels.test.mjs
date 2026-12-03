import assert from 'node:assert/strict'
import { test } from 'node:test'
import { healthLevels } from '../dist/services/health-history.js'

const registration = '2028-02-27'
const interaction = '2028-02-28'
const leapDay = '2028-02-29'
const allChecked = {
  date: interaction,
  nutrition: true,
  sleep: true,
  movement: true,
}
const noneChecked = {
  date: leapDay,
  nutrition: false,
  sleep: false,
  movement: false,
}

test('an interaction sets the level from zero to three completed goals', () => {
  const cases = [
    [{ ...noneChecked, date: interaction }, 0],
    [{ ...noneChecked, date: interaction, movement: true }, 1],
    [{ ...allChecked, sleep: false }, 2],
    [allChecked, 3],
  ]
  for (const [record, expected] of cases) {
    assert.equal(
      healthLevels([record], registration).get(interaction),
      expected,
    )
  }
})

test('without records, Health starts yellow and reaches red after two days', () => {
  const levels = healthLevels([], registration)
  assert.equal(levels.get(registration), 2)
  assert.equal(levels.get(interaction), 1)
  assert.equal(levels.get(leapDay), 0)
  assert.equal(levels.get('2028-04-01'), 0)
})

test('Health drops one level per inactive calendar day and stays red', () => {
  const levels = healthLevels([allChecked], registration)
  assert.equal(levels.get(leapDay), 2)
  assert.equal(levels.get('2028-03-01'), 1)
  assert.equal(levels.get('2028-03-02'), 0)
  assert.equal(levels.get('2028-04-01'), 0)
})

test('an explicitly unchecked day overrides the previous level immediately', () => {
  const levels = healthLevels([noneChecked, allChecked], registration)
  assert.equal(levels.get(leapDay), 0)
  assert.equal(levels.get('2028-03-01'), 0)
})

test('later interactions do not affect earlier days', () => {
  const levels = healthLevels([noneChecked, allChecked], registration)
  assert.equal(levels.get(registration), 2)
  assert.equal(levels.get(interaction), 3)
})
