import { byId, castTools, decks, years } from './catalog'
import { timeCN, rand, readCards, type Person, type Form, type Reading, type Choice } from './core'
import { describe } from './describe'
const localTools = ['mo', 'geomancy', 'astro-dice', 'numerology', 'lingqian', 'qijing', 'dream']
export const err = (m: string): never => {
  throw new Error(m)
}
function integer(v: any, min: number, max: number, what: string) {
  if (String(v ?? '').trim() === '' || !Number.isInteger(+v) || +v < min || +v > max)
    err('请填写' + min + ' 至 ' + max + ' 之间的' + what + '。')
  return Number(v)
}
export function checkPerson(p: Person, { birth = true, gender = false, exact = true, where = false } = {}) {
  if (birth) {
    if (
      !p.date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(p.date) ||
      p.date < '1900-01-01' ||
      p.date > '2100-12-31' ||
      Number.isNaN(Date.parse(p.date)) ||
      new Date(p.date).toISOString().slice(0, 10) !== p.date
    )
      err('请填写有效的公历出生日期，范围为 1900 至 2100 年。')
    if (exact && !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(p.time))
      err('请填写出生时间，按出生地的钟表记录输入。')
    if (gender && !['female', 'male'].includes(p.gender)) err('请选择排盘采用的性别。')
  }
  if (
    (exact || where) &&
    (!p.zone.trim() ||
      !Number.isFinite(+p.zone) ||
      +p.zone < -12 ||
      +p.zone > 14 ||
      !Number.isInteger(+p.zone * 60))
  )
    err('请填写有效的 UTC 时差，例如中国标准时间为 8。')
  if (
    where &&
    (!p.lat.trim() ||
      !p.lon.trim() ||
      !Number.isFinite(+p.lat) ||
      !Number.isFinite(+p.lon) ||
      Math.abs(+p.lat) > 90 ||
      Math.abs(+p.lon) > 180)
  )
    err('请选择城市或手动填写正确的经纬度。')
}
export function validate(id: string, f: Form) {
  const m = byId[id]
  if (!m) err('没有找到所选方法。')
  if (m.people || m.where) {
    const conditions = {
      birth: m.people > 0,
      exact: m.exact && !(id === 'bazi' && f.unknown),
      gender: m.gender,
      where: m.where,
    }
    checkPerson(f.p, conditions)
    if (id === 'bazi' && f.unknown) checkPerson(f.p, { birth: false, where: false, exact: true })
    if (m.paired)
      try {
        checkPerson(f.p2, conditions)
      } catch (e: any) {
        err('第二位的资料还需补充。' + e.message)
      }
  }
  if (years.includes(id) || id === 'numerology') integer(f.year, 1900, 2100, '年份')
  if (['xuankong', 'residential'].includes(id)) integer(f.period, 1900, 2100, '建成年份')
  if (
    ['bazhai', 'residential'].includes(id) &&
    (!String(f.degree).trim() || !Number.isFinite(+f.degree) || +f.degree < 0 || +f.degree >= 360)
  )
    err('请填写 0 至 359.99 度的方位角。')
  if (id === 'almanac') {
    if (!f.from || !f.to || f.from > f.to) err('结束日期应与开始日期相同或更晚。')
    if (Date.parse(f.to) - Date.parse(f.from) > 86400000 * 30) err('每次最多比较 31 天，请缩短日期范围。')
  }
  if (['fortune', 'xuankong'].includes(id) && !f.reference) err('请选择要查看的日期。')
  if (id === 'fortune' && f.reference < f.p.date) err('查看日期不能早于出生日期。')
  if (['lingqian', 'ssgw'].includes(id) && f.draw === 'manual')
    integer(
      f.no,
      1,
      id === 'ssgw' ? 92 : f.book.includes('四十一') ? 41 : f.book.includes('六十四') ? 64 : 100,
      '签号',
    )
  if (id === 'xiaoliuren' && f.method === 'number')
    f.nums.forEach((v: string) => integer(v, 1, 999999, '起课数字'))
  if (id === 'meihua' && ['number', 'sound'].includes(f.method)) integer(f.value, 1, 99999999, '正整数')
  if (id === 'bazi-reverse') {
    for (const t of f.pillars)
      if (!/^[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]$/.test(t)) err('请依次填写两字干支，例如甲辰。')
    integer(f.startYear, 1900, 2100, '起始年份')
    integer(f.endYear, 1900, 2100, '结束年份')
    if (+f.startYear > +f.endYear) err('起始年份不能晚于结束年份。')
  }
  const v = String(f.value).trim()
  if (
    ['zhuge', 'chinese-name', 'chinese-naming', 'character-query'].includes(id) &&
    (!v || !/^\p{Script=Han}+$/u.test(v))
  )
    err('这里只接受中文汉字，请检查输入。')
  if (id === 'zhuge' && [...v].length !== 3) err('请写下恰好三个汉字。')
  if (id === 'chinese-name' && ([...v].length <= +f.surnameLength || v.length > 8))
    err('请同时填写姓和名，并核对姓氏长度。')
  if (id === 'chinese-naming' && v.length > 2) err('请填写单姓或双字复姓。')
  if (id === 'number-energy' && !v) err('请填写要分析的编号。')
  if (id === 'dream' && !v) err('请填写一个梦里的事物。')
}
const dateParts = (s: string) => {
  const [year, month, day] = s.split('-').map(Number)
  return { year, month, day }
}
function person(v: Person, name: string) {
  const date = dateParts(v.date),
    [hour, minute, second = 0] = v.time.split(':').map(Number),
    clock = { hour, minute, second },
    zone = { timezone: +v.zone }
  const birth = { ...date, clock: { kind: 'exact', ...clock }, ...zone },
    loc = { latitude: +v.lat, longitude: +v.lon }
  const solar = { ...date, ...clock, ...zone },
    astro = { ...solar, ...loc }
  return { date, birth, loc, solar, astro, gender: v.gender, name: v.name.trim() || name }
}
function withZone(s: string, zone: number) {
  const v = new Date(Date.parse(s + (s.length === 16 ? ':00' : '') + 'Z') - zone * 3600000)
  if (!Number.isFinite(v.getTime())) return err('请填写有效的日期和时间。')
  return v.toISOString().replace('.000Z', 'Z')
}
export async function toInput(id: string, f: Form, now = new Date()) {
  const a = person(f.p, '甲'),
    b = person(f.p2, '乙')
  const { date, birth, gender, name, loc, astro, solar } = a
  const nowTime = new Date(Math.floor(now.getTime() / 1000) * 1000).toISOString().replace('.000Z', 'Z')
  const x: any = {
    question: f.question.trim() || '请解读' + byId[id].title + '的主要信息。',
    currentTime: nowTime,
  }
  if (castTools.includes(id) && id !== 'instant')
    x.divinationTime = f.at ? withZone(f.at, id === 'horary' ? Number(f.p.zone) : 8) : nowTime
  const value = String(f.value).trim(),
    yr = +f.year
  const t = () => {
    switch (id) {
      case 'bazi':
        return f.unknown
          ? { birth: { ...birth, clock: { kind: 'unknown' } }, gender }
          : { birth, gender, referenceTime: nowTime }
      case 'ziwei':
      case 'bazi-ziwei':
        return { birth, gender, referenceTime: nowTime }
      case 'chenggu':
        return { birth }
      case 'bazi-synastry':
        return { person1: { name, ...birth }, person2: { name: b.name, ...b.birth }, relationship: f.relation }
      case 'ziwei-synastry':
        return {
          person1: { name, gender, birth },
          person2: { name: b.name, gender: b.gender, birth: b.birth },
          relationship: f.relation,
        }
      case 'astrolabe-synastry':
        return { person1: { name, ...astro }, person2: { name: b.name, ...b.astro } }
      case 'suyao':
        return { person1: { name, ...solar }, person2: { name: b.name, ...b.solar } }
      case 'astrolabe':
      case 'qizheng':
        return { birth: astro }
      case 'vedic':
      case 'human-design':
        return { birth: astro, referenceTime: nowTime }
      case 'maya':
        return { person1: { name, ...date } }
      case 'minglu':
        return { birth, gender, location: loc }
      case 'fortune':
        return {
          birth,
          gender,
          location: loc,
          target: dateParts(f.reference),
          scope: 'daily',
          ...(f.p.name.trim() ? { caseName: name } : {}),
        }
      case 'qimen-lifetime':
        return { birth: solar, gender, stagePolicy: { model: 'decadalGanzhi' } }
      case 'qimen':
        return { qimen: { method: f.qimen, scope: f.scope } }
      case 'liuren':
        return {}
      case 'jinkoujue':
        return { jinkoujue: { method: 'time' } }
      case 'instant':
        return { type: 'bazi-ziwei', at: f.at ? withZone(f.at, 8) : nowTime }
      case 'liuyao':
        return {
          liuyao:
            f.method === 'manual'
              ? { method: 'manual', yaos: f.manual.map(Number) }
              : f.method === 'coins' && f.throws.length === 6
                ? { method: 'coins', coinThrows: f.throws }
                : { method: f.method === 'yarrow' ? 'yarrow' : 'coins' },
        }
      case 'meihua':
        return {
          meihua: {
            method: f.method,
            ...(f.method === 'number'
              ? { number: +value }
              : f.method === 'sound'
                ? { soundCount: +value }
                : {}),
          },
        }
      case 'xiaoliuren':
        return {
          xiaoliuren: { rule: 'common', ...(f.method === 'number' ? { numbers: f.nums.map(Number) } : {}) },
        }
      case 'ssgw':
        return { ssgw: f.draw === 'manual' ? { method: 'manual', number: +f.no } : { method: 'random' } }
      case 'sanshan-shengbei':
        return { sanshanShengbei: { method: 'random' } }
      case 'zhuge':
        return { zhuge: { text: value } }
      case 'yapai':
        return { yapai: { spread: 'classic-three' } }
      case 'horary':
        return {
          horary: { ...loc, timezone: +f.p.zone, quesitedHouse: +f.house, houseSystem: 'regiomontanus' },
        }
      case 'taiyi':
        return { taiyi: { scope: 'year', year: yr } }
      case 'huangji-jingshi':
        return { huangji: { mode: 'year', year: yr } }
      case 'wuyun-liuqi':
        return { wuyun: { year: yr } }
      case 'calendar':
        return { calendar: { kind: 'solar-term', year: yr } }
      case 'almanac':
        return { topic: f.event, startDate: f.from, endDate: f.to }
      case 'bazhai':
        return {
          person: { kind: 'birth', ...date, gender },
          house: { kind: 'measurement', reading: f.reading, degree: +f.degree, northReference: 'true' },
        }
      case 'residential':
        return {
          person: { kind: 'birth', ...date, gender },
          orientation: { kind: 'degree', reading: f.reading, degree: +f.degree, northReference: 'true' },
          construction: { year: +f.period },
        }
      case 'xuankong':
        return {
          construction: { year: +f.period },
          orientation: { kind: 'mountain', sitMountain: f.mountain },
          flow: { kind: 'date', ...dateParts(f.reference) },
        }
      case 'number-energy':
        return { value, purpose: f.type }
      case 'character-query':
        return { query: { kind: 'text', text: value } }
      case 'chinese-name':
        return { fullName: value, surnameLength: +f.surnameLength }
      case 'chinese-naming':
        return { surname: value, gender: f.style, givenNameLength: +f.nameLength, limit: 6 }
      case 'bazi-reverse':
        return {
          pillars: { year: f.pillars[0], month: f.pillars[1], day: f.pillars[2], hour: f.pillars[3] },
          startYear: +f.startYear,
          endYear: +f.endYear,
        }
      default:
        return err('没有找到对应的排盘方式。')
    }
  }
  if (id === 'zhouyi') {
    const info = (await import('./data/zhouyi.json')).default
    const he = info[f.hexagram === 'random' ? rand(64) : +f.hexagram]
    return { ...x, query: { kind: 'hexagram', name: he.name } }
  }
  return { ...x, ...t() }
}
export function errorText(e: any): string {
  if (e?.issues?.length) {
    const v = e.issues[0],
      label = String(v.message)
    if (/[\u4e00-\u9fa5]/.test(label)) return label
    return '请核对填写的资料，尤其是日期、出生时间、地点和数值范围。'
  }
  let msg = String(e?.message || '操作未完成，请再试一次。')
  if (/dynamically imported|load module script|Load failed|Failed to fetch|importing a module/i.test(msg))
    return '资料加载失败，请确认网络可用，刷新后重新打开此方法。'
  if (/[\u4e00-\u9fa5]/.test(msg) && msg.length < 360) return msg
  return '未能解析这组资料。请检查日期、时间和输入格式后再试。'
}
export async function compute(id: string, f: Form, hand?: Choice[], now = new Date()): Promise<Reading> {
  validate(id, f)
  if (decks.includes(id)) return readCards(id, f, hand)
  if (localTools.includes(id)) return (await import('./quick')).quick(id, f)
  const [{ calculate }, input] = await Promise.all([import('../src/calculate'), toInput(id, f, now)])
  const r: any = await calculate((id === 'chenggu' ? 'bazi' : id) as any, input)
  const result = await describe(id, r, f)
  if (castTools.includes(id))
    result.source = [
      result.source,
      '起盘时刻 ' + timeCN(new Date(input.divinationTime || input.at)).replace('T', ' ') + '（北京时间）',
    ]
      .filter(Boolean)
      .join('　')
  return result
}
