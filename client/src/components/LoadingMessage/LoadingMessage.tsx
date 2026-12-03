import { useEffect, useState } from 'react'

const messages = [
  'Getting things ready…',
  'The server may be waking up…',
  'Feel like a stretch while we wait?',
  'One step at a time.',
  'Still getting things ready…',
  'Thanks for sticking around!',
  'Taking a little longer than usual…',
]

const messageDuration = 10_000

export default function LoadingMessage({ className }: { className?: string }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const started = performance.now()
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - started
      const next = Math.min(
        Math.floor(elapsed / messageDuration),
        messages.length - 1,
      )
      setIndex(next)
      if (next === messages.length - 1) window.clearInterval(timer)
    }, messageDuration)

    return () => window.clearInterval(timer)
  }, [])

  return <p className={className}>{messages[index]}</p>
}
