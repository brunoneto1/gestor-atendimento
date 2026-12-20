import type { ReactNode } from 'react'

type BentoTileProps = {
  title: string
  className?: string
  order: number
  children: ReactNode
}

export default function BentoTile({
  title,
  className = '',
  order,
  children,
}: BentoTileProps) {
  return (
    <article
      className={`bento-tile ${className}`.trim()}
      style={{ animationDelay: `${order * 55}ms` }}
    >
      <h3>{title}</h3>
      {children}
    </article>
  )
}
