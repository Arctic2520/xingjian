import { createRoot } from 'react-dom/client'
import { useState, useEffect, Suspense } from 'react'
import '../src/styles/tailwind.css'
import '../src/styles/tokens.css'
import '../star/look.css'
import { Boundary } from '../star/ui'
import { tools } from '../star/catalog'
import { sample } from './fixtures'
import { compute } from '../star/compute'
import { deckOf, type Reading } from '../star/core'
import { getReactBoardRegistration } from '../src/app/components/boards/shared/board-registry'
import Chart from '../star/board'
import { CardReading } from '../star/library'
import { cityList } from '../star/places'
function Bench() {
  const [rows, push] = useState<string[]>([]),
    [now, set] = useState<Reading>(),
    [status, update] = useState('正在运行'),
    [bad, badges] = useState<string[]>([])
  useEffect(() => {
    async function run() {
      const fails: string[] = []
      let boards = 0
      try {
        const cities = await cityList()
        if (cities.length < 1000 || cities.some((a) => !Number.isFinite(a.lat) || !Number.isFinite(a.lon)))
          throw Error('地理资料不完整')
      } catch (e: any) {
        fails.push('城市 ' + e.message)
      }
      for (const t of tools) {
        try {
          const f = sample(t.id)
          const r = await compute(t.id, f)
          if (!r.title || !r.body) throw Error('无解读')
          if (t.deck) await deckOf(t.id)
          if (r.board) {
            const reg = getReactBoardRegistration(t.id)
            if (!reg) throw Error('无盘面组件')
            await reg.preload()
            boards++
          }
          set(r)
          let text = ''
          for (let i = 0; i < 90; i++) {
            await new Promise<void>((ok) => requestAnimationFrame(() => ok()))
            const area = document.querySelector<HTMLElement>('#specimen')
            text = area?.innerText?.trim() || ''
            if (text.length > 3 && !/正在绘制|正在展开|正在载入|正在加载/.test(text)) break
          }
          if (text.length < 4 || /未能加载|加载失败|刷新页面重试|暂时无法显示|出错了|NaN|undefined/.test(text))
            throw Error('渲染异常 ' + text.slice(0, 58))
          push((prev) => [...prev, t.title + '　✓　' + r.title.slice(0, 28)])
        } catch (e: any) {
          fails.push(t.title + ' ' + String(e.message).slice(0, 160))
          badges([...fails])
        }
      }
      set(undefined)
      badges([...fails])
      update('校验完成 · 共 ' + tools.length + ' 种 · ' + boards + ' 张详盘 · ' + fails.length + ' 项异常')
    }
    void run()
  }, [])
  return (
    <>
      <h1>{status}</h1>
      <p>已通过 {rows.length} 项</p>
      {bad.map((v) => (
        <div key={v} style={{ color: 'salmon' }}>
          {v}
        </div>
      ))}
      {now && (
        <section key={now.id} id="specimen" className="panel">
          <Boundary limited>
            <Suspense fallback={null}>
              {now.board ? (
                <Chart p={now} />
              ) : now.cards ? (
                <CardReading p={now} />
              ) : (
                <p>
                  {now.title} {now.body}
                </p>
              )}
            </Suspense>
          </Boundary>
        </section>
      )}
      <ol>
        {rows
          .slice()
          .reverse()
          .map((v) => (
            <li key={v}>{v}</li>
          ))}
      </ol>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<Bench />)
