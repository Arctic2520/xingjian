import { localDate, type Person } from './core'
export type Loc = { name: string; lat: number; lon: number; zoneId: string; aliases: string }
export async function cityList() {
  const all: Loc[] = []
  const [cn, world] = await Promise.all([
    import('../src/data/locations-cn.json', { with: { type: 'json' } }),
    import('../src/systems/data/location.json'),
  ])
  for (const p of cn.default.provinces) {
    const zoneId = p.name.startsWith('台湾')
      ? 'Asia/Taipei'
      : p.name.startsWith('香港')
        ? 'Asia/Hong_Kong'
        : p.name.startsWith('澳门')
          ? 'Asia/Macau'
          : 'Asia/Shanghai'
    const push = (n: { name: string; latitude?: number; longitude: number }, pre = '') => {
      if (Number.isFinite(n.latitude) && Number.isFinite(n.longitude))
        all.push({ name: pre + n.name, lat: n.latitude!, lon: n.longitude, zoneId, aliases: '' })
    }
    if (!p.name.endsWith('省') && !p.name.includes('自治区')) push(p)
    for (const c of p.cities) {
      const name = c.name === p.name ? '' : p.name + ' '
      if (c.name !== p.name) push(c, name)
      for (const a of c.districts || []) push(a, name + c.name + ' ')
    }
  }
  for (const p of world.default.OVERSEAS_CITIES) {
    if (Number.isFinite(p.latitude) && Number.isFinite(p.longitude))
      all.push({
        name: p.country + ' ' + p.name,
        lat: p.latitude,
        lon: p.longitude,
        zoneId: p.timeZoneId,
        aliases: (p.aliases || []).join(' ').toLowerCase(),
      })
  }
  return all
}
export function offsetOf(zoneId: string, date: string, time: string): string {
  try {
    const local = Date.parse((date || localDate()) + 'T' + (time || '12:00') + 'Z')
    if (!Number.isFinite(local)) return ''
    const format = new Intl.DateTimeFormat('en-GB', {
      timeZone: zoneId,
      timeZoneName: 'longOffset',
      hour: '2-digit',
      minute: '2-digit',
    })
    function offset(inst: number) {
      const s = format.formatToParts(new Date(inst)).find((v) => v.type === 'timeZoneName')?.value || ''
      if (s === 'GMT' || s === 'UTC') return 0
      const m = s.match(/(?:GMT|UTC)([+-])(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
      if (!m) throw new Error('未能解析时区')
      return (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3] + Math.round(Number(m[4] || 0) / 60))
    }
    // A repeated local hour has two UTC solutions. Leave both overlaps and gaps for explicit confirmation.
    const possible = new Set([offset(local - 86400000), offset(local), offset(local + 86400000)])
    const matches = [...possible].filter(
      (b) => b >= -12 * 60 && b <= 14 * 60 && offset(local - b * 60000) === b,
    )
    return matches.length === 1 ? String(matches[0] / 60) : ''
  } catch {
    return ''
  }
}
export function adjustTime(p: Person, at?: string): Person {
  if (!p.zoneId) return p
  const [day, clock] = at === undefined ? [p.date, p.time] : at.split('T')
  return { ...p, zone: offsetOf(p.zoneId, day, clock) }
}
