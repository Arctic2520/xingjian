import { ReadingNotice } from './notice'
import { fileFor } from './files'
import { useState, useRef } from 'react'
import {
  ArrowUpFromLine,
  ArrowDownToLine,
  Trash2,
  Star,
  Check,
  Heart,
  BookOpen,
  ShieldCheck,
  LockKeyhole,
  Info,
  MessagesSquare,
  ChevronRight,
  Database,
} from 'lucide-react'
import { imagePath, localDate, niceTime, type Entry } from './core'
import { byId, decks, tools } from './catalog'
import { Heading, Searchbar, useX, Artifact, Blank, Ask, Switch, Problem, Loading } from './ui'
import { aiUrl, emptyAI, backup, historyDB, loadBackup, download } from './storage'
import { AIFields } from './assist'
export function Journal() {
  const { entries, save, remove, setEntries, go, selected, ready, notify } = useX()
  const [filter, choose] = useState('全部'),
    [q, set] = useState(''),
    [del, ask] = useState<Entry | null>(null),
    [error, err] = useState('')
  const up = useRef<HTMLInputElement>(null)
  async function load(file?: File) {
    if (!file) return
    err('')
    try {
      if (file.size > 100 * 1024 * 1024) throw Error('备份较大，请分批导入。')
      const rows = loadBackup(await file.text(), entries)
      if (!rows.length) {
        notify('这些手记已经在本机')
        return
      }
      await historyDB.merge(rows)
      setEntries([...entries, ...rows].sort((a, b) => b.stamp - a.stamp))
      choose('全部')
      set('')
      notify('成功导入 ' + rows.length + ' 条手记')
    } catch (e: any) {
      err(e instanceof SyntaxError ? '无法读取文件，请使用星笺导出的 JSON 备份。' : e.message)
    } finally {
      if (up.current) up.current.value = ''
    }
  }
  const qq = q.trim().toLowerCase()
  const visible = entries.filter(
    (r) =>
      (filter === '全部' ||
        (filter === '星标'
          ? r.pin
          : filter === '多法合参'
            ? r.parts.length > 1
            : filter === '抽牌'
              ? r.parts.some((x) => decks.includes(x.id))
              : !!r.note.trim())) &&
      [
        r.label,
        r.note,
        r.question,
        niceTime(r.stamp),
        ...r.parts.flatMap((v) => [v.title, byId[v.id]?.title, ...v.tags]),
      ]
        .join(' ')
        .toLowerCase()
        .includes(qq),
  )
  return (
    <div className="subpage journal-page">
      <Heading title="我的手记" sub={'共 ' + entries.length + ' 条记录 · 仅保存在当前浏览器'} />
      <div className="journal-bar">
        <Searchbar value={q} set={set} placeholder="搜索问题、牌名或手记" />
        <div className="mini-row">
          <button className="soft compact" onClick={() => up.current?.click()}>
            <ArrowUpFromLine size={16} />
            导入
          </button>
          <input
            ref={up}
            hidden
            type="file"
            accept=".json,application/json"
            onChange={(e) => load(e.target.files?.[0])}
          />
          <button
            className="soft compact"
            disabled={!entries.length}
            onClick={() => download('星笺手记-' + localDate() + '.json', backup(entries), 'application/json')}
          >
            <ArrowDownToLine size={16} />
            导出备份
          </button>
        </div>
      </div>
      <Problem message={error} />
      <div className="filters">
        {['全部', '星标', '抽牌', '多法合参', '有笔记'].map((n) => (
          <button className={filter === n ? 'on' : ''} key={n} onClick={() => choose(n)}>
            {n}
          </button>
        ))}
      </div>
      {!ready ? (
        <Loading />
      ) : !visible.length ? (
        <Blank
          icon={15}
          title={entries.length ? '暂时没有匹配的手记' : '这里等着你的第一篇手记'}
          text={entries.length ? '可以切换分类或换一个关键词。' : '完成一次占算，在结果页写下当时的感受。'}
        >
          <button
            className="solid"
            onClick={() => {
              if (entries.length) {
                choose('全部')
                set('')
              } else go('home')
            }}
          >
            {entries.length ? '显示全部' : '去探索'}
          </button>
        </Blank>
      ) : (
        <div className="history-list">
          {visible.map((e) => {
            const p = e.parts[0],
              art = p.cards?.[0]
            return (
              <article className="history-item panel" key={e.id}>
                <button
                  className="history-main"
                  onClick={() => {
                    selected(e)
                    go('read/' + e.id)
                  }}
                >
                  {art ? (
                    <span className="history-img">
                      <img
                        alt=""
                        className={art.reversed ? 'reversed' : ''}
                        src={imagePath(p.id, art.i)}
                        loading="lazy"
                      />
                    </span>
                  ) : (
                    <Artifact i={byId[p.id].icon} />
                  )}
                  <span className="history-copy">
                    <small>
                      {e.label}　·　{niceTime(e.stamp)}
                    </small>
                    <strong>{e.question || e.parts.map((p) => p.title).join(' · ')}</strong>
                    <span>
                      {e.note ||
                        e.parts
                          .map((v) => (v.tags.length ? v.tags.slice(0, 3).join(' · ') : v.title))
                          .join(' / ')}
                    </span>
                  </span>
                </button>
                <div className="history-actions">
                  <button
                    className={'icon-btn ' + (e.pin ? 'is-on' : '')}
                    aria-label={e.pin ? '取消星标' : '标为星标'}
                    aria-pressed={e.pin}
                    onClick={() => save({ ...e, pin: !e.pin })}
                  >
                    <Star size={17} fill={e.pin ? 'currentColor' : 'none'} />
                  </button>
                  <button className="icon-btn" aria-label="删除手记" onClick={() => ask(e)}>
                    <Trash2 size={17} />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
      <p className="disclaimer">
        备份含占算结果、输入资料、笔记和已保存的追问。不包含接口令牌。请妥善保管，只导入自己的文件。
      </p>
      {del && (
        <Ask
          danger
          label="删除这条手记？"
          text="删除后无法恢复，其他记录会保留。当天的每日牌可以从首页再次查看。"
          ok={() => {
            remove(del.id)
            ask(null)
          }}
          cancel={() => ask(null)}
          confirm="删除"
        />
      )}
    </div>
  )
}
export function Settings() {
  const { prefs, update, notify, go, ai, setAI, entries, setEntries, clearDaily, daily, selected, saveDaily } =
      useX(),
    [cfg, set] = useState(ai)
  const [warn, ask] = useState(''),
    [msg, error] = useState('')
  function apply() {
    try {
      aiUrl(cfg.url)
      if (!cfg.model.trim()) throw Error('请填写服务商提供的模型名称。')
      setAI(cfg)
      error('')
      notify('已在本页启用此配置')
    } catch (e: any) {
      error(e instanceof TypeError ? '请填写完整的接口地址。' : e.message)
    }
  }
  async function wipe() {
    try {
      await historyDB.clear()
      setEntries([])
      selected(undefined)
      if (warn === 'journal' && daily) saveDaily({ ...daily, note: '', pin: false, dialog: undefined })
      if (warn === 'all') {
        clearDaily()
        update({ auto: true, reduced: false, person: undefined, favorites: [], showTips: true })
        setAI(emptyAI)
        set(emptyAI)
      }
      ask('')
      notify('已清除所选数据')
    } catch {
      ask('')
      notify('浏览器未能清除记录，请检查存储权限')
    }
  }
  return (
    <div className="subpage narrow">
      <Heading title="设置" />
      <div className="panel form-stack">
        <h2 className="section-head">
          <ShieldCheck size={18} />
          使用偏好
        </h2>
        <Switch
          label="自动存入手记"
          note="仅保存在本浏览器，关闭后可在结果页手动保存。每日牌当天仍然保留。"
          on={prefs.auto}
          set={(v) => update({ auto: v })}
        />
        <Switch
          label="减少动画"
          note="关闭翻牌、页面过渡与随动高光。系统开启减少动态效果时也会生效。"
          on={prefs.reduced}
          set={(v) => update({ reduced: v })}
        />
        <button className="setting-link" onClick={() => go('profile')}>
          <Heart size={18} />
          个人档案<small>{prefs.person ? '已填写' : '未填写'}</small>
          <ChevronRight size={16} />
        </button>
        <button className="setting-link" onClick={() => go('journal')}>
          <BookOpen size={18} />
          手记与备份<small>{entries.length} 条</small>
          <ChevronRight size={16} />
        </button>
      </div>
      <section className="panel form-stack">
        <h2 className="section-head">
          <MessagesSquare size={19} />
          AI 解读（可选）
        </h2>
        <p className="hint">
          默认使用本地牌义和排盘规则。可在结果页复制材料，或自选兼容 Chat Completions 且允许跨域的接口。
        </p>
        <details className="fold">
          <summary>{ai.url ? '管理已连接的接口' : '配置自选接口'}</summary>
          <div className="group-stack">
            <p className="hint">
              令牌仅存于页面内存，刷新即清除。请使用可信服务和临时令牌。仅在结果页点下发送时，才会提交提问和所列摘要，可能产生费用。
            </p>
            <AIFields value={cfg} set={set} />
            <Problem message={msg} />
            <div className="row">
              <button className="soft" onClick={apply}>
                <Check size={16} />
                本页使用此配置
              </button>
              <button
                className="link"
                onClick={() => {
                  setAI(emptyAI)
                  set(emptyAI)
                  error('')
                  notify('已清除配置')
                }}
              >
                清除
              </button>
            </div>
          </div>
        </details>
      </section>
      <div className="panel form-stack">
        <h2 className="section-head">
          <Database size={17} />
          本机数据
        </h2>
        <p className="hint">
          清理浏览器数据会删除本机手记，建议提前导出备份。出生资料和手记按设备保管，不会自动跨设备同步。
        </p>
        <button className="setting-link" onClick={() => go('about')}>
          <Info size={18} />
          关于与开源资料
          <ChevronRight size={16} />
        </button>
        <div className="row wrap">
          <button className="link red" disabled={!entries.length} onClick={() => ask('journal')}>
            清空手记
          </button>
          <button className="link red" onClick={() => ask('all')}>
            清除全部本机资料
          </button>
        </div>
      </div>
      {warn && (
        <Ask
          label={warn === 'all' ? '清空星笺的本机资料？' : '删除所有手记？'}
          text={
            (warn === 'all'
              ? '个人档案、每日牌、收藏和全部手记都将删除。'
              : '所有手记和笔记都将删除，个人档案与今日牌会保留。') + '清除后无法恢复。'
          }
          cancel={() => ask('')}
          danger
          confirm="确认删除"
          ok={wipe}
        />
      )}
    </div>
  )
}
export function About() {
  return (
    <div className="subpage narrow about-page">
      <Heading title="关于星笺" sub="星笺 · 中西占算手记  1.2.1" />
      <ReadingNotice full />
      <section className="panel form-stack">
        <h2 className="section-head">
          <Info size={18} />
          使用说明
        </h2>
        <p>
          这里收录了 {tools.length}{' '}
          种占算与查询方式。抽牌按牌库无放回洗牌，启用逆位后随机决定朝向。今日一牌按设备本地日期更新。
        </p>
        <p>
          历法、命理和星盘按照各自的计算规则生成。解读用于传统文化体验、娱乐和个人记录，不具有科学预测效力。重要选择请依据现实情况和专业意见。
        </p>
        <h2 className="section-head">
          <LockKeyhole size={18} />
          隐私
        </h2>
        <p>
          计算在浏览器内完成。页面加载会向站点请求程序、牌图和字库。输入的资料、笔记与结果默认留在本机。只有主动使用自选
          AI 服务，才会把预览中的信息发送到所选地址。
        </p>
      </section>
      <section className="panel form-stack">
        <h2 className="section-head">
          <BookOpen size={18} />
          开源致谢
        </h2>
        <ul>
          <li>
            <a href="https://github.com/Brhiza/mingyu" target="_blank" rel="noreferrer">
              命语 · Brhiza
            </a>
            　计算引擎、盘面组件、城市与字库、部分卡牌资料。
          </li>
          <li>
            <a href="https://github.com/fzlzjerry/tarot-mcp" target="_blank" rel="noreferrer">
              Tarot MCP · Morax
            </a>
            　新艺术风格塔罗牌图、中文牌义与 25 套牌阵。
          </li>
          <li>
            <a href="https://github.com/GaoRenYouShu/XuanJiPaiPan" target="_blank" rel="noreferrer">
              玄机排盘 · 高人有术
            </a>
            　灵签、灵棋经、称骨及解梦数据。
          </li>
          <li>
            <a href="https://github.com/evoluteur/geomancy-reading" target="_blank" rel="noreferrer">
              Geomancy Reading
            </a>{' '}
            和{' '}
            <a href="https://github.com/evoluteur/tibetan-mo-reading" target="_blank" rel="noreferrer">
              Tibetan Mo Reading
            </a>
            　地占与藏式骰占的象表和规则。
          </li>
          <li>
            <a href="https://zh.wikisource.org/zh-hans/周易" target="_blank" rel="noreferrer">
              维基文库《周易》
            </a>{' '}
            与{' '}
            <a href="https://zh.wikisource.org/w/index.php?oldid=2259789" target="_blank" rel="noreferrer">
              《灵棋经》
            </a>{' '}
            各页贡献者。相关整理文本沿用{' '}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">
              CC BY-SA 4.0
            </a>
            。
          </li>
          <li>标题分别使用马善政毛笔楷书、站酷小薇体和 Noto Serif SC 子集。山水背景和器物插画为本项目生成。</li>
        </ul>
        <a href={fileFor('./notices.txt')} target="_blank" rel="noreferrer" className="link">
          查看完整授权与来源说明
        </a>
      </section>
    </div>
  )
}
