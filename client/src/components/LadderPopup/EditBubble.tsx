import { useId, type FormEvent } from 'react'
import LadderPopup, { type LadderPopupProps } from './LadderPopup'

interface EditBubbleProps extends LadderPopupProps {
  label: string
  placeholder: string
  maxLength?: number
  draft: string
  onDraftChange: (draft: string) => void
  onSubmit: (value: string) => void
  onCancel: () => void
  isSubmitting?: boolean
  error?: string | null
}

export default function EditBubble({
  label,
  placeholder,
  maxLength,
  draft,
  onDraftChange,
  onSubmit,
  onCancel,
  isSubmitting = false,
  error,
  trigger,
  ...popupProps
}: EditBubbleProps) {
  const inputId = useId()
  const labelId = useId()
  const value = draft.trim()
  const canSubmit =
    !isSubmitting &&
    Boolean(value) &&
    (maxLength === undefined || draft.length <= maxLength)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (canSubmit) {
      onSubmit(value)
      trigger.current?.focus()
    }
  }

  return (
    <LadderPopup trigger={trigger} {...popupProps}>
      <form
        className="ladder-popup__form"
        aria-labelledby={labelId}
        onSubmit={handleSubmit}
      >
        <label id={labelId} htmlFor={inputId}>
          {label}
        </label>
        <input
          id={inputId}
          type="text"
          placeholder={placeholder}
          maxLength={maxLength}
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          required
          disabled={isSubmitting}
          data-popup-focus
        />
        {error && <p role="alert">{error}</p>}
        <div className="ladder-popup__actions">
          <button
            type="submit"
            className="ladder-popup__primary"
            disabled={!canSubmit}
          >
            {isSubmitting ? 'Saving…' : 'Submit'}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              onCancel()
              trigger.current?.focus()
            }}
          >
            Cancel
          </button>
        </div>
      </form>
    </LadderPopup>
  )
}
