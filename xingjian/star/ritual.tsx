import { ReadingNotice } from './notice'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ChevronLeft, ChevronRight, Check, RotateCcw, Shuffle, Sparkles, Undo2 } from 'lucide-react'
import { byId } from './catalog'
import { reducedMotion } from './light'
import {
  type Form,
  type Choice,
  entryOf,
  findSpread,
  initialForm,
  startDraw,
  imagePath,
  readCards,
  shuffle,
  toss,
  localDate,
} from './core'
import { Heading, Sun, Mark, Loading, Problem, useX } from './ui'

export function Daily() {
  const { daily, showResult, saveDaily, ready, selected, go } = useX()
  const [pick, choose] = useState(-1),
    [error, setError] = useState(''),
    [keys] = useState(() => startDraw('tarot', true).slice(0, 3))
  const lock = useRef(false)
  const live = useRef(true)
  useEffect(() => {
    live.current = true
    return () => {
      live.current = false
    }
  }, [])
  useEffect(() => {
    if (daily) {
      selected(daily)
      go('read/' + daily.id, true)
    }
  }, [daily])
  async function reveal(n: number) {
    if (lock.current) return
    lock.current = true
    choose(n)
    setError('')
    const f = { ...initialForm('tarot'), spread: 'daily_guidance' }
    try {
      const [p] = await Promise.all([
        readCards('tarot', f, [keys[n]]),
        new Promise((ok) => setTimeout(ok, reducedMotion() ? 0 : 960)),
      ])
      if (!live.current) return
      const e = entryOf([p], f, '今日一牌')
      e.daily = localDate()
      e.key = 'today'
      saveDaily(e)
      showResult(e, true)
    } catch {
      if (!live.current) return
      lock.current = false
      choose(-1)
      setError('未能读取牌面，请检查连接后再试。')
    }
  }
  if (daily || !ready) return <Loading />
  return (
    <div className="subpage">
      <Heading title="今日一牌" />
      <ReadingNotice />
      <section className="daily-scene">
        <Mark size={45} />
        <h2 className="brush">凭直觉，选一张牌</h2>
        <p>想想此刻的心情，再轻触牌背。</p>
        <div className={'three-daily ' + (pick !== -1 ? 'picked' : '')}>
          {keys.map((c, i) => (
            <button
              key={c.i}
              disabled={pick !== -1}
              className={pick === i ? 'selected' : ''}
              aria-label={'选择第 ' + (i + 1) + ' 张牌'}
              onClick={() => reveal(i)}
            >
              <i className="daily-flip">
                <img fetchPriority="high" src={imagePath('tarot')} className="flip-back" alt="" />
                <img
                  fetchPriority={pick === i ? 'high' : 'low'}
                  aria-hidden="true"
                  src={imagePath('tarot', c.i)}
                  className={'flip-face ' + (c.reversed ? 'inverted' : '')}
                  alt=""
                />
              </i>
              <span>
                <Sun />0{i + 1}
              </span>
            </button>
          ))}
        </div>
        <Problem message={error} />
        <p className="hint">按本地日期，每天在此浏览器留一张牌。</p>
      </section>
    </div>
  )
}
export function Draw({
  id,
  f,
  back,
  finish,
  busy,
  error,
}: {
  id: string
  f: Form
  back: () => void
  finish: (p: Choice[]) => void
  busy: boolean
  error: string
}) {
  const [stack, change] = useState(() => startDraw(id, f.reversal)),
    [mark, setMark] = useState<number[]>([]),
    [page, to] = useState(0),
    [cycle, renew] = useState(0)
  const s = findSpread(id, f.spread),
    n = s.positions.length,
    done = mark.length === n
  const total = stack.length,
    sz = total > 40 ? 18 : 12,
    last = Math.ceil(total / sz) - 1,
    indices = Array.from({ length: total }, (_, i) => i),
    rune = id === 'runes',
    unit = rune ? '枚' : '张'
  const fan = indices.slice(page * sz, (page + 1) * sz)
  const picked = mark.map((i) => stack[i])
  function select(i: number) {
    if (busy) return
    if (mark.includes(i)) setMark(mark.filter((x) => x !== i))
    else if (mark.length < n) {
      const y = [...mark, i]
      setMark(y)
      if (y.length < n && fan.every((x) => y.includes(x)))
        to(Math.floor(indices.find((x) => !y.includes(x))! / sz))
    }
  }
  function auto() {
    const left = indices.filter((i) => !mark.includes(i))
    setMark([
      ...mark,
      ...shuffle(left.length)
        .slice(0, n - mark.length)
        .map((k) => left[k]),
    ])
  }
  return (
    <div className="subpage ritual">
      <div className="page-heading">
        <button className="icon-btn back-btn" onClick={back} aria-label="返回设置">
          <ChevronLeft size={20} />
        </button>
        <div className="page-titles">
          <h1 className="brush">{s.name}</h1>
          <p>{byId[id].title}</p>
        </div>
        <button
          className="soft compact"
          onClick={() => {
            change(startDraw(id, f.reversal))
            setMark([])
            to(0)
            renew(cycle + 1)
          }}
        >
          <Shuffle size={15} />
          重新洗牌
        </button>
      </div>
      <section className="draw-scene">
        {f.question.trim() && <p className="draw-question">「{f.question}」</p>}
        <div className="draw-status" aria-live="polite">
          <h2 className="brush">
            {done
              ? '已选好，准备揭晓'
              : '请选第 ' + (mark.length + 1) + ' ' + unit + ' · ' + s.positions[mark.length].name}
          </h2>
          <span>
            {mark.length} / {n}
          </span>
        </div>
        <div className="progress-slot">
          {s.positions.map((p, i) => (
            <span
              title={p.name}
              key={i}
              className={i < mark.length ? 'on' : i === mark.length ? 'active' : ''}
            />
          ))}
        </div>
        <div className="draw-grid" key={cycle + '-' + page}>
          {fan.map((i, j) => {
            const pos = mark.indexOf(i)
            return (
              <button
                key={i}
                className={'draw-back ' + (pos !== -1 ? 'chosen' : '')}
                disabled={busy || (pos === -1 && done)}
                aria-pressed={pos !== -1}
                aria-label={
                  pos !== -1 ? '撤回第 ' + (pos + 1) + ' ' + unit : '选择牌组中第 ' + (i + 1) + ' ' + unit
                }
                style={{ '--offset': j } as CSSProperties}
                onClick={() => select(i)}
              >
                <img alt="" draggable={false} src={imagePath(id)} />
                {pos !== -1 && <span>{pos + 1}</span>}
              </button>
            )
          })}
        </div>
        {last > 0 && (
          <div className="pager">
            <button className="icon-btn" aria-label="上一组" disabled={page === 0} onClick={() => to(page - 1)}>
              <ChevronLeft size={18} />
            </button>
            <span>
              {page * sz + 1} – {Math.min(total, (page + 1) * sz)}　/　{total} {unit}
            </span>
            <button
              className="icon-btn"
              aria-label="下一组"
              disabled={page === last}
              onClick={() => to(page + 1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
        <div className="pick-footer">
          <button
            type="button"
            className="link"
            disabled={!mark.length || busy}
            onClick={() => {
              to(Math.floor(mark.at(-1)! / sz))
              setMark(mark.slice(0, -1))
            }}
          >
            <Undo2 size={16} />
            撤回
          </button>
          {done ? (
            <button className="solid" disabled={busy} onClick={() => finish(picked)}>
              <Sparkles size={17} />
              {busy ? '正在揭晓…' : '翻开解读'}
            </button>
          ) : (
            <button className="soft" disabled={busy} onClick={auto}>
              <Shuffle size={16} />
              {!mark.length ? '随机抽取' : '随机补齐'}
            </button>
          )}
        </div>
        <Problem message={error} />
      </section>
    </div>
  )
}
export const yaoNames: Record<number, string> = { 6: '老阴', 7: '少阳', 8: '少阴', 9: '老阳' }
export function Yao({ v }: { v: number }) {
  return (
    <i className={'yao ' + (v % 2 ? 'yang' : 'yin') + (v === 6 || v === 9 ? ' moving' : '')}>
      <i />
      {v % 2 === 0 && <i />}
    </i>
  )
}
type Toss = ReturnType<typeof toss>
export function Coins({
  f,
  set,
  run,
  busy,
}: {
  f: Form
  set: (k: string, v: any) => void
  run: () => void
  busy: boolean
}) {
  const [rolling, spin] = useState(false)
  const draws: Toss[] = f.throws || [],
    timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const latest = draws.at(-1)
  function next(all = false) {
    if (rolling || draws.length >= 6) return
    spin(true)
    const result = [...draws, ...Array.from({ length: all ? 6 - draws.length : 1 }, toss)]
    timer.current = setTimeout(
      () => {
        spin(false)
        set('throws', result)
      },
      reducedMotion() ? 0 : 480,
    )
  }
  return (
    <div className="coins">
      <div className="coin-display">
        {[0, 1, 2].map((k) => (
          <span
            key={k}
            className={'coin ' + (rolling ? 'rolling' : '') + (latest?.coins[k] === 3 ? ' bronze' : '')}
          >
            <b>◇</b>
            <i>{latest?.coins[k] === 3 ? '阳' : latest ? '阴' : '乾'}</i>
            <em>{latest?.coins[k] || '坤'}</em>
          </span>
        ))}
      </div>
      <div className="coin-rows">
        {Array.from({ length: 6 }, (_, k) => 5 - k).map((i) => (
          <div key={i} className={draws[i] ? 'made' : ''}>
            <span>{['初', '二', '三', '四', '五', '上'][i]}爻</span>
            {draws[i] ? (
              <>
                <Yao v={draws[i].total} />
                <small>
                  {draws[i].coins.join(' + ')} = {draws[i].total}
                </small>
                <span>{yaoNames[draws[i].total]}</span>
              </>
            ) : (
              <i />
            )}
          </div>
        ))}
      </div>
      <p className="hint center">阴面记 2，阳面记 3。六爻自下而上，老阴老阳为动爻。</p>
      <div className="row">
        {draws.length === 6 ? (
          <button type="button" className="solid grow" disabled={busy} onClick={run}>
            <Check size={18} />
            {busy ? '正在排盘…' : '查看卦象'}
          </button>
        ) : (
          <button type="button" className="solid grow" disabled={rolling || busy} onClick={() => next()}>
            {rolling ? '摇卦中…' : '第 ' + (draws.length + 1) + ' 次掷钱'}
          </button>
        )}
        {draws.length < 6 ? (
          <button type="button" className="soft" disabled={rolling || busy} onClick={() => next(true)}>
            {draws.length ? '补齐六爻' : '连掷六次'}
          </button>
        ) : (
          <button type="button" className="soft" onClick={() => set('throws', [])} disabled={rolling || busy}>
            <RotateCcw size={15} />
            重摇
          </button>
        )}
      </div>
    </div>
  )
}
