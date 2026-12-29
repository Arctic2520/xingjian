import { allSpreads, deckCounts } from './core'
import type { Entry, Person } from './core'
import { byId } from './catalog'
export type Prefs = { person?: Person; favorites: string[]; auto: boolean; reduced: boolean; showTips: boolean }
export const defaultPrefs: Prefs = { favorites: [], auto: true, reduced: false, showTips: true }
export function readPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem('xj:prefs:v1') || '{}')
    return {
      ...defaultPrefs,
      ...p,
      favorites: Array.isArray(p.favorites) ? p.favorites.filter((k: string) => !!byId[k]) : [],
    }
  } catch {
    return { ...defaultPrefs }
  }
}
export function writePrefs(p: Prefs) {
  try {
    localStorage.setItem('xj:prefs:v1', JSON.stringify(p))
    return true
  } catch {
    return false
  }
}
let conn: Promise<IDBDatabase> | null = null
function open() {
  if (!conn)
    conn = new Promise((resolve, reject) => {
      const req = indexedDB.open('Xingjian_1', 1)
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains('entries'))
          req.result.createObjectStore('entries', { keyPath: 'id' })
      }
      req.onsuccess = () => {
        req.result.onversionchange = () => {
          req.result.close()
          conn = null
        }
        resolve(req.result)
      }
      req.onerror = () => reject(req.error)
      req.onblocked = () => reject(new Error('数据库正由另一个页面使用。'))
    })
  return conn
}
async function useStore<T = unknown>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>) {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction('entries', mode)
    const req = work(tx.objectStore('entries'))
    tx.oncomplete = () => resolve(req.result)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}
export const historyDB = {
  list: async () =>
    ((await useStore('readonly', (s) => s.getAll())) as Entry[]).sort((a, b) => b.stamp - a.stamp),
  put: (r: Entry) => useStore('readwrite', (s) => s.put(r)),
  remove: (id: string) => useStore('readwrite', (s) => s.delete(id)),
  clear: () => useStore('readwrite', (s) => s.clear()),
  merge: (rows: Entry[]) =>
    useStore('readwrite', (s) => {
      for (const row of rows) s.put(row)
      return s.count()
    }),
}
export function backup(entries: Entry[]) {
  return JSON.stringify({ app: 'Xingjian', version: 1, entries })
}
function readingOk(part: any) {
  const strings = (xs: any) => Array.isArray(xs) && xs.every((x) => typeof x === 'string')
  if (
    !part ||
    !Object.hasOwn(byId, part.id) ||
    typeof part.title !== 'string' ||
    typeof part.body !== 'string' ||
    !strings(part.tags)
  )
    return false
  if (part.lines != null && !strings(part.lines)) return false
  if (
    part.extras != null &&
    (!Array.isArray(part.extras) || !part.extras.every((pair: any) => strings(pair) && pair.length === 2))
  )
    return false
  if (!byId[part.id].deck) return !part.cards
  const spread = allSpreads[part.id].find((k) => k.key === part.spread)
  return (
    !!spread &&
    Array.isArray(part.cards) &&
    part.cards.length === spread.positions.length &&
    part.cards.every(
      (c: any) =>
        c && Number.isInteger(c.i) && c.i >= 0 && c.i < deckCounts[part.id] && typeof c.reversed === 'boolean',
    ) &&
    new Set(part.cards.map((c: any) => c.i)).size === part.cards.length
  )
}
export function loadBackup(body: string, existing: Entry[]) {
  const o = JSON.parse(body)
  if (o?.app !== 'Xingjian' || o.version !== 1 || !Array.isArray(o.entries))
    throw Error('请选用由星笺导出的 JSON 文件。')
  const seen = new Set(existing.map((r) => r.id))
  const rows: Entry[] = []
  for (const e of o.entries) {
    if (
      !e ||
      typeof e.id !== 'string' ||
      !/^[a-z0-9-]{1,92}$/i.test(e.id) ||
      !Number.isFinite(e.stamp) ||
      Math.abs(e.stamp) > 8640000000000000 ||
      typeof e.note !== 'string' ||
      typeof e.label !== 'string' ||
      typeof e.question !== 'string' ||
      !Array.isArray(e.parts) ||
      !e.parts.length ||
      e.parts.length > 4
    )
      throw Error('记录格式不对，未导入。')
    if (!e.parts.every(readingOk)) throw Error('含有未知方法或不完整的记录。')
    if (e.dialog != null) {
      if (
        !Array.isArray(e.dialog) ||
        !e.dialog.every(
          (d: any) => d && (d.role === 'user' || d.role === 'assistant') && typeof d.content === 'string',
        )
      )
        throw Error('对话记录不完整，未导入。')
      e.dialog = e.dialog.map((d: any) => ({ role: d.role, content: d.content }))
    }
    if (!seen.has(e.id)) {
      seen.add(e.id)
      rows.push(e)
    }
  }
  return rows
}
export function download(name: string, text: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: type + ';charset=utf-8' }))
  const el = document.createElement('a')
  el.href = url
  el.download = name
  document.body.appendChild(el)
  el.click()
  el.remove()
  setTimeout(() => URL.revokeObjectURL(url), 20000)
}
export async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const el = document.createElement('textarea')
    el.value = text
    el.style.position = 'fixed'
    el.style.opacity = '0'
    const root = document.querySelector('dialog[open]') || document.body
    root.appendChild(el)
    el.focus()
    el.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {}
    el.remove()
    return ok
  }
}
export type AIConfig = { url: string; token: string; model: string }
export const emptyAI: AIConfig = { url: '', token: '', model: '' }
export function aiUrl(value: string) {
  const u = new URL(value.trim())
  if (u.username || u.password || u.search || u.hash) throw Error('接口地址不能包括账号、查询参数或密钥。')
  if (
    u.protocol !== 'https:' &&
    !(u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname))
  )
    throw Error('接口请用 HTTPS，或本机的开发地址。')
  return u
}
