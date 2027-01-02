import { ReadingNotice } from './notice'
import { reducedMotion } from './light'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { MoonStar, Sparkles, ChevronDown, Orbit, ArrowUp } from 'lucide-react'
import { regions, tools } from './catalog'
import { imagePath } from './core'
import { Feature, Sun, Searchbar, useX, Blank, Mark } from './ui'
function dateNotice(now: Date) {
  try {
    const p = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' }).formatToParts(
      now,
    )
    const y = +p.find((v) => v.type === 'day')!.value
    const m = p.find((v) => v.type === 'month')!.value
    if (!m || !y) return ''
    return (
      '农历' +
      m +
      (y === 10
        ? '初十'
        : y === 20
          ? '二十'
          : y === 30
            ? '三十'
            : '初十廿'[Math.floor(y / 10)] + '〇一二三四五六七八九'[y % 10])
    )
  } catch {
    return ''
  }
}
const lights = [
  ['4%', '52%', 9],
  ['23%', '18%', 12],
  ['76%', '11%', 9],
  ['90%', '40%', 18],
  ['82%', '75%', 9],
  ['16%', '83%', 14],
  ['99%', '67%', 8],
  ['5%', '19%', 8],
  ['63%', '96%', 13],
]
export function Fan({ drawn, reversed }: { drawn?: number; reversed?: boolean }) {
  return (
    <div className="sky-art" aria-hidden="true">
      <span className="orbit-light" />
      <svg className="dial" viewBox="0 0 500 360" fill="none" stroke="currentColor">
        <circle cx="250" cy="185" r="157" strokeOpacity=".65" strokeWidth=".8" />
        <circle cx="250" cy="185" r="173" strokeOpacity=".45" strokeWidth=".7" />
        <circle cx="250" cy="185" r="164" strokeDasharray="1 6.15" strokeOpacity=".8" strokeWidth="2" />
        <g strokeWidth=".65" opacity=".72">
          {[-20, 19].map((n) => (
            <ellipse key={n} cx="250" cy="184" rx="231" ry="98" transform={'rotate(' + n + ' 250 184)'} />
          ))}
        </g>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((t) => (
          <g key={t} transform={'rotate(' + t + ' 250 185)'}>
            <path d="M250 2l3 10-3 10-3-10z" fill="currentColor" stroke="none" />
            <path d="M243 12h14" strokeWidth=".8" />
          </g>
        ))}
      </svg>
      {lights.map(([x, y, s], i) => (
        <span
          key={i}
          className="glint"
          style={{ left: x, top: y, width: s, animationDelay: i * -0.61 + 's' } as CSSProperties}
        >
          <Sun />
        </span>
      ))}
      <span className="hero-card h-left">
        <img src={imagePath('tarot', 17)} alt="" draggable={false} />
      </span>
      <span className="hero-card h-right">
        <img src={imagePath('tarot', 18)} alt="" draggable={false} />
      </span>
      <span className="hero-card h-mid">
        <img
          className={reversed ? 'reversed' : ''}
          src={imagePath('tarot', drawn ?? -1)}
          alt=""
          draggable={false}
        />
      </span>
    </div>
  )
}
export function Hero() {
  const { go, daily, freshDay } = useX(),
    now = useMemo(() => new Date(freshDay + 'T12:00:00'), [freshDay])
  const part = daily?.parts[0]
  const date = now.getMonth() + 1 + '月' + now.getDate() + '日　星期' + '日一二三四五六'[now.getDay()]
  const act = () => go('today')
  const scene = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = scene.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => {
        el.classList.toggle('resting', !entry.isIntersecting)
      },
      { rootMargin: '24px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return (
    <section ref={scene} className="hero" aria-labelledby="daily-h">
      <div className="hero-night" aria-hidden="true" />
      <div className="tide" aria-hidden="true" />
      <div className="hero-copy">
        <div className="date-brow">
          <MoonStar size={16} />
          <span>{date}</span>
          {dateNotice(now) && (
            <>
              <i />
              <span>{dateNotice(now)}</span>
            </>
          )}
        </div>
        <h1 className="brush" id="daily-h">
          今日一牌
          <span className="vermilion" aria-hidden="true">
            星笺
          </span>
        </h1>
        <p>
          {part ? (
            <>
              今天抽到
              <span>
                「{part.title}」{part.cards?.[0]?.reversed ? '逆位' : '正位'}。
              </span>
            </>
          ) : (
            <>
              静下心来，抽一张<span>属于今天的塔罗牌。</span>
            </>
          )}
        </p>
        <button className="solid hero-action" onClick={act}>
          <Sparkles size={18} />
          {part ? '查看今日牌' : '抽取今日牌'}
        </button>
      </div>
      <button className="hero-graphic" aria-label={part ? '打开今日牌解读' : '进入今日抽牌'} onClick={act}>
        <Fan drawn={part?.cards?.[0]?.i} reversed={part?.cards?.[0]?.reversed} />
      </button>
    </section>
  )
}
export type HomeFilters = { region: string; search: string }
export function Home({ filters, set }: { filters: HomeFilters; set: (v: HomeFilters) => void }) {
  const { prefs, go } = useX(),
    { search, region } = filters
  const query = search.trim().toLowerCase()
  const rows = tools.filter((t, i) =>
    query
      ? [t.title, t.tags, t.desc, t.group, t.id].some((x) => x.toLowerCase().includes(query))
      : region === '精选'
        ? i < 12
        : region === '收藏'
          ? prefs.favorites.includes(t.id)
          : region === '全部' || t.group === region,
  )
  return (
    <div className="home">
      <Hero />
      <ReadingNotice />
      <section id="methods" className="catalog">
        <div className="catalog-top">
          <h2 className="brush head-or">
            <Sun />
            探索占算
          </h2>
          <div className="tabs-wrap">
            <div
              className="text-tabs"
              style={{ '--tab': regions.indexOf(region), '--visible': query ? 0 : 1 } as CSSProperties}
            >
              <span className="moving-dot" aria-hidden="true" />
              {regions.map((v) => (
                <button
                  key={v}
                  className={v === region && !query ? 'is-on' : ''}
                  aria-pressed={v === region && !query}
                  onClick={() => set({ region: v, search: '' })}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          <Searchbar value={search} set={(v) => set({ region, search: v })} />
        </div>
        {query && (
          <div className="search-info">
            <span>找到 {rows.length} 种相关方式</span>
            <button className="link" onClick={() => set({ region, search: '' })}>
              清除搜索
            </button>
          </div>
        )}
        {rows.length ? (
          <div className="grid-tools" key={query ? 'matched' : region}>
            {rows.map((t) => (
              <Feature key={t.id} tool={t} />
            ))}
          </div>
        ) : (
          <Blank
            title={query ? '没有匹配的占算方式' : '收藏常用的方式'}
            text={query ? '试试“塔罗”“合盘”或“求签”。' : '点击卡片上的星标，就能在这里找到它。'}
          >
            <button className="soft" onClick={() => set({ region: '全部', search: '' })}>
              浏览全部方式
            </button>
          </Blank>
        )}
        {!query && region === '精选' && (
          <div className="center-row">
            <button
              className="more-tools"
              onClick={() => {
                set({ region: '全部', search: '' })
                document.querySelector('#methods')?.scrollIntoView({ block: 'start' })
              }}
            >
              查看全部 {tools.length} 种方式
              <ChevronDown size={16} />
            </button>
          </div>
        )}
        {rows.length > 15 && (
          <div className="center-row">
            <button
              className="link"
              onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion() ? 'instant' : 'smooth' })}
            >
              <ArrowUp size={16} />
              回到顶部
            </button>
          </div>
        )}
      </section>
      {!query && region === '精选' && (
        <button className="combo-banner" onClick={() => go('combine')}>
          <Orbit size={29} />
          <span>
            <strong className="brush">一问多算</strong>
            <small>用不同的方法，看看同一个问题。</small>
          </span>
          <span className="soft">开始合参</span>
        </button>
      )}
    </div>
  )
}
export function Foot() {
  const { go } = useX()
  return (
    <footer className="foot">
      <div>
        <Mark size={21} />
        星笺<span>·</span>仅供文化体验与自我探索
      </div>
      <button onClick={() => go('about')}>关于与来源</button>
    </footer>
  )
}
export function useHome() {
  return useState<HomeFilters>({ region: '精选', search: '' })
}
