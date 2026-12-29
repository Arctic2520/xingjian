import { useEffect, useState, type CSSProperties } from 'react'
import { ChevronLeft, ChevronRight, Expand } from 'lucide-react'
import { layouts } from './layouts'
import { byId, decks } from './catalog'
import {
  deckOf,
  deckCounts,
  cardText,
  orientation,
  findSpread,
  imagePath,
  type Reading,
  type Card,
  type Choice,
} from './core'
import { Heading, Modal, Problem, Blank, Loading, Searchbar, useX, Sun } from './ui'
function useDeck(id: string) {
  const [list, set] = useState<Card[]>([]),
    [error, err] = useState('')
  useEffect(() => {
    let alive = true
    set([])
    err('')
    deckOf(id)
      .then((d) => {
        if (alive) set(d)
      })
      .catch(() => {
        if (alive) err('加载牌义失败，请刷新后再试。')
      })
    return () => {
      alive = false
    }
  }, [id])
  return { list, error }
}
export function DetailCard({
  id,
  list,
  index,
  close,
}: {
  id: string
  list: Card[]
  index: number
  close: () => void
}) {
  const [i, at] = useState(index),
    [large, zoom] = useState(false)
  const c = list[i]
  const step = (d: number) => {
    at((i + d + list.length) % list.length)
    zoom(false)
  }
  return (
    <Modal title={c.name} close={close} className="card-detail">
      <div className={'detail-view ' + (large ? 'zoomed' : '')}>
        <button
          type="button"
          className="card-preview"
          aria-label={large ? '缩小牌面' : '放大牌面'}
          onClick={() => zoom(!large)}
        >
          <img src={imagePath(id, i)} alt={c.name} />
          <Expand size={18} />
        </button>
        {!large && (
          <div className="detail-copy">
            <div className="alt-name">{c.alt}</div>
            <div className="badge-row">
              {c.keys.map((v, i) => (
                <span key={i}>{v}</span>
              ))}
            </div>
            {c.intro && <p>{c.intro}</p>}
            <h3>
              <Sun />
              {c.down ? '正位' : '牌意'}
            </h3>
            <p>{c.up.text}</p>
            {c.down && (
              <>
                <h3>
                  <Sun />
                  逆位
                </h3>
                <p>{c.down.text}</p>
              </>
            )}
            {c.tip && (
              <>
                <h3>
                  <Sun />
                  提醒
                </h3>
                <p>{c.tip}</p>
              </>
            )}
            {c.up.topic && (
              <details>
                <summary>不同主题下的牌义</summary>
                {[
                  ['love', '关系'],
                  ['career', '工作'],
                  ['spirituality', '成长'],
                ].map(([k, v]) => (
                  <div key={k}>
                    <h3>{v}</h3>
                    <p>{c.up.topic?.[k]}</p>
                  </div>
                ))}
              </details>
            )}
          </div>
        )}
      </div>
      <div className="card-nav">
        <button className="link" aria-label="上一张" onClick={() => step(-1)}>
          <ChevronLeft size={17} />
          上一张
        </button>
        <span>
          {i + 1} / {list.length}
        </span>
        <button className="link" aria-label="下一张" onClick={() => step(1)}>
          下一张
          <ChevronRight size={17} />
        </button>
      </div>
    </Modal>
  )
}
export function Library({ id }: { id: string }) {
  const { go } = useX()
  const { list, error } = useDeck(id),
    [q, set] = useState(''),
    [cat, choose] = useState('全部'),
    [show, select] = useState<number | null>(null)
  const cats = ['全部', ...new Set(list.map((c) => c.cat))]
  const results = list
    .map((c, i) => ({ c, i }))
    .filter(
      ({ c }) =>
        (cat === '全部' || c.cat === cat) &&
        [c.name, c.alt, c.intro, c.cat, c.keys.join(' '), c.up.text, c.down?.text]
          .join(' ')
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
  return (
    <div className="subpage library">
      <Heading
        title="牌典"
        sub="五套牌组，随时查阅牌义与图像。"
        aside={
          <button className="soft" onClick={() => go('method/' + id)}>
            用这副牌
          </button>
        }
      />
      <div className="catalog-top">
        <div className="tabs-wrap">
          <div className="text-tabs">
            {decks.map((k) => (
              <button
                key={k}
                onClick={() => go('library/' + k, true)}
                className={id === k ? 'is-on' : ''}
                aria-pressed={id === k}
              >
                {byId[k].title}
                <small>{deckCounts[k]}</small>
              </button>
            ))}
          </div>
        </div>
        <Searchbar value={q} set={set} placeholder="搜索牌名或关键词" />
      </div>
      {cats.length > 2 && (
        <div className="filters">
          {cats.map((v) => (
            <button key={v} onClick={() => choose(v)} className={v === cat ? 'on' : ''}>
              {v}
            </button>
          ))}
        </div>
      )}
      <Problem message={error} />
      {!list.length && !error ? (
        <Loading />
      ) : results.length ? (
        <div className="library-grid">
          {results.map(({ c, i }) => (
            <button className="book-card" key={i} onClick={() => select(i)}>
              <div>
                <img src={imagePath(id, i)} alt={c.name} loading="lazy" decoding="async" />
              </div>
              <strong>{c.name}</strong>
              <small>{c.keys.slice(0, 2).join(' · ')}</small>
            </button>
          ))}
        </div>
      ) : (
        !error && <Blank title="没有找到相关牌" text="可以搜索中文牌名、英文名或牌义。" />
      )}
      {show !== null && <DetailCard id={id} index={show} list={list} close={() => select(null)} />}
    </div>
  )
}
export function CardReading({ p }: { p: Reading }) {
  const { id } = p,
    { list, error } = useDeck(id),
    [show, select] = useState<number | null>(null),
    [focus, to] = useState(0),
    [grid, asGrid] = useState(false)
  if (error) return <Problem message={error} />
  if (!list.length || !p.cards) return <Loading message="正在展开牌面…" />
  const s = findSpread(id, p.spread!),
    n = p.cards.length
  const map = layouts[id + '/' + s.key],
    active = p.cards[focus]
  const direction = (x: Choice) => orientation(id, list[x.i], x)
  const one = (x: Choice, i: number) => {
    const c = list[x.i],
      position = s.positions[i]
    const a = cardText(c, x, position, p.topic)
    const rev = x.reversed
    return (
      <div key={x.i} className="meaning">
        {n > 1 && (
          <div className="small-label">
            第 {i + 1} {id === 'runes' ? '枚' : '张'}　{position.name}
          </div>
        )}
        <div className="meaning-name">
          <h3 className="brush">{c.name}</h3>
          {direction(x) && <span className={rev ? 'rev' : ''}>{direction(x)}</span>}
        </div>
        <div className="alt-name">{c.alt}</div>
        {(!rev || !c.down) && (
          <div className="badge-row">
            {c.keys.map((v, j) => (
              <span key={j}>{v}</span>
            ))}
          </div>
        )}
        {position.meaning && n > 1 && <p className="hint">{position.meaning}</p>}
        {a.role && <p className="main-read">{a.role}</p>}
        <p>{a.core}</p>
        {a.subject && <p className="themed">{a.subject}</p>}
        <button type="button" className="link" onClick={() => select(x.i)}>
          <Expand size={15} />
          查看原牌与完整牌义
        </button>
      </div>
    )
  }
  const art = (x: Choice, i: number) => (
    <button
      className={'read-art ' + (n > 1 && focus === i ? 'highlight' : '')}
      aria-label={n === 1 ? '查看原牌' : s.positions[i].name + ' ' + list[x.i].name}
      key={x.i}
      style={{ '--offset': Math.min(i, 5) } as CSSProperties}
      onClick={() => {
        if (n === 1 || focus === i) select(x.i)
        else to(i)
      }}
    >
      <span className={n <= 13 ? 'turn-card' : 'card-still'}>
        {n <= 13 && <img aria-hidden="true" className="read-back" alt="" src={imagePath(id)} />}
        <img
          className={'read-face ' + (x.reversed ? 'reversed' : '')}
          src={imagePath(id, x.i)}
          alt={list[x.i].name}
        />
      </span>
      {n > 1 && (
        <>
          <small>{s.positions[i].name}</small>
          <b>{list[x.i].name}</b>
          {direction(x) && <em>{direction(x)}</em>}
        </>
      )}
    </button>
  )
  return (
    <>
      <div className={n === 1 ? 'single-result' : 'many-result'}>
        {n === 1 ? (
          <>
            {art(p.cards[0], 0)}
            {one(p.cards[0], 0)}
          </>
        ) : (
          <>
            {map && (
              <div className="layout-toolbar">
                <strong>{s.name}</strong>
                <div role="group" aria-label="摆牌方式">
                  <button onClick={() => asGrid(false)} aria-pressed={!grid}>
                    牌阵图
                  </button>
                  <button onClick={() => asGrid(true)} aria-pressed={grid}>
                    按顺序
                  </button>
                </div>
              </div>
            )}
            {map && !grid ? (
              <div className="layout-wrap">
                <div
                  className="layout-drawing"
                  style={{ aspectRatio: '100 / ' + map.height, maxWidth: Math.min(760, 54000 / map.height) }}
                >
                  <svg
                    aria-hidden="true"
                    className="layout-traces"
                    viewBox={'0 0 100 ' + map.height}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth=".26"
                  >
                    {map.circle ? (
                      <g>
                        <ellipse cx="50" cy="50" rx="40" ry="39" />
                        <circle cx="50" cy="50" r="27" strokeDasharray=".6 1.1" />
                        {Array.from({ length: 12 }, (_, i) => (
                          <path key={i} transform={'rotate(' + i * 30 + ' 50 50)'} d="M50 11V23" />
                        ))}
                      </g>
                    ) : (
                      <circle
                        cx="50"
                        cy={map.height / 2}
                        r={Math.min(32, map.height * 0.38)}
                        strokeDasharray=".5 1.4"
                        opacity=".4"
                      />
                    )}
                    {map.lines?.map((seq, j) => (
                      <polyline key={j} points={seq.map((i) => map.points[i].join(',')).join(' ')} />
                    ))}
                  </svg>
                  {p.cards.map((x, i) => {
                    const [cx, cy] = map.points[i],
                      turn = map.crossed && i === 1
                    const label =
                      i + 1 + ' · ' + s.positions[i].name + ' · ' + list[x.i].name + ' ' + direction(x)
                    return (
                      <button
                        className={'map-card ' + (turn ? 'crossing' : '')}
                        key={i}
                        aria-label={label}
                        title={label}
                        aria-pressed={i === focus}
                        style={
                          {
                            left: cx + '%',
                            top: (cy / map.height) * 100 + '%',
                            width: map.size + '%',
                            '--slot': i,
                          } as CSSProperties
                        }
                        onClick={() => {
                          if (i === focus) select(x.i)
                          else to(i)
                        }}
                      >
                        <img className={x.reversed ? 'reversed' : ''} src={imagePath(id, x.i)} alt="" />
                        <b>{i + 1}</b>
                      </button>
                    )
                  })}
                </div>
                <button
                  type="button"
                  className="map-current"
                  aria-label="查看所选卡牌的完整牌义"
                  onClick={() => select(p.cards![focus].i)}
                >
                  <span>
                    {focus + 1} · {s.positions[focus].name}
                  </span>
                  <strong>
                    {list[active.i].name} {direction(active)}
                  </strong>
                  <Expand size={15} />
                </button>
                <p className="hint center">点选牌位切换解读，再点一次查看原牌。</p>
              </div>
            ) : (
              <div
                className={'show-deck count-' + n}
                style={{ '--cols': n === 9 ? 3 : n > 15 ? 8 : n > 6 ? Math.ceil(n / 2) : n } as CSSProperties}
              >
                {p.cards.map(art)}
              </div>
            )}
            <div className="spread-overview">
              <h3 className="section-head">
                <Sun />
                牌阵提示
              </h3>
              <p>{p.body}</p>
            </div>
            <div className="focus-box">
              <div className="card-nav">
                <button className="link" onClick={() => to(focus - 1)} disabled={focus === 0}>
                  <ChevronLeft size={16} />
                  上一张
                </button>
                <span>
                  逐张解读　{focus + 1} / {n}
                </span>
                <button className="link" onClick={() => to(focus + 1)} disabled={focus === n - 1}>
                  下一张
                  <ChevronRight size={16} />
                </button>
              </div>
              {one(p.cards[focus], focus)}
            </div>
            {n > 1 && (
              <details className="all-read fold">
                <summary>全部牌位解读</summary>
                {p.cards.map(one)}
              </details>
            )}
          </>
        )}
      </div>
      {show !== null && <DetailCard id={id} index={show} list={list} close={() => select(null)} />}
    </>
  )
}
