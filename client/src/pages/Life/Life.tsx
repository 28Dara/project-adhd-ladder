import { Link } from 'react-router'
import LadderArtwork from '../../components/LadderArtwork/LadderArtwork'
import LadderTooltip from '../../components/LadderPopup/LadderTooltip'
import { HEALTH_STATUSES } from '../../config/healthPreview'
import { lifePreview } from '../../config/lifePreview'
import { useLadderSession } from '../../hooks/useLadderSession'
import { useRegistrationDate } from '../../hooks/useRegistrationDate'
import { getDaysInLadder } from '../../utils/dates'
import '../../styles/ladder-cards.css'
import './Life.css'

export default function Life() {
  const {
    quote,
    health,
    progress: { snapshot },
  } = useLadderSession()
  const joinedOn = useRegistrationDate()
  if (!snapshot) return null

  const quoteError = quote.notice ?? quote.readError
  const isQuoteLoading =
    quote.isSaving || (quote.value === undefined && !quote.readError)
  const healthStatus = health.value
    ? HEALTH_STATUSES[health.value.level]
    : undefined
  const daysInLadder = getDaysInLadder(joinedOn.date, snapshot.activeDate)
  const { todaySteps, totalSteps, streakDays } = snapshot.life
  const ladders = lifePreview.ladders.map((section) => {
    if ('path' in section) {
      return {
        ...section,
        tone: healthStatus?.tone,
        caption:
          healthStatus?.message ??
          (health.readError ? 'Health status unavailable' : 'Loading Health…'),
      }
    }

    const steps = snapshot[section.ladder].todaySteps
    return {
      path: `/${section.ladder}`,
      label: section.label,
      badge: steps,
      caption: `${steps} ${steps === 1 ? 'step' : 'steps'} today`,
    }
  })

  return (
    <main className="life ladder-view">
      <div className="life__layout ladder-view__layout">
        <div className="life__summary">
          <section
            className="ladder-card ladder-card--today life__today"
            aria-labelledby="life-today"
          >
            <h1 id="life-today" className="ladder-card__title">
              Your steps today
            </h1>
            <p className="ladder-card__today-count life__today-count">
              <svg aria-hidden="true" viewBox="0 0 42 65">
                <path d="M33 16 15 5M25 32H5M29 48 14 59" />
              </svg>
              <span>{todaySteps}</span>
              <svg aria-hidden="true" viewBox="0 0 42 65">
                <path d="M9 16 27 5M17 32h20M13 48l15 11" />
              </svg>
            </p>
            <p className="ladder-card__pill">
              You have a {streakDays}-day streak
            </p>
          </section>

          <section
            className="ladder-card ladder-card--total"
            aria-labelledby="life-total"
          >
            <div>
              <h2 id="life-total" className="ladder-card__title">
                Your total steps
              </h2>
              <p className="ladder-card__since">
                Since <time dateTime={joinedOn.date}>{joinedOn.label}</time>
              </p>
              <p className="ladder-card__pill">
                Days in the ladder: {daysInLadder}
              </p>
            </div>
            <p className="ladder-card__total-count">{totalSteps}</p>
          </section>
        </div>

        <div className="life__side">
          <nav aria-label="Ladders">
            <ul className="life__ladders">
              {ladders.map((ladder) => {
                const { path, label, caption } = ladder
                return (
                  <li key={path}>
                    <Link
                      className="ladder-card life__ladder ladder-tooltip__anchor"
                      to={path}
                    >
                      {'tone' in ladder ? (
                        <span
                          className={`life__ladder-badge life__health-badge${ladder.tone ? ` ladder-health-tone--${ladder.tone}` : ''}`}
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="life__ladder-badge" aria-hidden="true">
                          {ladder.badge}
                        </span>
                      )}
                      <span className="life__ladder-info">
                        <span className="life__ladder-name">{label}</span>
                        <span className="life__ladder-caption">{caption}</span>
                      </span>
                      <span className="life__ladder-arrow" aria-hidden="true">
                        →
                      </span>
                      <LadderTooltip className="life__ladder-hint">
                        {`Go to ${label}`}
                      </LadderTooltip>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <aside
            className="ladder-card life__quote"
            aria-label="Motivational quote"
            aria-live="polite"
          >
            {quote.value ? (
              <figure className="life__quote-content">
                <blockquote>
                  <p>{quote.value.text}</p>
                </blockquote>
                <figcaption>{quote.value.author}</figcaption>
              </figure>
            ) : (
              <>
                <h2 className="ladder-card__title">
                  Today's quote for you is...
                </h2>
                {quoteError && <p>{quoteError}</p>}
                <button
                  className="life__quote-reveal"
                  type="button"
                  disabled={isQuoteLoading}
                  onClick={
                    quote.readError ? quote.refresh : () => void quote.mutate()
                  }
                >
                  {isQuoteLoading
                    ? 'Loading quote...'
                    : quoteError
                      ? 'Retry'
                      : 'Click to reveal'}
                </button>
              </>
            )}
          </aside>
        </div>

        <LadderArtwork />
      </div>
    </main>
  )
}
