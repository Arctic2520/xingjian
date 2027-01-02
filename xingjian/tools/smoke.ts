import { tools, decks, chooseTools, bornTools } from '../star/catalog'
import { allSpreads, readCards, deckOf, deckCounts, type Form } from '../star/core'
import { compute } from '../star/compute'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ReadingNotice, readingNotice } from '../star/notice'
import { geomancy } from '../star/quick'
import assert from 'node:assert/strict'
import { imagePath, initialForm, entryOf, personA } from '../star/core'
import { layouts } from '../star/layouts'
import { offsetOf, cityList } from '../star/places'
import { backup, loadBackup, aiUrl } from '../star/storage'
import { toInput, validate } from '../star/compute'
// Keep the public warning readable before opening details, and in sync with both READMEs.
{
  const compact = renderToStaticMarkup(createElement(ReadingNotice))
  const summary = compact.split('</summary>')[0]
  for (const text of [readingNotice.title, readingNotice.caution, readingNotice.principle])
    assert.ok(summary.includes(text))
  const full = renderToStaticMarkup(createElement(ReadingNotice, { full: true }))
  assert.ok(!full.includes('<details'))
  const docs = [readFileSync('README.md', 'utf8')]
  if (existsSync('../xingjian/package.json') && existsSync('../README.md'))
    docs.push(readFileSync('../README.md', 'utf8'))
  for (const text of Object.values(readingNotice)) {
    assert.ok(compact.includes(text) && full.includes(text))
    assert.ok(docs.every((doc) => doc.includes(text)))
  }
}
let count = 0,
  failed = 0
const dir = process.env.DUMP
if (dir) mkdirSync(dir, { recursive: true })
import { sample } from './fixtures'
async function test(id: string, data: Partial<Form> = {}) {
  let f = { ...sample(id), ...data }
  try {
    const v = await compute(id, f)
    assert(
      v.title &&
        v.body &&
        !JSON.stringify([v.title, v.tags, v.body, v.tip, v.extras]).match(
          /undefined|nullnull|NaN|\[object Object\]/,
        ),
      '结果说明存在空值 ' + JSON.stringify([v.title, v.tags, v.body, v.tip]).slice(0, 400),
    )
    const entry = entryOf([v], f)
    entry.note = '回读手记的测试'
    entry.input = f
    const saved = backup([entry])
    assert.equal(loadBackup(saved, [])[0].parts[0].title, v.title, '手记备份未能回读')
    assert.equal(loadBackup(saved, [entry]).length, 0, '重复手记没有跳过')
    if (dir) writeFileSync(dir + '/' + id + '.json', JSON.stringify(v))
    console.log('OK', id, v.title.slice(0, 50), String(v.body).slice(0, 34))
    count++
    return v
  } catch (e: any) {
    failed++
    console.error(
      'FAIL',
      id,
      JSON.stringify(data).slice(0, 100),
      e?.message?.slice(0, 370),
      e?.stack?.split('\n').slice(1, 3).join(' '),
    )
    return undefined
  }
}
for (const { id } of tools) await test(id)
if (!dir) {
  for (const id of decks) {
    const cards = await deckOf(id)
    assert.equal(cards.length, deckCounts[id])
    assert.equal(new Set(cards.map((c) => c.name)).size, cards.length)
    for (let i = -1; i < cards.length; i++) assert(existsSync('static/' + imagePath(id, i)))
    for (const s of allSpreads[id]) {
      const f = sample(id)
      f.spread = s.key
      const r = await readCards(id, f)
      assert.equal(r.cards?.length, s.positions.length)
      assert.equal(new Set(r.cards?.map((e) => e.i)).size, s.positions.length)
      assert(!r.cards?.some((x) => x.reversed && !cards[x.i].down))
      count++
    }
  }
  for (const [id, v] of [
    ['bazi', { unknown: true }],
    ['liuyao', { method: 'manual', manual: [7, 7, 7, 7, 7, 7] }],
    ['liuyao', { method: 'yarrow' }],
    ['meihua', { method: 'random' }],
    ['meihua', { method: 'number', value: '168' }],
    ['meihua', { method: 'sound', value: '5' }],
    ['xiaoliuren', { method: 'number', nums: [3, 7, 8] }],
    ['qimen', { qimen: 'feipan' }],
    ['ssgw', { draw: 'manual', no: 92 }],
    ['lingqian', { draw: 'manual', no: 100 }],
    ['zhouyi', { hexagram: '0' }],
    ['numerology', { value: '' }],
    ['dream', { value: '梦见小狗' }],
  ] as [string, Partial<Form>][])
    await test(id, v)
  for (let i = 0; i < 300; i++)
    assert.equal(geomancy().custom.rows[14].reduce((s: number, w: number) => s + w, 0) % 2, 0)
  for (const id of [...chooseTools, ...bornTools]) {
    assert(tools.find((t) => t.id === id))
    const f = initialForm(id, bornTools.includes(id) ? personA() : undefined)
    const reading = await compute(id, f)
    assert(reading.title && reading.body, '合参缺少解读 ' + id)
    count++
  }
  for (const [k, map] of Object.entries(layouts)) {
    const [deck, spread] = k.split('/')
    assert.equal(map.points.length, allSpreads[deck].find((p) => p.key === spread)?.positions.length, k)
    for (const [x, y] of map.points)
      assert(
        x >= map.size / 2 &&
          x + map.size / 2 <= 100 &&
          y >= map.size * 0.75 &&
          y + map.size * 0.75 <= map.height,
        k,
      )
    for (const path of map.lines || []) for (const p of path) assert(map.points[p], k)
  }
  assert.equal(offsetOf('America/New_York', '2024-01-01', '17:22'), '-5')
  assert.equal(offsetOf('America/New_York', '2024-06-01', '12:30'), '-4')
  assert.equal(offsetOf('America/New_York', '2024-03-10', '02:30'), '')
  assert.equal(offsetOf('America/New_York', '2024-11-03', '01:30'), '')
  assert.equal(offsetOf('Asia/Kathmandu', '2024-01-01', '17:22'), '5.75')
  assert.equal(offsetOf('Asia/Shanghai', '2024-01-01', '00:00'), '8')
  const cities = await cityList()
  assert(
    cities.length > 3000 &&
      cities.every(
        (c) =>
          Number.isFinite(c.lat) && Math.abs(c.lat) <= 90 && Number.isFinite(c.lon) && Math.abs(c.lon) <= 180,
      ),
  )
  assert.throws(() => validate('bazi', { ...sample('bazi'), p: { ...personA(), date: '2010-02-29' } }))
  assert.throws(() => validate('bazi', { ...sample('bazi'), p: { ...personA(), zone: '' }, unknown: true }))
  const f = sample('horary')
  f.at = '2024-01-01T00:15'
  f.p.zone = '5.75'
  assert.equal((await toInput('horary', f)).divinationTime, '2023-12-31T18:30:00Z')
  assert.throws(() => aiUrl('http://example.org/'))
  assert.throws(() => aiUrl('https://user:xx@example.org/'))
  assert.throws(() => loadBackup('{"app":"Xingjian","version":1,"entries":[{}]}', []))
  const three = sample('tarot')
  const original = await readCards('tarot', three, [
    { i: 0, reversed: true },
    { i: 1, reversed: false },
    { i: 2, reversed: true },
  ])
  const e = entryOf([original], three)
  assert.equal(original.cards?.[0]?.reversed, true)
  assert.equal(original.cards?.[1]?.reversed, false)
  original.cards![0].i = 78
  assert.throws(() => loadBackup(backup([e]), []))
  console.log('地点', cities.length, '空间牌阵', Object.keys(layouts).length, '备份、输入校验与夏令时检查通过')
}
console.log('END', tools.length, 'tools', count, 'passed', failed, 'failed')
if (failed) process.exitCode = 1
