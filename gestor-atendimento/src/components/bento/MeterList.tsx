export type MeterItem = {
  label: string
  count: number
  percent: number
  detail: string
}

type MeterListProps = {
  items: MeterItem[]
  ariaLabel: string
  emptyLabel?: string
}

export default function MeterList({
  items,
  ariaLabel,
  emptyLabel = 'Sem dados no período',
}: MeterListProps) {
  if (items.length === 0) {
    return (
      <div
        aria-label={`${ariaLabel} Sem dados no período.`}
        className="bento-chart-empty"
        role="img"
      >
        {emptyLabel}
      </div>
    )
  }

  return (
    <div aria-label={ariaLabel} className="bento-meter-list" role="img">
      {items.map((item) => (
        <div className="bento-meter-item" key={item.label}>
          <div className="bento-meter-heading">
            <span className="bento-meter-name">{item.label}</span>
            <span className="bento-meter-detail">{item.detail}</span>
          </div>
          <div aria-hidden="true" className="bento-meter-track">
            <span style={{ width: `${Math.min(100, Math.max(0, item.percent))}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}
