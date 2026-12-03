const MINUTE_MS = 60_000

export const SIGNUP_ATTEMPT_LIMIT = 15
export const SIGNUP_WINDOW_MS = 60 * MINUTE_MS
export const SIGNIN_ATTEMPT_LIMIT = 10
export const SIGNIN_WINDOW_MS = 15 * MINUTE_MS
export const JSON_BODY_LIMIT = '16kb'

export const JWT_ALGORITHM = 'HS256'
export const JWT_EXPIRY = '7d'
export const BCRYPT_COST = 10
export const MIN_PASSWORD_CHARACTERS = { signup: 8, signin: 6 } as const
export const MAX_PASSWORD_BYTES = 72

export const MIN_LADDER_CARDS = 1
export const MAX_LADDER_CARDS = 4
export const MAX_CARD_TITLE_LENGTH = 20
export const MAX_PROGRESS_TRANSACTION_ATTEMPTS = 5
