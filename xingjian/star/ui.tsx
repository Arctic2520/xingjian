import {
  useEffect,
  useRef,
  useState,
  createContext,
  useContext,
  type ReactNode,
  type CSSProperties,
  Component,
} from 'react'
import {
  ArrowLeft,
  Compass,
  Share2,
  Send,
  BookOpen,
  NotebookPen,
  Orbit,
  UserRound,
  Settings,
  X,
  Star,
  Copy,
  Check,
  ChevronDown,
  Search,
  LoaderCircle,
  AlertCircle,
} from 'lucide-react'
import { byId, type Tool } from './catalog'
import { Lens } from './light'
import { fileFor } from './files'
import type { Entry } from './core'
import { copyToClipboard, type Prefs, type AIConfig, defaultPrefs, emptyAI } from './storage'

type Context = {
  prefs: Prefs
  update: (p: Partial<Prefs>) => boolean
  entries: Entry[]
  save: (e: Entry, notify?: boolean) => Promise<boolean>
  remove: (id: string) => Promise<void>
  setEntries: (v: Entry[]) => void
  go: (path: string, replace?: boolean) => void
  back: () => void
  notify: (s: string) => void
  ai: AIConfig
  setAI: (x: AIConfig) => void
  daily?: Entry
  saveDaily: (x: Entry) => void
  showResult: (entry: Entry, replace?: boolean) => void
  selected: (e: Entry | undefined) => void
  ready: boolean
  freshDay: string
  clearDaily: () => void
}
const noop = () => {}
export const Ctx = createContext<Context>({
  prefs: defaultPrefs,
  update: () => false,
  entries: [],
  save: async () => false,
  remove: async () => {},
  setEntries: noop,
  go: noop,
  back: noop,
  notify: noop,
  ai: emptyAI,
  setAI: noop,
  saveDaily: noop,
  showResult: noop,
  selected: noop,
  ready: false,
  freshDay: '',
  clearDaily: noop,
})
export const useX = () => useContext(Ctx)
export const tabs = [
  ['home', '探索', Compass],
  ['combine', '合参', Orbit],
  ['library', '牌典', BookOpen],
  ['journal', '手记', NotebookPen],
] as const
export function Mark({ size = 38 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className="brand-star" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.5">
        <circle cx="32" cy="32" r="23" />
        <ellipse cx="32" cy="32" rx="32" ry="9" transform="rotate(-32 32 32)" />
      </g>
      <path
        fill="currentColor"
        d="M32 2 36 25 49 15 39 28 59 32 39 36 49 49 36 39 32 62 28 39 15 49 25 36 5 32 25 28 15 15 28 25Z"
      />
      <path fill="#0d172a" d="M32 22 35 29 42 32 35 35 32 42 29 35 22 32 29 29Z" />
      <path fill="currentColor" d="M51 5l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" />
    </svg>
  )
}
export function Sun({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="currentColor"
      width="19"
      height="19"
      className={className}
      aria-hidden="true"
    >
      <path d="M14 0 16.3 11.7 28 14 16.3 16.3 14 28 11.7 16.3 0 14 11.7 11.7Z" />
      <path opacity=".75" d="m5 5 9 7 9-7-7 9 7 9-9-7-9 7 7-9Z" />
    </svg>
  )
}
// Keep shared URLs free of the reader's current hash and query parameters.
const publicUrl = 'https://arctic2520.github.io/xingjian/'
const inWeChat = typeof navigator !== 'undefined' && /MicroMessenger/i.test(navigator.userAgent)
function ShareSite({ close }: { close: () => void }) {
  const [issue, fail] = useState(false)
  async function share() {
    try {
      await navigator.share({ title: '星笺 · 中西占算', url: publicUrl })
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') fail(true)
    }
  }
  return (
    <Modal title="分享星笺" close={close} className="share-panel">
      <div className="share-content">
        <img alt="星笺公开首页二维码" width={196} height={196} src={fileFor('./share.png')} />
        <h3 className="brush">扫码打开，免登录</h3>
        {inWeChat && <p>微信里可长按识别二维码，也可复制下方首页链接发给朋友。</p>}
        <p>只分享星笺首页。你的提问、生辰和手记都会留在这台设备上。</p>
        <a className="public-addr" href={publicUrl} target="_blank" rel="noreferrer">
          {publicUrl}
        </a>
        <div className="row">
          <CopyBtn value={publicUrl} title="复制链接" cls="solid grow" />
          {!inWeChat && typeof navigator.share === 'function' && (
            <button className="soft grow" onClick={share}>
              <Send size={16} />
              系统分享
            </button>
          )}
        </div>
        {issue && <p role="status">当前浏览器无法调起分享，请复制链接。</p>}
      </div>
    </Modal>
  )
}

export function Header({ path }: { path: string }) {
  const { go, prefs } = useX()
  const current = ['method', 'today', 'read'].includes(path) ? 'home' : path
  const [sharing, share] = useState(false)
  const tabIndex = tabs.findIndex(([key]) => key === current)
  const position = {
    '--active-tab': Math.max(0, tabIndex),
    '--selected': tabIndex === -1 ? 0 : 1,
  } as CSSProperties
  const nav = tabs.map(([id, text, Icon]) => (
    <button
      key={id}
      className={current === id ? 'is-on' : ''}
      aria-current={current === id ? 'page' : undefined}
      onClick={() => go(id)}
    >
      <Icon size={18} />
      {text}
    </button>
  ))
  return (
    <>
      <header className="mast">
        <div className="shell mast-in">
          <button className="brand" aria-label="星笺首页" onClick={() => go('home')}>
            <Mark size={42} />
            <span>星笺</span>
          </button>
          <nav className="wide-nav" aria-label="主导航" style={position}>
            <Lens />
            <span className="nav-ink" aria-hidden="true" />
            {nav}
          </nav>
          <div className="mast-right">
            <button
              type="button"
              className="icon-btn share-entry"
              aria-label="分享星笺"
              title="分享星笺"
              onClick={() => share(true)}
            >
              <Share2 size={18} />
            </button>
            <button
              className={'user-btn ' + (current === 'profile' ? 'is-on' : '')}
              onClick={() => go('profile')}
              title="个人档案"
              aria-label="个人档案"
            >
              <UserRound size={18} />
              <span>{prefs.person?.name || '个人档案'}</span>
            </button>
            <span className="mast-sep" />
            <button
              className={'icon-btn ' + (current === 'settings' ? 'is-on' : '')}
              aria-label="设置"
              title="设置"
              onClick={() => go('settings')}
            >
              <Settings size={20} />
            </button>
          </div>
        </div>
      </header>
      <nav className="bottom-nav" aria-label="移动导航" style={position}>
        <Lens />
        <span className="nav-ink" aria-hidden="true" />
        {nav}
      </nav>
      {sharing && <ShareSite close={() => share(false)} />}
    </>
  )
}
export function Artifact({ i, className = '' }: { i: number; className?: string }) {
  return (
    <span
      className={'artifact ' + className}
      aria-hidden="true"
      style={{ '--ix': i % 4, '--iy': Math.floor(i / 4) } as CSSProperties}
    />
  )
}
export function Fav({ tool }: { tool: Tool }) {
  const { prefs, update, notify } = useX()
  const all = prefs.favorites,
    on = all.includes(tool.id)
  return (
    <button
      type="button"
      className={'fav-toggle icon-btn ' + (on ? 'is-on' : '')}
      aria-label={(on ? '取消收藏' : '收藏') + tool.title}
      title={on ? '取消收藏' : '收藏'}
      aria-pressed={on}
      onClick={() => {
        update({ favorites: on ? all.filter((x) => x !== tool.id) : [...all, tool.id] })
        notify(on ? '已从收藏移除' : '已收藏' + tool.title)
      }}
    >
      <Star size={16} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Feature({ tool }: { tool: Tool }) {
  const { go } = useX()
  return (
    <article className={'method-box hue-' + (tool.icon % 8)}>
      <button type="button" className="tile-link" onClick={() => go('method/' + tool.id)}>
        <span className="tile-text">
          <strong className="brush">{tool.title}</strong>
          <span>{tool.desc}</span>
        </span>
        <Artifact i={tool.icon} />
      </button>
      <Fav tool={tool} />
    </article>
  )
}
export function Heading({
  title,
  sub,
  tool,
  aside,
}: {
  title: string
  sub?: string
  tool?: Tool
  aside?: ReactNode
}) {
  const { back } = useX()
  return (
    <div className="page-heading">
      <button className="icon-btn back-btn" onClick={back} aria-label="返回" title="返回">
        <ArrowLeft size={21} />
      </button>
      <div className="page-titles">
        <h1 className="brush">{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {tool ? <Fav tool={tool} /> : aside}
    </div>
  )
}
export function Searchbar({
  value,
  set,
  placeholder = '搜索占算方式',
}: {
  value: string
  set: (s: string) => void
  placeholder?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="searchbox">
      <Search size={17} />
      <input
        type="search"
        autoComplete="off"
        aria-label={placeholder}
        placeholder={placeholder}
        ref={input}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      {value && (
        <button
          className="icon-btn"
          aria-label="清空搜索"
          onClick={() => {
            set('')
            input.current?.focus()
          }}
        >
          <X size={15} />
        </button>
      )}
    </div>
  )
}
export function Modal({
  title,
  children,
  close,
  className = '',
}: {
  title: string
  children: ReactNode
  close: () => void
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.showModal()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = prev
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={'popup ' + className}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      aria-label={title}
    >
      <div className="popup-inner">
        <div className="popup-head">
          <h2 className="brush">{title}</h2>
          <button type="button" className="icon-btn" aria-label="关闭" onClick={close}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Ask({
  label,
  text,
  ok,
  cancel,
  confirm = '确定',
  danger = false,
}: {
  label: string
  text: string
  ok: () => void
  cancel: () => void
  confirm?: string
  danger?: boolean
}) {
  return (
    <Modal title={label} close={cancel} className="small">
      <p className="dim roomy">{text}</p>
      <div className="row end">
        <button className="soft" onClick={cancel}>
          取消
        </button>
        <button className={danger ? 'danger' : 'solid'} onClick={ok}>
          {confirm}
        </button>
      </div>
    </Modal>
  )
}
export function Blank({
  title,
  text,
  children,
  icon = 10,
}: {
  title: string
  text?: string
  children?: ReactNode
  icon?: number
}) {
  return (
    <div className="blank">
      <Artifact i={icon} />
      <h2 className="brush">{title}</h2>
      {text && <p>{text}</p>}
      {children}
    </div>
  )
}
export function Loading({ message = '正在展开星笺…' }: { message?: string }) {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" size={21} />
      {message}
    </div>
  )
}
export function Problem({ message }: { message?: string }) {
  return message ? (
    <div className="error-note" role="alert">
      <AlertCircle size={17} />
      <span>{message}</span>
    </div>
  ) : null
}
export function Switch({
  on,
  set,
  label,
  note,
}: {
  on: boolean
  set: (v: boolean) => void
  label: string
  note?: string
}) {
  return (
    <button
      type="button"
      className="switchline"
      role="switch"
      aria-label={label}
      aria-checked={on}
      onClick={() => set(!on)}
    >
      <span>
        {label}
        {note && <small>{note}</small>}
      </span>
      <span className="slider">
        <i />
      </span>
    </button>
  )
}
export function Select({
  value,
  options,
  set,
  label,
}: {
  value: string | number
  options: Array<string | [string | number, string]>
  set: (v: string) => void
  label?: string
}) {
  return (
    <label className="field">
      {label && <span>{label}</span>}
      <span className="select-frame">
        <select value={value} onChange={(e) => set(e.target.value)}>
          {options.map((o) =>
            Array.isArray(o) ? (
              <option key={o[0]} value={o[0]}>
                {o[1]}
              </option>
            ) : (
              <option key={o}>{o}</option>
            ),
          )}
        </select>
        <ChevronDown size={16} />
      </span>
    </label>
  )
}
export function Segments({
  value,
  set,
  items,
  label,
}: {
  value: string
  set: (s: string) => void
  items: (string | [string, string])[]
  label?: string
}) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {items.map((a) => {
        const [v, n] = typeof a === 'string' ? [a, a] : a
        return (
          <button
            key={v}
            type="button"
            className={v === value ? 'pick' : ''}
            aria-pressed={v === value}
            onClick={() => set(v)}
          >
            {n}
          </button>
        )
      })}
    </div>
  )
}
export function CopyBtn({
  value,
  title = '复制',
  cls = 'soft',
}: {
  value: string
  title?: string
  cls?: string
}) {
  const [copied, setCopied] = useState(false),
    [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={cls}
        onClick={async () => {
          const ok = await copyToClipboard(value)
          if (!ok) setOpen(true)
          else {
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
          }
        }}
      >
        {copied ? <Check size={16} /> : <Copy size={16} />}
        {copied ? '已复制' : title}
      </button>
      {open && (
        <Modal title="长按选择并复制" close={() => setOpen(false)}>
          <textarea className="long-text" readOnly rows={8} value={value} onFocus={(e) => e.target.select()} />
        </Modal>
      )}
    </>
  )
}
export function CardsStrip({ ids }: { ids: string[] }) {
  return (
    <div className="badge-row">
      {ids.map((k) => (
        <span key={k}>{byId[k]?.title}</span>
      ))}
    </div>
  )
}
export class Boundary extends Component<{ children: ReactNode; limited?: boolean }, { err: boolean }> {
  state = { err: false }
  static getDerivedStateFromError() {
    return { err: true }
  }
  componentDidCatch(e: any) {
    console.error('星笺组件错误', e)
  }
  render() {
    if (!this.state.err) return this.props.children
    return (
      <div className="blank">
        <h2 className="brush">{this.props.limited ? '详盘暂时未能加载' : '页面暂时无法显示'}</h2>
        <p>请确认当前网络连接可用，再试一次。</p>
        <div className="row">
          <button className="soft" onClick={() => this.setState({ err: false })}>
            重试
          </button>
          {!this.props.limited && (
            <button
              className="solid"
              onClick={() => {
                location.hash = '/home'
                location.reload()
              }}
            >
              返回探索
            </button>
          )}
        </div>
      </div>
    )
  }
}
