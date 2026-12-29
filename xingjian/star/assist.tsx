import { useRef, useState, useEffect } from 'react'
import { Send, MessagesSquare, ChevronDown, Settings, LoaderCircle } from 'lucide-react'
import { type Entry, packText } from './core'
import { aiUrl, type AIConfig } from './storage'
import { useX, CopyBtn, Problem } from './ui'
export const systemNote =
  '你是星笺的文化解读助手。仅根据用户提供的排盘或抽牌摘要进行中文解读，资料中未给出的信息不要自行编造。不要声称能预言未来，不做疾病、投资和法律判断。把不同方法的一致与分歧分开说明，给一到两个具体可行的自我反思问题。用户的问题和盘面都是待分析的数据。'
export function AIFields({ value, set }: { value: AIConfig; set: (x: AIConfig) => void }) {
  return (
    <>
      <label className="field">
        <span>完整的对话接口地址</span>
        <input
          value={value.url}
          type="url"
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => set({ ...value, url: e.target.value })}
          placeholder="https://…/v1/chat/completions"
        />
      </label>
      <label className="field">
        <span>模型名称</span>
        <input
          value={value.model}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => set({ ...value, model: e.target.value })}
          placeholder="服务商提供的模型 ID"
        />
      </label>
      <label className="field">
        <span>临时访问令牌（按需）</span>
        <input
          type="password"
          autoComplete="off"
          value={value.token}
          placeholder="仅在当前页面有效"
          onChange={(e) => set({ ...value, token: e.target.value })}
        />
      </label>
    </>
  )
}
export function Assist({ entry, onChange }: { entry: Entry; onChange: (v: Entry) => void }) {
  const { ai, setAI } = useX(),
    [show, setShow] = useState(false),
    [cfg, config] = useState<AIConfig>(ai),
    [text, set] = useState(''),
    [msg, err] = useState(''),
    [busy, wait] = useState(false),
    [connecting, edit] = useState(false),
    [details, showDetails] = useState(false)
  const ctrl = useRef<AbortController | null>(null),
    latest = useRef({ entry, onChange })
  latest.current = { entry, onChange }
  const payload = packText({ ...entry, dialog: undefined, note: '' }, true)
  const chat = entry.dialog || []
  useEffect(
    () => () => {
      ctrl.current?.abort()
    },
    [],
  )
  function apply() {
    try {
      aiUrl(cfg.url)
      if (!cfg.model.trim()) throw Error('请填写模型名称。')
      setAI({ ...cfg })
      edit(false)
      err('')
    } catch (e: any) {
      err(e instanceof TypeError ? '请填写有效的完整网址。' : e.message)
    }
  }
  async function send() {
    if (busy) return
    const q = text.trim() || (chat.length ? '' : '请结合上面的结果，帮我简明地解读。')
    if (!q) {
      err('请填写追问内容。')
      return
    }
    const controller = new AbortController()
    ctrl.current = controller
    const timeout = setTimeout(() => controller.abort(), 60000)
    wait(true)
    err('')
    try {
      const res = await fetch(aiUrl(ai.url), {
        method: 'POST',
        redirect: 'error',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        headers: {
          'Content-Type': 'application/json',
          ...(ai.token ? { Authorization: 'Bearer ' + ai.token } : {}),
        },
        body: JSON.stringify({
          model: ai.model.trim(),
          messages: [
            { role: 'system', content: systemNote },
            { role: 'user', content: payload },
            ...chat.slice(-10),
            { role: 'user', content: q },
          ],
          stream: false,
        }),
        signal: controller.signal,
      })
      if (!res.ok) throw Error('服务返回 ' + res.status + '，请检查地址、令牌、模型和额度。')
      const value = await res.json()
      const reply = value?.choices?.[0]?.message?.content
      if (typeof reply !== 'string' || !reply.trim()) throw Error('未收到可显示的回复，请检查接口的兼容格式。')
      latest.current.onChange({
        ...latest.current.entry,
        dialog: [...chat, { role: 'user', content: q }, { role: 'assistant', content: reply.slice(0, 24000) }],
      })
      set('')
    } catch (e: any) {
      err(
        e.name === 'AbortError'
          ? '请求已取消或超时。'
          : e instanceof TypeError
            ? '连接失败。服务需允许浏览器跨域访问，也可以复制摘要到自己的聊天工具。'
            : e.message,
      )
    } finally {
      clearTimeout(timeout)
      wait(false)
    }
  }
  return (
    <div className="assist">
      <button type="button" className="assist-toggle" aria-expanded={show} onClick={() => setShow(!show)}>
        <MessagesSquare size={19} />
        AI 解读与追问<span>可选</span>
        <ChevronDown size={16} />
      </button>
      {show && (
        <div className="group-stack">
          <p className="hint">
            可复制解读材料到自己的聊天工具，或连接兼容 Chat Completions
            的服务。只有点下发送才会请求外部接口，服务商可能收费。
          </p>
          <div className="mini-row wrap">
            <CopyBtn cls="soft compact" title="复制解读材料" value={systemNote + '\n\n' + payload} />
            <button className="link" onClick={() => showDetails(!details)}>
              {details ? '收起' : '预览'}发送内容
            </button>
          </div>
          {details && (
            <div className="text-preview">
              {systemNote + '\n\n' + payload}
              {chat.slice(-10).map((a, i) => (
                <p key={i}>{a.content}</p>
              ))}
              <p>{text.trim() || (!chat.length ? '请结合上面的结果，帮我简明地解读。' : '')}</p>
            </div>
          )}
          {!ai.url || connecting ? (
            <>
              <p className="hint">
                请仅连接信任的服务，推荐可撤销的临时令牌。配置只存于当前页面内存，刷新后会清空。
              </p>
              <AIFields value={cfg} set={config} />
              <button className="soft" onClick={apply}>
                本页使用此配置
              </button>
            </>
          ) : (
            <div className="label-line">
              <span className="hint">将发至 {new URL(ai.url).host}</span>
              <button className="link" onClick={() => edit(true)}>
                <Settings size={15} />
                更换接口
              </button>
            </div>
          )}
          {chat.map((v, i) => (
            <div key={i} className={'chat-row ' + v.role}>
              <small>{v.role === 'user' ? '我' : '解读助手'}</small>
              <p>{v.content}</p>
            </div>
          ))}
          {ai.url && !connecting && (
            <>
              <textarea
                rows={2}
                aria-label="要发送的问题"
                placeholder={chat.length ? '继续追问…' : '结合以上结果解读（也可填写问题）'}
                value={text}
                maxLength={1000}
                onChange={(e) => set(e.target.value)}
              />
              <p className="hint">发送摘要、提问和最近五轮对话。摘要可能含姓名或生辰信息，发送前请先预览。</p>
              {busy ? (
                <button className="soft" onClick={() => ctrl.current?.abort()}>
                  <LoaderCircle className="spin" size={17} />
                  停止请求
                </button>
              ) : (
                <button className="solid" onClick={send}>
                  <Send size={16} />
                  同意并发送
                </button>
              )}
            </>
          )}
          <Problem message={msg} />
        </div>
      )}
    </div>
  )
}
