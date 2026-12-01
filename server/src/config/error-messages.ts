import {
  MAX_CARD_TITLE_LENGTH,
  MAX_PASSWORD_BYTES,
  MIN_PASSWORD_CHARACTERS,
} from './constants.js'

export const ERROR_MESSAGES = {
  AUTH_REQUIRED: 'Authentication required.',
  AUTH_UNAVAILABLE: 'Authentication temporarily unavailable.',
  SIGNIN_UNAVAILABLE: 'Sign-in temporarily unavailable.',
  INVALID_CREDENTIALS: 'Invalid email or password.',
  INVALID_EMAIL: 'A valid email is required.',
  INVALID_PASSWORD: `Password must have at least ${MIN_PASSWORD_CHARACTERS} characters and at most ${MAX_PASSWORD_BYTES} UTF-8 bytes.`,
  INVALID_TIME_ZONE: 'A valid time zone is required.',
  ACCOUNT_EXISTS: 'An account with this email already exists.',
  SIGNUP_RATE_LIMIT: 'Too many signup attempts. Try again later.',
  SIGNIN_RATE_LIMIT: 'Too many sign-in attempts. Try again later.',
  INVALID_DISPLAY_NAME: (maximum: number) =>
    `Display name must contain 1 to ${maximum} characters.`,
  PROFILE_FIELDS: 'Only displayName can be updated.',
  JSON_OBJECT_REQUIRED: 'A JSON object is required.',
  INVALID_JSON: 'Invalid JSON body.',
  INVALID_BODY: 'Invalid request body.',
  BODY_TOO_LARGE: 'JSON body is too large.',
  UNSUPPORTED_ENCODING: 'Unsupported JSON charset or encoding.',
  ROUTE_NOT_FOUND: 'API route not found.',
  DAY_TOKEN_REQUIRED: 'A single X-Day-Token header is required.',
  DAY_CHANGED: 'The account day has changed.',
  CARD_FIELD_ONLY: {
    title: 'Expected only the title field.',
    checked: 'Expected only the checked field.',
  },
  CARD_TITLE: `Title must contain 1 to ${MAX_CARD_TITLE_LENGTH} characters.`,
  CARD_ID: 'Invalid card identifier.',
  CARD_CHECKED: 'Checked must be a boolean.',
  CARD_LADDER: 'Invalid card ladder.',
  CARD_FORBIDDEN: 'Access to this card is forbidden.',
  CARD_NOT_FOUND: 'Card not found.',
  CARD_LIMIT_REACHED: 'A ladder can contain at most four cards.',
  LAST_CARD: 'A ladder must keep at least one card.',
  HEALTH_FIELDS: 'Expected a Health goal and a boolean checked value.',
  HEALTH_UNAVAILABLE: 'Health is temporarily unavailable.',
  CLOSURE_UNAVAILABLE: 'Progress closure is temporarily unavailable.',
  QUOTES_UNAVAILABLE: 'Daily quotes are temporarily unavailable.',
  QUOTE_PROVIDER_UNAVAILABLE: 'Quote provider is temporarily unavailable.',
  DATABASE_UNAVAILABLE: 'Database temporarily unavailable.',
  INTERNAL: 'Internal server error.',
} as const

export const PROGRESS_MISSING_MESSAGE =
  'Progress is missing for the authenticated account.'
