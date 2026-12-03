import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readAuthBody, readCredentials } from '../dist/utils/credentials.js'

const email = 'qa@example.test'

function assertInvalidPassword(operation, password, minimum) {
  assert.throws(() => readCredentials({ email, password }, operation), {
    status: 400,
    code: 'INVALID_PASSWORD',
    message: `Password must have at least ${minimum} characters and at most 72 UTF-8 bytes.`,
  })
}

test('signup requires eight characters and signin accepts six and seven', () => {
  for (const password of ['123456', '1234567']) {
    assertInvalidPassword('signup', password, 8)
    assert.deepEqual(readCredentials({ email, password }, 'signin'), {
      email,
      password,
    })
  }

  const password = ' 123456 '
  assert.deepEqual(
    readCredentials({ email: ' QA@EXAMPLE.TEST ', password }, 'signup'),
    { email, password },
  )
  assertInvalidPassword('signin', '12345', 6)
})

test('the minimum counts Unicode code points', () => {
  for (const [operation, minimum] of [
    ['signup', 8],
    ['signin', 6],
  ]) {
    assertInvalidPassword(operation, '😀'.repeat(minimum - 1), minimum)
    const password = '😀'.repeat(minimum)
    assert.equal(
      readCredentials({ email, password }, operation).password,
      password,
    )
  }
})

test('both operations accept 72 UTF-8 bytes and reject 73', () => {
  for (const [operation, minimum] of [
    ['signup', 8],
    ['signin', 6],
  ]) {
    for (const password of ['a'.repeat(72), '😀'.repeat(18)]) {
      assert.equal(
        readCredentials({ email, password }, operation).password,
        password,
      )
      assertInvalidPassword(operation, `${password}a`, minimum)
    }
  }
})

test('auth rejects malformed bodies and non-string credentials', () => {
  for (const body of [null, [], 'text', 123]) {
    assert.throws(() => readAuthBody(body), {
      status: 400,
      message: 'A JSON object is required.',
    })
  }

  for (const [operation, minimum] of [
    ['signup', 8],
    ['signin', 6],
  ]) {
    for (const value of [undefined, null, 12345678, true, [], {}]) {
      assertInvalidPassword(operation, value, minimum)
      assert.throws(
        () =>
          readCredentials({ email: value, password: '12345678' }, operation),
        { status: 400, message: 'A valid email is required.' },
      )
    }
  }
})
