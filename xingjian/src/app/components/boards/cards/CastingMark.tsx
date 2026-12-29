import { useId } from 'react'

/** Inline casting marks also work in the portable version and within a printed board. */
export function CastingMark({
  kind,
  yang,
  right = false,
  label,
}: {
  kind: 'coin' | 'cup'
  yang: boolean
  right?: boolean
  label?: string
}) {
  const id = 'cast' + useId().replace(/[^a-z0-9]/gi, '')
  const cup = kind === 'cup'
  const size = cup ? 32 : 40
  const colors = cup
    ? yang
      ? ['#ffc897', '#db6840', '#8b2c22']
      : ['#ffb079', '#a33c25', '#571a17']
    : yang
      ? ['#fff2be', '#d69849', '#96571e']
      : ['#e6ba81', '#a7703f', '#684128']
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={!label}
    >
      <defs>
        <linearGradient id={id} x1="0%" x2="65%" y1="0%" y2="105%">
          <stop stopColor={colors[0]} />
          <stop offset=".48" stopColor={colors[1]} />
          <stop offset="1" stopColor={colors[2]} />
        </linearGradient>
      </defs>
      {cup ? (
        <g transform={right ? 'translate(48 0) scale(-1 1)' : undefined}>
          <path d="M35 3C9 7 5 33 30 45Q22 26 35 3Z" fill={colors[2]} stroke="#763122" strokeWidth="1.8" />
          <path
            d="M35 3C8 7 5 31 29 42Q21 25 35 3Z"
            fill={'url(#' + id + ')'}
            stroke="#f8ac76"
            strokeWidth="1.2"
          />
          {yang ? (
            <path d="M30 8Q18 22 25 37M24 11Q13 20 20 31" stroke="#85261b" strokeWidth="1.1" opacity=".88" />
          ) : (
            <>
              <path d="M32 5C15 11 11 26 26 37Q18 24 32 5" fill="#fee3c0" opacity=".45" />
              <path d="M22 13Q16 20 19 26" stroke="#ffd79a" strokeWidth="1.7" strokeLinecap="round" />
            </>
          )}
        </g>
      ) : (
        <>
          <path
            fill={'url(#' + id + ')'}
            fillRule="evenodd"
            stroke="#f6d098"
            strokeWidth="1.15"
            d="M24 2a22 22 0 1 1 0 44 22 22 0 1 1 0-44ZM19 19v10h10V19Z"
          />
          <circle cx="24" cy="24" r="18.7" stroke="#714520" strokeWidth="1.4" />
          <rect x="17.5" y="17.5" width="13" height="13" stroke="#6d400e" strokeWidth="1.5" />
          {[0, 90, 180, 270].map((a) => (
            <g key={a} transform={'rotate(' + a + ' 24 24)'} stroke="#69411f" strokeWidth="1.65">
              {yang ? <path d="M20 11H28M24 7v8M21 8l6 6" /> : <path d="M20 10h8M21 13h6" />}
            </g>
          ))}
        </>
      )}
    </svg>
  )
}
