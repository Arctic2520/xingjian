import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'

const quiet = '(prefers-reduced-motion: reduce)'
export function reducedMotion() {
  return (
    typeof window !== 'undefined' &&
    (document.documentElement.classList.contains('reduce') || window.matchMedia(quiet).matches)
  )
}

// Only recalculate a highlight during a pointer event. Leave document scrolling native.
export function useGlassMotion(reduced: boolean) {
  useEffect(() => {
    const query = window.matchMedia(quiet)
    let frame = 0,
      active: HTMLElement | null = null,
      px = 0,
      py = 0
    function clean() {
      cancelAnimationFrame(frame)
      frame = 0
      if (active) {
        delete active.dataset.lit
        for (const key of ['--glint-x', '--glint-y', '--bend-x', '--bend-y']) active.style.removeProperty(key)
      }
      active = null
    }
    if (reduced) return
    function paint() {
      frame = 0
      if (!active || !active.isConnected || query.matches) return
      const box = active.getBoundingClientRect()
      const x = Math.max(0, Math.min(1, (px - box.left) / box.width)),
        y = Math.max(0, Math.min(1, (py - box.top) / box.height))
      active.style.setProperty('--glint-x', (x * 100).toFixed(1) + '%')
      active.style.setProperty('--glint-y', (y * 100).toFixed(1) + '%')
      active.style.setProperty('--bend-x', ((0.5 - y) * 5).toFixed(2) + 'deg')
      active.style.setProperty('--bend-y', ((x - 0.5) * 6).toFixed(2) + 'deg')
      active.dataset.lit = 'yes'
    }
    function move(e: PointerEvent) {
      if (query.matches || !(e.target instanceof Element)) return
      const element = e.target.closest<HTMLElement>(
        '.method-box,.hero,.draw-back,.book-card,.three-daily button,.combo-banner',
      )
      if (active !== element) {
        clean()
        active = element
      }
      if (!element || (e.pointerType === 'touch' && e.type !== 'pointerdown')) return
      px = e.clientX
      py = e.clientY
      if (!frame) frame = requestAnimationFrame(paint)
    }
    function done(e: PointerEvent) {
      if (e.pointerType !== 'mouse') clean()
    }
    document.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerdown', move, { passive: true })
    document.addEventListener('pointerup', done, { passive: true })
    document.addEventListener('pointercancel', clean, { passive: true })
    document.addEventListener('pointerleave', clean)
    window.addEventListener('blur', clean)
    window.addEventListener('scroll', clean, { passive: true })
    query.addEventListener?.('change', clean)
    return () => {
      clean()
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerdown', move)
      document.removeEventListener('pointerup', done)
      document.removeEventListener('pointercancel', clean)
      document.removeEventListener('pointerleave', clean)
      window.removeEventListener('blur', clean)
      window.removeEventListener('scroll', clean)
      query.removeEventListener?.('change', clean)
    }
  }, [reduced])
}

// A small, locally generated displacement map bends only the light at the edge
// of a capsule. The type and icons are composed above the optical layer.
function capsule(width: number, height: number) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = Math.min(620, Math.round(width))),
    h = (canvas.height = Math.min(96, Math.round(height)))
  if (!w || !h) return ''
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const bitmap = ctx.createImageData(w, h),
    p = bitmap.data
  const r = h * 0.5,
    rim = Math.min(15, h * 0.29)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * (y * w + x)
      const dx = x + 0.5 - Math.max(r, Math.min(w - r, x + 0.5)),
        dy = y + 0.5 - r
      const d = Math.max(0.01, Math.hypot(dx, dy))
      const t = Math.max(0, Math.min(1, (r - d) / rim))
      const a = 118 * Math.pow(1 - t, 2.2)
      p[i] = 127.5 - (dx / d) * a
      p[i + 1] = 127.5 - (dy / d) * a
      p[i + 2] = 127.5
      p[i + 3] = 255
    }
  ctx.putImageData(bitmap, 0, 0)
  return canvas.toDataURL()
}

export function Lens() {
  const ref = useRef<HTMLSpanElement>(null),
    uid = 'optics' + useId().replace(/[^a-z0-9]/gi, '')
  const [map, set] = useState('')
  useEffect(() => {
    const holder = ref.current
    if (!holder || typeof ResizeObserver === 'undefined' || !CSS.supports('backdrop-filter', 'url(#lens)'))
      return
    let frame = 0
    const ro = new ResizeObserver((items) => {
      const rect = items[0].contentRect
      if (rect.width < 1 || rect.height < 1) return
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        try {
          set(capsule(rect.width, rect.height))
        } catch {
          /* use plain blur */
        }
      })
    })
    ro.observe(holder)
    return () => {
      ro.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className="lens"
      style={map ? ({ '--optic': 'url(#' + uid + ')' } as CSSProperties) : undefined}
    >
      {map && (
        <svg width="0" height="0" focusable="false">
          <defs>
            <filter id={uid} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
              <feImage
                href={map}
                x="0%"
                y="0%"
                width="100%"
                height="100%"
                preserveAspectRatio="none"
                result="curve"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="curve"
                scale="21"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}
    </span>
  )
}

const needles = Array.from({ length: 96 }, (_, i) => [
  (i * 3571 + 97) % 1478,
  (i * 2459 + i * i * 59 + 167) % 884,
  0.42 + ((i * 17) % 10) / 10,
])
export function Atmosphere() {
  return (
    <div className="atmosphere" aria-hidden="true">
      <div className="halo-field" />
      <svg viewBox="0 0 1480 900" preserveAspectRatio="none" fill="none" focusable="false">
        <defs>
          {/* The shared sprite is painted on true black. A luminance matte keeps its ink
       clean even when a browser isolates each translucent card for compositing. */}
          <filter id="atlas-ink" colorInterpolationFilters="sRGB" x="-12%" y="-12%" width="124%" height="124%">
            <feColorMatrix type="matrix" values="1 0 0 0 0   0 1 0 0 0   0 0 1 0 0   3.5 3.7 3.3 0 -.072" />
          </filter>
          <linearGradient id="arc-wash" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#92E5FF" stopOpacity=".35" />
            <stop offset=".17" stopColor="#579FFF" stopOpacity=".55" />
            <stop offset=".42" stopColor="#76c4ed" stopOpacity=".08" />
            <stop offset=".68" stopColor="#9f79ea" stopOpacity=".12" />
            <stop offset=".9" stopColor="#a49eff" stopOpacity=".47" />
            <stop offset="1" stopColor="#ffe3aa" stopOpacity=".31" />
          </linearGradient>
          <linearGradient id="arc-shade" x1=".1" y1=".8" x2=".17" y2=".2">
            <stop stopColor="#588efa" stopOpacity=".02" />
            <stop offset=".77" stopColor="#92c4ff" stopOpacity=".23" />
            <stop offset="1" stopColor="#b3e1ff" stopOpacity=".02" />
          </linearGradient>
        </defs>
        <g fill="#d5e2ff">
          {needles.map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} opacity={0.11 + (i % 7) * 0.065} />
          ))}
        </g>
        <g stroke="url(#arc-wash)" strokeWidth=".9">
          {Array.from({ length: 9 }, (_, i) => (
            <path
              key={i}
              opacity={i === 0 ? 0.82 : 0.3 - i * 0.026}
              d={
                'M-60 ' +
                (256 + i * 13) +
                ' C139 ' +
                (645 + i * 10) +
                ' 422 ' +
                (517 - i * 32) +
                ' 829 643 S1250 ' +
                (879 + i * 24) +
                ' 1560 ' +
                (451 + i * 12)
              }
            />
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <path
              key={i}
              opacity={i === 0 ? 0.55 : 0.3 - i * 0.034}
              d={
                'M-170 ' +
                (772 + i * 26) +
                ' C220 ' +
                (181 + i * 14) +
                ' 630 994 946 ' +
                (425 + i * 7) +
                ' S1440 ' +
                (80 + i * 19) +
                ' 1632 196'
              }
            />
          ))}
        </g>
        <path
          d="M-60 256 C139 645 422 517 829 643 S1250 879 1560 451 L1560 720 C1160 1030 825 576 428 613 S90 544 -60 489Z"
          fill="url(#arc-shade)"
          opacity=".63"
        />
      </svg>
    </div>
  )
}
