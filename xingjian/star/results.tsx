import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import {
  NotebookPen,
  Check,
  BookMarked,
  RotateCcw,
  FileDown,
  ChevronDown,
  BookOpen,
  ScrollText,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { type Entry, type Reading, packText, readingLabel, niceTime, localDate } from './core'
import { Heading, useX, Blank, Loading, Artifact, Sun, CopyBtn, Boundary } from './ui'
import { Yao, yaoNames } from './ritual'
import { CardReading } from './library'
import { byId } from './catalog'
import { Assist } from './assist'
import { download } from './storage'
const Chart = lazy(() => import('./board'))
function Hex({ z }: { z: any }) {
  const [numbers, change] = useState<number[]>(z.yaos || [])
  useEffect(() => {
    if (!z.yaos && z.hex) {
      import('./data/zhouyi.json')
        .then((r) => {
          const c = r.default[z.hex - 1]
          if (!c) return
          const trig: Record<string, string> = {
            乾: '111',
            兑: '110',
            离: '101',
            震: '100',
            巽: '011',
            坎: '010',
            艮: '001',
            坤: '000',
          }
          change(
            (trig[c.lower] + trig[c.upper])
              .split('')
              .map((x, i) =>
                x === '1' ? (z.changed?.includes(i + 1) ? 9 : 7) : z.changed?.includes(i + 1) ? 6 : 8,
              ),
          )
        })
        .catch(() => {})
    }
  }, [z])
  return (
    <div className="hex-icon">
      {numbers.map((v, i) => (
        <div key={i}>
          <Yao v={v} />
          {(v === 9 || v === 6) && <span>{v === 9 ? '◯' : '×'}</span>}
        </div>
      ))}
    </div>
  )
}
function Special({ p }: { p: Reading }) {
  const { custom: x, id } = p
  if (!x) return <Artifact i={byId[id].icon} />
  if (x.dice)
    return (
      <div className="dice">
        {x.dice.map((s: string, i: number) => (
          <b key={i}>{s}</b>
        ))}
      </div>
    )
  if (x.hex || x.yaos) return <Hex z={x} />
  if (x.big)
    return (
      <div className="number-art">
        <strong className="brush">{x.big}</strong>
        <small>{x.sub}</small>
      </div>
    )
  if (x.pillars)
    return (
      <div className="pillars">
        {x.pillars.map((k: string, i: number) => (
          <div key={i}>
            <small>{'年月日时'[i]}柱</small>
            <span className="brush">
              {k[0]}
              <br />
              {k[1]}
            </span>
          </div>
        ))}
      </div>
    )
  if (x.rows)
    return (
      <div className="geo-chart">
        {x.rows.map((row: number[], i: number) => (
          <div key={i} className={i === 14 ? 'judge' : ''}>
            <small>
              {
                [
                  '母一',
                  '母二',
                  '母三',
                  '母四',
                  '女一',
                  '女二',
                  '女三',
                  '女四',
                  '侄一',
                  '侄二',
                  '侄三',
                  '侄四',
                  '右证',
                  '左证',
                  '判官',
                  '调停',
                ][i]
              }
            </small>
            {row.map((n, j) => (
              <span key={j}>{n === 2 ? '• •' : '•'}</span>
            ))}
            <b>{x.names[i]}</b>
          </div>
        ))}
      </div>
    )
  if (x.poem)
    return (
      <div className="poem">
        <Sun />
        <p className="brush">{x.poem}</p>
        <Sun />
      </div>
    )
  return <Artifact i={byId[id].icon} />
}
function Extras({ p }: { p: Reading }) {
  const items = p.extras || []
  const [limit, show] = useState(12)
  return (
    <>
      {p.custom?.coins?.length === 6 && (
        <details className="fold">
          <summary>六次掷钱记录</summary>
          <div className="coin-rows">
            {p.custom.coins.map((d: any, i: number) => (
              <div className="made" key={i}>
                <span>{['初', '二', '三', '四', '五', '上'][i]}爻</span>
                <Yao v={d.total} />
                <small>
                  {d.coins.join(' + ')} = {d.total}
                </small>
                <span>{yaoNames[d.total]}</span>
              </div>
            ))}
          </div>
        </details>
      )}
      {p.custom?.hits && (
        <div className="hit-seq">
          {p.custom.hits.map((r: number[], i: number) => (
            <div key={i}>
              {'上中下'[i]}　
              {r.map((v, j) => (
                <span key={j}>{v ? '●' : '○'}</span>
              ))}
            </div>
          ))}
        </div>
      )}
      {items.length > 0 && (
        <div className={'ex-list ' + (p.id === 'calendar' ? 'cal-list' : '')}>
          {items.slice(0, limit).map(([a, b], i) => (
            <div key={i}>
              <h4>{a}</h4>
              <p>{b}</p>
            </div>
          ))}
          {limit < items.length && (
            <button className="link" onClick={() => show(limit + 24)}>
              展开更多（剩余 {items.length - limit} 项）
              <ChevronDown size={16} />
            </button>
          )}
        </div>
      )}
    </>
  )
}
const autoOpen = [
  'bazi',
  'ziwei',
  'astrolabe',
  'qimen',
  'liuyao',
  'meihua',
  'human-design',
  'maya',
  'astrolabe-synastry',
  'ziwei-synastry',
  'bazi-synastry',
  'vedic',
  'qizheng',
  'almanac',
  'chinese-name',
  'chinese-naming',
  'character-query',
  'residential',
  'bazhai',
  'xuankong',
  'yapai',
  'liuren',
  'jinkoujue',
  'horary',
]
function Detailed({ p }: { p: Reading }) {
  const [show, open] = useState(autoOpen.includes(p.id)),
    [wide, enlarge] = useState(false)
  useEffect(() => {
    if (!wide) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') enlarge(false)
    }
    document.addEventListener('keydown', esc)
    const before = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', esc)
      document.body.style.overflow = before
    }
  }, [wide])
  return (
    <div className={'charts panel ' + (wide ? 'full' : '')}>
      <div className="chart-header">
        <button
          className="open-chart"
          aria-expanded={show}
          onClick={() => {
            open(!show)
            if (wide) enlarge(false)
          }}
        >
          <ScrollText size={18} />
          {show ? '完整盘面与依据' : '展开完整盘面与依据'}
          <ChevronDown size={16} className={show ? 'up' : ''} />
        </button>
        {show && (
          <button className="link" onClick={() => enlarge(!wide)}>
            {wide ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            {wide ? '还原' : '放大'}
          </button>
        )}
      </div>
      {show && (
        <Boundary limited>
          <Suspense fallback={<Loading message="正在载入详盘…" />}>
            <Chart p={p} />
          </Suspense>
        </Boundary>
      )}
    </div>
  )
}
function Part({ p }: { p: Reading }) {
  const lines = Array.from(
    new Set(
      p.lines?.filter((s) => s && s !== p.body && s !== p.tip && s !== p.custom?.poem && !p.tags.includes(s)) ||
        [],
    ),
  )
  return (
    <>
      <section className={'panel part part-' + p.id}>
        {p.cards ? (
          <CardReading p={p} />
        ) : (
          <>
            <div className="response">
              <div className="answer-art">
                <Special p={p} />
              </div>
              <div className="answer-copy">
                <div className="small-label">{p.caption || readingLabel(p.id)}</div>
                <h2 className="brush">{p.title}</h2>
                <div className="badge-row">
                  {p.tags.map((a, i) => (
                    <span key={i}>{a}</span>
                  ))}
                </div>
                <p>{p.body}</p>
                {p.tip && p.tip !== p.body && <p className="callout">{p.tip}</p>}
              </div>
            </div>
          </>
        )}
        <Extras p={p} />
        {!p.cards && lines.length > 0 && !!p.board && (
          <details className="fold">
            <summary>更多结果摘要</summary>
            {lines.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
          </details>
        )}
        {p.source && <p className="source-note">{p.source}</p>}
      </section>
      {p.board && <Detailed p={p} />}
    </>
  )
}
export function comparison(rec: Entry) {
  const items = rec.parts,
    list = items.map((m) => m.title).join('、')
  if (rec.combineMode === 'birth') {
    const v = items.map((x) => x.tags[0]).filter(Boolean)
    return (
      '把「' +
      v.join('」「') +
      '」放在一起，想想其中哪一个更像日常的自己，哪一个更接近在他人面前的表现。可以用一件最近发生的事分别核对。'
    )
  }
  return (
    '这次出现了' +
    list +
    '。先从' +
    readingLabel(items[0].id) +
    '的提示找出一个可行动的方向，再用' +
    readingLabel(items[1].id) +
    '检查其中可能忽略的条件。' +
    (items.length > 2 ? '最后对照其余结果，看看有没有另一种解释。' : '')
  )
}
export function Result({ entry, again }: { entry: Entry; again: (e: Entry) => void }) {
  const { go, entries, save, selected, notify, saveDaily } = useX(),
    [i, choose] = useState(0)
  const latest = entries.find((e) => e.id === entry.id)
  const [rec, change] = useState(latest || entry),
    [note, edit] = useState(rec.note),
    [writing, write] = useState(false)
  const p = rec.parts[i],
    multi = rec.parts.length > 1
  const ref = useRef<HTMLTextAreaElement>(null)
  const saved = !!latest,
    dirty = note !== rec.note
  async function store() {
    write(true)
    const v = { ...rec, note }
    if (await save(v, true)) {
      change(v)
      selected(v)
      if (v.daily === localDate()) saveDaily(v)
    }
    write(false)
  }
  function update(v: Entry) {
    change(v)
    selected(v)
    if (saved) void save(v)
    if (v.daily === localDate()) saveDaily(v)
  }
  return (
    <div className="subpage result-page">
      <Heading
        title={rec.label}
        sub={niceTime(rec.stamp)}
        aside={
          <button
            className={saved && !dirty ? 'soft compact' : 'solid compact'}
            disabled={writing}
            onClick={() => {
              if (saved && !dirty) {
                go('journal')
              } else store()
            }}
          >
            {saved && !dirty ? <Check size={16} /> : <BookMarked size={16} />}
            {saved && !dirty ? '已存手记' : '存入手记'}
          </button>
        }
      />
      {rec.question && (
        <div className="q-summary">
          <Sun />「{rec.question}」
        </div>
      )}
      {multi && (
        <section className="compare-section panel">
          <h2 className="section-head">
            <Sun />
            合参总览
          </h2>
          <p>{comparison(rec)}</p>
          <div className="compare-grid">
            {rec.parts.map((v, k) => (
              <button
                key={k}
                aria-pressed={i === k}
                className={k === i ? 'active' : ''}
                onClick={() => choose(k)}
              >
                <div>
                  <Artifact i={byId[v.id].icon} />
                  {readingLabel(v.id)}
                </div>
                <strong>{v.title}</strong>
                <p>{v.body}</p>
              </button>
            ))}
          </div>
          <div className="hint">点选上方任意结果，下方会切换到对应的详细解读。</div>
        </section>
      )}
      <Boundary key={p.id} limited>
        <Part p={p} />
      </Boundary>
      <section className="actions-strip">
        <CopyBtn title="复制结果" value={packText({ ...rec, note })} />
        <button
          className="soft"
          onClick={() => {
            download(
              '星笺-' + rec.label + '-' + localDate(new Date(rec.stamp)) + '.txt',
              packText({ ...rec, note }),
            )
            notify('已生成文本文件')
          }}
        >
          <FileDown size={16} />
          导出文字
        </button>
        {p.cards && (
          <button className="soft" onClick={() => go('library/' + p.id)}>
            <BookOpen size={16} />
            查看牌典
          </button>
        )}
        <button className="soft" onClick={() => (rec.daily ? go('method/tarot') : again(rec))}>
          <RotateCcw size={16} />
          {rec.daily ? '自由抽牌' : '再算一次'}
        </button>
      </section>
      <section className="panel journal-note">
        <h2 className="section-head">
          <NotebookPen size={18} />
          写下手记
        </h2>
        <textarea
          ref={ref}
          maxLength={5000}
          rows={3}
          value={note}
          placeholder="哪些地方与你的感受相符？记录一下，留给以后的自己。"
          onChange={(e) => edit(e.target.value)}
        />
        <div className="label-line">
          <span className="hint">
            {dirty ? '手记有未保存的修改' : saved ? '已保存在当前浏览器' : '保存后可以在手记中再次查看'}
          </span>
          <button className="soft compact" disabled={writing || (saved && !dirty)} onClick={store}>
            {writing ? '保存中…' : dirty ? '保存手记' : saved ? '已保存' : '加入手记'}
          </button>
        </div>
        <Assist entry={rec} onChange={update} />
      </section>
      <p className="disclaimer">
        解读基于传统文化与牌义资料，用于娱乐或自我观察。涉及健康、财务或其他重要决定，请以现实信息和专业意见为准。
      </p>
    </div>
  )
}
export function Missing() {
  const { go } = useX()
  return (
    <Blank title="这份记录不在当前设备" text="未保存的结果会在刷新后清除。">
      <button className="solid" onClick={() => go('home')}>
        回到探索
      </button>
    </Blank>
  )
}
