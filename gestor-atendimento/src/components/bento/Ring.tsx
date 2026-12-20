type RingProps = {
  value: number
  label: string
  ariaLabel: string
}

const tamanho = 92
const raio = 38
const comprimento = 2 * Math.PI * raio

export default function Ring({ value, label, ariaLabel }: RingProps) {
  const valorVisivel = Math.min(100, Math.max(0, value))
  const deslocamento = comprimento * (1 - valorVisivel / 100)

  return (
    <svg
      aria-label={ariaLabel}
      className="bento-ring"
      role="img"
      viewBox={`0 0 ${tamanho} ${tamanho}`}
    >
      <defs>
        <linearGradient id="bento-ring-gradient" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="var(--bento-accent)" />
          <stop offset="100%" stopColor="var(--bento-accent-2)" />
        </linearGradient>
      </defs>
      <circle
        className="bento-ring-track"
        cx={tamanho / 2}
        cy={tamanho / 2}
        r={raio}
      />
      <circle
        className="bento-ring-value"
        cx={tamanho / 2}
        cy={tamanho / 2}
        r={raio}
        strokeDasharray={comprimento}
        strokeDashoffset={deslocamento}
      />
      <text className="bento-ring-label" textAnchor="middle" x="50%" y="54%">
        {label}
      </text>
    </svg>
  )
}
