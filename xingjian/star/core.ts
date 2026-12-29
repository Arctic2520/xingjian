import { fileFor } from './files'
import { byId, decks } from './catalog'
import rawSpreads from './data/spreads.json'
import oracleSpreads from './data/oracles.json'

export type Person = {
  name: string
  date: string
  time: string
  zone: string
  gender: string
  city: string
  lat: string
  lon: string
  zoneId?: string
}
export const blankPerson = (): Person => ({
  name: '',
  date: '',
  time: '',
  zone: '8',
  gender: '',
  city: '',
  lat: '',
  lon: '',
})
export const personA = (): Person => ({
  name: '示例甲',
  date: '1990-05-15',
  time: '14:30',
  gender: 'female',
  city: '北京市',
  lat: '39.9042',
  lon: '116.4074',
  zone: '8',
})
export const personB = (): Person => ({
  name: '示例乙',
  date: '1992-08-12',
  time: '09:00',
  gender: 'male',
  city: '上海市',
  lat: '31.2304',
  lon: '121.4737',
  zone: '8',
})
export type Form = { question: string; p: Person; p2: Person; [key: string]: any }
export type Branch = { text: string; roles?: Record<string, string>; topic?: Record<string, string> }
export type Card = {
  name: string
  alt: string
  cat: string
  keys: string[]
  intro?: string
  up: Branch
  down?: Branch | null
  tip?: string
}
export type Spread = {
  key: string
  name: string
  description: string
  positions: { name: string; role?: string; meaning?: string }[]
}
export type Choice = { i: number; reversed: boolean }
export type NoteItem = { type: 'text' | 'image'; name: string; text: string }
export type Reading = {
  id: string
  title: string
  caption?: string
  tags: string[]
  body: string
  tip?: string
  lines?: string[]
  board?: any
  custom?: any
  cards?: Choice[]
  spread?: string
  topic?: string
  extras?: [string, string][]
  source?: string
}
export type Entry = {
  id: string
  stamp: number
  question: string
  label: string
  note: string
  pin: boolean
  parts: Reading[]
  daily?: string
  detail?: string
  dialog?: { role: 'user' | 'assistant'; content: string }[]
  input?: Form
  key?: string
  combineMode?: string
}
export const pad = (i: number) => String(i).padStart(2, '0')
export function localDate(d = new Date()) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
}
export function dayMore(count: number) {
  const d = new Date()
  d.setDate(d.getDate() + count)
  return localDate(d)
}
export const timeCN = (d = new Date()) => new Date(d.getTime() + 28800000).toISOString().slice(0, 16)
export function niceTime(t: number) {
  let d = new Date(t)
  return localDate(d).replace(/-/g, '.') + '  ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
}
export const uid = () =>
  Date.now().toString(36) +
  '-' +
  Array.from(crypto.getRandomValues(new Uint32Array(2)))
    .map((k) => k.toString(36))
    .join('-')
export function rand(n: number) {
  if (!Number.isSafeInteger(n) || n < 1 || n > 0xffffffff) throw Error('随机范围无效')
  const limit = Math.floor(4294967296 / n) * n
  let value = 0
  do {
    value = crypto.getRandomValues(new Uint32Array(1))[0]
  } while (value >= limit)
  return value % n
}
export function shuffle(n: number) {
  const order = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = rand(i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}
export const toss = () => {
  const coins = [2 + rand(2), 2 + rand(2), 2 + rand(2)]
  return { coins, total: coins.reduce((s, a) => s + a, 0) }
}
export function initialForm(id: string, person?: Person): Form {
  const current = new Date().getFullYear()
  return {
    question: '',
    p: { ...(person || blankPerson()) },
    p2: blankPerson(),
    spread: id === 'tarot' ? 'three_card' : 'three',
    reversal: true,
    topic: 'general',
    year: current,
    startYear: Math.max(1900, current - 100),
    endYear: current,
    reference: localDate(),
    from: localDate(),
    to: dayMore(6),
    at: '',
    event: 'move',
    period: 2008,
    mountain: '子',
    degree: '',
    reading: 'door-to-interior',
    book: '观音灵签',
    draw: 'random',
    no: '',
    method: id === 'liuyao' ? 'coins' : 'time',
    value: '',
    type: 'general',
    surnameLength: 1,
    nameLength: 2,
    style: 'general',
    relation: 'general',
    nums: ['', '', ''],
    house: 7,
    qimen: 'zhuanpan',
    scope: 'hour',
    manual: [7, 7, 7, 7, 7, 7],
    pillars: ['', '', '', ''],
    hexagram: 'random',
    throws: [],
    unknown: false,
  }
}
const spread = (key: string, name: string, description: string, positions: string): Spread => ({
  key,
  name,
  description,
  positions: positions.split(' ').map((name) => ({ name })),
})
const standard = [
  spread('single', '单张指引', '把注意力放在眼前的一件事上。', '核心提示'),
  spread('three', '三张牌阵', '按次序观察局面、阻力和下一步。', '现状 阻力 建议'),
]
export const allSpreads: Record<string, Spread[]> = {
  tarot: rawSpreads,
  oracle: oracleSpreads,
  lenormand: [
    standard[0],
    spread('three', '三牌事件线', '顺次阅读三张相邻的牌。', '起因 现状 走向'),
    spread('five', '五牌直线', '中间一张是主题，两侧一一对照。', '远因 近因 核心 近景 远景'),
    spread(
      'nine',
      '九宫格',
      '中间一张为主题，横看时间，纵看处境。',
      '过去想法 当下想法 后续想法 过去现实 核心主题 后续现实 过去基础 当下基础 后续基础',
    ),
    spread(
      'grand',
      '大桌牌阵',
      '36 张牌按四行八列和最后四张排列。可依人物牌、相邻牌与宫位读图。',
      Array.from({ length: 36 }, (_, i) => '第' + (i + 1) + '宫').join(' '),
    ),
  ],
  runes: [
    spread('single', '一枚符文', '只看一件事的核心。', '指引'),
    spread('three', '三符流转', '看清现状、阻力和可用的办法。', '现状 阻力 建议'),
    spread('five', '五符十字', '同时考虑自身和环境。', '来处 当前 阻力 支持 走向'),
    spread(
      'nine',
      '九符阵',
      '分三层梳理问题。',
      '过往根基 当前根基 可能根基 过往处境 当下核心 未来处境 过往想法 当下想法 未来想法',
    ),
  ],
  'ziwei-cards': [
    ...standard,
    spread('five', '五方星阵', '从不同角度看当下的局面。', '核心 自身 外缘 难点 突破'),
    spread(
      'twelve',
      '十二宫星阵',
      '为十二个生活领域各抽一张星牌。',
      '命宫 兄弟 夫妻 子女 财帛 疾厄 迁移 交友 官禄 田宅 福德 父母',
    ),
  ],
}
export function findSpread(id: string, key: string) {
  return allSpreads[id].find((s) => s.key === key) ?? allSpreads[id][0]
}
export async function deckOf(id: string): Promise<Card[]> {
  if (id === 'tarot') return (await import('./data/tarot.json')).default as unknown as Card[]
  const o = (await import('./data/cards.json')).default
  return (o as any)[id]
}
export function imagePath(id: string, i = -1) {
  return fileFor('./cards/' + id + '/' + (i < 0 ? 'back' : String(i + 1).padStart(3, '0')) + '.webp')
}
export const deckCounts: Record<string, number> = {
  tarot: 78,
  lenormand: 36,
  runes: 24,
  'ziwei-cards': 28,
  oracle: 60,
}
export function startDraw(id: string, rev: boolean): Choice[] {
  return shuffle(deckCounts[id]).map((i) => ({
    i,
    reversed: rev && (id === 'tarot' || id === 'runes') && rand(2) === 1,
  }))
}
export const orientation = (id: string, c: Card, x: Choice) =>
  c.down ? (x.reversed ? '逆位' : '正位') : id === 'runes' ? '对称' : ''
export function cardText(c: Card, x: Choice, pos: Spread['positions'][number], topic = 'general') {
  const meaning = x.reversed && c.down ? c.down : c.up
  const role = meaning.roles?.[pos?.role || 'message']
  const subject = meaning.topic?.[topic]
  return { core: meaning.text, role: role || c.tip, subject }
}
export async function readCards(id: string, f: Form, hand?: Choice[]): Promise<Reading> {
  const spread = findSpread(id, f.spread)
  const d = await deckOf(id)
  const n = spread.positions.length
  const chosen = (hand || startDraw(id, f.reversal))
    .slice(0, n)
    .map((x) => ({ i: x.i, reversed: !!(d[x.i].down && x.reversed) }))
  if (chosen.length !== n || new Set(chosen.map((x) => x.i)).size !== n) throw Error('请选足牌阵所需的数量')
  const shown = chosen.map((x) => d[x.i])
  const readings = chosen.map((x, i) => cardText(shown[i], x, spread.positions[i], f.topic))
  const focus =
    ['nine', 'five'].includes(spread.key) && id === 'lenormand' ? Math.floor(n / 2) : n === 3 ? 1 : 0
  const focusCard = shown[focus],
    rev = chosen[focus].reversed
  let title = n === 1 ? focusCard.name : spread.name
  let tags = chosen.map((x, i) => shown[i].name + (x.reversed ? '（逆位）' : ''))
  let body = readings[focus].role || readings[focus].core
  const lines = chosen.map(
    (x, i) =>
      spread.positions[i].name +
      ' · ' +
      shown[i].name +
      ' ' +
      orientation(id, shown[i], x) +
      '　' +
      (readings[i].role || readings[i].core),
  )
  let extras: [string, string][] = []
  if (id === 'lenormand' && n > 1) {
    const fixed: any = (await import('./data/cards.json')).default.fixed
    for (let i = 0; i < n - 1; i++) {
      const l = shown[i],
        r = shown[i + 1],
        a = l.name + '+' + r.name,
        b = r.name + '+' + l.name
      if (fixed[a] || fixed[b]) extras.push([l.name + ' ＋ ' + r.name, fixed[a] || fixed[b]])
    }
    if (n === 3)
      body =
        '以「' +
        shown[1].name +
        '」为中心，前一张带来「' +
        shown[0].keys[0] +
        '」的线索，后一张把注意力引向「' +
        shown[2].keys[0] +
        '」。' +
        shown[1].up.text
  }
  if (id === 'tarot' && n > 1) {
    const counts: Record<string, number> = {}
    shown.forEach((c) => (counts[c.cat] = (counts[c.cat] || 0) + 1))
    const [major, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
    const follow: Record<string, string> = {
      大阿卡纳: '这次的问题牵涉到什么更长远的选择？',
      权杖: '你最愿意把时间和精力放在哪一步？',
      钱币: '盘点能使用的时间、物资和技能。',
      宝剑: '先理清信息，找出需要谈明白的地方。',
      圣杯: '留意哪些感受已经表达，哪些还留在心里。',
    }
    if (count > 1 && count * 2 >= n)
      extras.push(['牌组重心', n + ' 张牌里有 ' + count + ' 张' + major + '。' + follow[major]])
    if (n === 3)
      body = '从「' + tags[0] + '」到「' + tags[2] + '」，中间的「' + tags[1] + '」值得停下来看看。' + body
    else
      body =
        '先看「' +
        spread.positions[focus].name +
        '」的' +
        focusCard.name +
        (rev ? '逆位' : '正位') +
        '。' +
        body
  }
  return {
    id,
    title,
    caption: spread.name,
    tags,
    body,
    lines,
    extras,
    cards: chosen,
    spread: spread.key,
    topic: f.topic,
    tip: n === 1 ? readings[0].core : readings[n - 1].subject,
  }
}
export function readingLabel(id: string) {
  return byId[id]?.title || '星笺'
}
export function entryOf(parts: Reading[], f: Form, label?: string): Entry {
  return {
    id: uid(),
    stamp: Date.now(),
    question: f.question.trim(),
    label: label || readingLabel(parts[0].id),
    note: '',
    pin: false,
    parts,
  }
}
export const packText = (rec: Entry, short = false) =>
  [
    rec.label + ' · ' + niceTime(rec.stamp),
    rec.question && '「' + rec.question + '」',
    ...rec.parts.flatMap((x) => [
      readingLabel(x.id) + ' ｜ ' + x.title,
      x.caption !== x.title ? x.caption : '',
      x.tags.join(' · '),
      x.body,
      x.tip,
      ...(x.lines || []).slice(0, short ? 12 : 80),
      ...(x.extras || []).map(([a, b]) => a + '　' + b),
      '',
    ]),
    !short && rec.note ? '我的手记　' + rec.note : '',
    !short && rec.dialog?.length
      ? rec.dialog.map((d) => (d.role === 'user' ? '问　' : '答　') + d.content).join('\n')
      : '',
  ]
    .filter((s) => typeof s === 'string' && s.trim())
    .join('\n')
export const isDeck = (id: string) => decks.includes(id)
