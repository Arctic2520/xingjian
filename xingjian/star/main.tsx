import { createRoot } from 'react-dom/client'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import '../src/styles/tailwind.css'
import '../src/styles/tokens.css'
import './look.css'
import { Atmosphere, useGlassMotion } from './light'
import { byId, decks } from './catalog'
import { type Entry, localDate } from './core'
import { type Prefs, readPrefs, writePrefs, historyDB, emptyAI } from './storage'
import { Ctx, Header, Boundary, Loading } from './ui'
import { Home, useHome, Foot } from './home'
import { Method, Combine } from './forms'
import { Library } from './library'
import { Profile } from './profiles'
import { Result, Missing } from './results'
import { Daily } from './ritual'
import { Settings, About, Journal } from './journal'
function hashPath() {
  return location.hash.startsWith('#/') ? location.hash.slice(2) : 'home'
}
function todayEntry() {
  try {
    const v = JSON.parse(localStorage.getItem('xj:daily:v1') || 'null')
    return v?.daily === localDate() ? (v as Entry) : undefined
  } catch {
    return undefined
  }
}
function App() {
  const [route, setRoute] = useState(hashPath),
    [prefs, up] = useState<Prefs>(readPrefs),
    [entries, setEntries] = useState<Entry[]>([]),
    [ready, begin] = useState(false),
    [active, selected] = useState<Entry>(),
    [repeat, retry] = useState<Entry>(),
    [daily, setDaily] = useState(todayEntry),
    [ai, setAI] = useState(emptyAI)
  useGlassMotion(prefs.reduced)
  const [toast, say] = useState(''),
    [filters, setFilters] = useHome(),
    [freshDay, refresh] = useState(localDate)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const notify = useCallback((s: string) => {
    say(s)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => say(''), 2500)
  }, [])
  const [path, slug] = route.split('/')
  const page = useRef(route),
    scroll = useRef<Record<string, number>>({}),
    positions = useRef<null | number>(null)
  const go = useCallback((url: string, replace = false) => {
    if (url === page.current) {
      window.scrollTo({ top: 0 })
      return
    }
    const current = page.current
    scroll.current[current] = window.scrollY
    const offset = history.state?.xj || 0
    if (!url.startsWith('method/') && url !== 'combine') retry(undefined)
    positions.current = 0
    if (replace) history.replaceState({ xj: offset }, '', '#/' + url)
    else history.pushState({ xj: offset + 1 }, '', '#/' + url)
    page.current = url
    setRoute(url)
  }, [])
  const back = () => {
    if (history.state?.xj > 0) history.back()
    else go('home', true)
  }
  useEffect(() => {
    const before = history.scrollRestoration
    history.scrollRestoration = 'manual'
    const fn = () => {
      if (!location.hash.startsWith('#/') && location.hash) return
      const v = hashPath()
      if (v === page.current) return
      scroll.current[page.current] = window.scrollY
      positions.current = scroll.current[v] || 0
      page.current = v
      setRoute(v)
      retry(undefined)
    }
    window.addEventListener('popstate', fn)
    window.addEventListener('hashchange', fn)
    const reload = () => {
      const value = localDate()
      refresh(value)
      setDaily(todayEntry())
    }
    window.addEventListener('focus', reload)
    const id = setInterval(() => {
      const now = localDate()
      refresh((prev) => {
        if (prev !== now) setDaily(todayEntry())
        return now
      })
    }, 60000)
    return () => {
      window.removeEventListener('popstate', fn)
      window.removeEventListener('hashchange', fn)
      window.removeEventListener('focus', reload)
      clearInterval(id)
      history.scrollRestoration = before
    }
  }, [])
  useLayoutEffect(() => {
    window.scrollTo({ top: positions.current || 0, behavior: 'instant' })
    document.title =
      (
        {
          home: '探索',
          journal: '我的手记',
          combine: '多法合参',
          library: '牌典',
          settings: '设置',
          profile: '个人档案',
          about: '关于',
          read: '解读',
          today: '今日一牌',
          method: byId[slug]?.title,
        } as Record<string, string>
      )[path] + ' · 星笺'
  }, [route])
  useEffect(() => {
    document.documentElement.classList.toggle('reduce', prefs.reduced)
  }, [prefs.reduced])
  useEffect(() => {
    historyDB
      .list()
      .then(setEntries)
      .catch(() => notify('浏览器限制了本地存储，仍可正常占算和导出文字。'))
      .finally(() => begin(true))
  }, [])
  function update(p: Partial<Prefs>) {
    const v = { ...prefs, ...p }
    up(v)
    const ok = writePrefs(v)
    if (!ok) notify('浏览器限制了存储，偏好仅在本页有效。')
    return ok
  }
  async function save(v: Entry, prompt = false) {
    try {
      await historyDB.put(v)
      setEntries((old) => [v, ...old.filter((r) => v.id !== r.id)].sort((a, b) => b.stamp - a.stamp))
      if (prompt) notify('已保存到我的手记')
      return true
    } catch {
      notify('本地存储受限或已满，未保存。请导出文字。')
      return false
    }
  }
  async function remove(id: string) {
    try {
      await historyDB.remove(id)
      setEntries((old) => old.filter((e) => e.id !== id))
      if (active?.id === id) selected(undefined)
      if (daily?.id === id) saveDaily({ ...daily, note: '', pin: false, dialog: undefined })
      notify('手记已删除')
    } catch {
      notify('未能删除手记。')
    }
  }
  function saveDaily(v: Entry) {
    setDaily(v)
    try {
      localStorage.setItem('xj:daily:v1', JSON.stringify(v))
    } catch {
      notify('今日牌仅保留到页面关闭。')
    }
  }
  function clearDaily() {
    setDaily(undefined)
    selected(undefined)
    try {
      localStorage.removeItem('xj:daily:v1')
    } catch {}
  }
  function showResult(e: Entry, replace = false) {
    selected(e)
    if (prefs.auto && !entries.some((x) => x.id === e.id)) void save(e)
    go('read/' + e.id, replace)
  }
  function again(e: Entry) {
    const url = e.combineMode ? 'combine' : 'method/' + e.parts[0].id
    go(url)
    retry(e)
  }
  const record =
    entries.find((x) => x.id === slug) ||
    (active?.id === slug ? active : daily?.id === slug ? daily : undefined)
  const renderPage = () => {
    switch (path) {
      case 'method':
        return Object.hasOwn(byId, slug) ? <Method id={slug} repeat={repeat} /> : <Missing />
      case 'today':
        return <Daily />
      case 'library':
        return <Library id={decks.includes(slug) ? slug : 'tarot'} />
      case 'journal':
        return <Journal />
      case 'combine':
        return <Combine repeat={repeat?.combineMode ? repeat : undefined} />
      case 'profile':
        return <Profile />
      case 'about':
        return <About />
      case 'settings':
        return <Settings />
      case 'read':
        return record ? <Result entry={record} again={again} /> : !ready ? <Loading /> : <Missing />
      default:
        return <Home filters={filters} set={setFilters} />
    }
  }
  return (
    <Ctx.Provider
      value={{
        prefs,
        update,
        entries,
        setEntries,
        save,
        remove,
        go,
        notify,
        back,
        ai,
        setAI,
        daily,
        saveDaily,
        clearDaily,
        showResult,
        selected,
        ready,
        freshDay,
      }}
    >
      <Atmosphere />
      <Header path={path} />
      <div className="shell page-shell">
        <main key={route} className="page" data-route={path}>
          <Boundary>{renderPage()}</Boundary>
        </main>
        <Foot />
      </div>
      <div aria-live="polite" role="status" className={'toast ' + (toast ? 'visible' : '')}>
        {toast}
      </div>
    </Ctx.Provider>
  )
}
createRoot(document.getElementById('root')!).render(
  <Boundary>
    <App />
  </Boundary>,
)
