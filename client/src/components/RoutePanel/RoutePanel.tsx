import { useId, type ReactNode } from 'react'
import LoadingMessage from '../LoadingMessage/LoadingMessage'
import './RoutePanel.css'

export default function RoutePanel({
  title,
  busy = false,
  progressive = false,
  children,
}: {
  title: string
  busy?: boolean
  progressive?: boolean
  children?: ReactNode
}) {
  const titleId = useId()

  return (
    <main className="route-panel">
      <section className="route-panel__card" aria-labelledby={titleId}>
        <h1 id={titleId}>
          {busy && !progressive ? <span role="status">{title}</span> : title}
        </h1>
        {progressive && <div role="status">{busy && <LoadingMessage />}</div>}
        {children}
      </section>
    </main>
  )
}
