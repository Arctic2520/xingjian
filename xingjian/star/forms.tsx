import { ReadingNotice } from './notice'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Sparkles,
  Shuffle,
  BookOpen,
  Check,
  Clock3,
  UserRound,
  RefreshCcw,
  ChevronDown,
  LoaderCircle,
} from 'lucide-react'
import { byId, tools, castTools, years, mountains, bornTools, chooseTools, type Tool } from './catalog'
import { Heading, Problem, Segments, Select, Switch, Artifact, Sun, useX } from './ui'
import {
  initialForm,
  personA,
  personB,
  blankPerson,
  allSpreads,
  findSpread,
  entryOf,
  type Form,
  type Choice,
  type Person,
  type Entry,
  localDate,
} from './core'
import { PersonFields, GeoFields, ZoneField } from './profiles'
import { Coins, Draw, yaoNames } from './ritual'
import { adjustTime } from './places'
import { reducedMotion } from './light'
import { compute, errorText, validate } from './compute'

type Setter = (k: string, v: any) => void
function Question({ f, set, label = '你想问什么？' }: { f: Form; set: Setter; label?: string }) {
  return (
    <label className="field">
      <span>
        {label}
        <small>选填</small>
      </span>
      <textarea
        rows={2}
        maxLength={500}
        value={f.question}
        placeholder="比如，这段时间我可以把精力放在哪里？"
        onChange={(e) => set('question', e.target.value)}
      />
    </label>
  )
}
function Birthday({ t, f, set, who = 1 }: { t: Tool; f: Form; set: Setter; who?: number }) {
  const { prefs } = useX(),
    k = who === 1 ? 'p' : 'p2',
    value: Person = f[k]
  const on = (p: Person) => set(k, p)
  return (
    <div className="group-stack">
      <div className="label-line">
        <h3 className="section-head">
          <UserRound size={17} />
          {t.paired ? (who === 1 ? '第一位' : '第二位') : '出生资料'}
        </h3>
        <div className="mini-row">
          {prefs.person && value !== prefs.person && (
            <button type="button" className="link" onClick={() => on(prefs.person!)}>
              用我的档案
            </button>
          )}
          <button type="button" className="link" onClick={() => on(who === 1 ? personA() : personB())}>
            填入示例
          </button>
        </div>
      </div>
      {t.id === 'bazi' && <Switch label="出生时辰未知" on={f.unknown} set={(v) => set('unknown', v)} />}
      <PersonFields
        p={value}
        on={on}
        where={t.where}
        exact={t.exact && !(t.id === 'bazi' && f.unknown)}
        gender={t.gender}
        askName={t.paired}
      />
      {t.id === 'bazi' && f.unknown && <ZoneField p={value} on={on} />}
    </div>
  )
}
function Field({
  label,
  value,
  set,
  type = 'text',
  hint,
  placeholder,
  maxLength,
  min,
  max,
  step,
}: {
  label: string
  value: any
  set: (v: string) => void
  type?: string
  hint?: string
  placeholder?: string
  maxLength?: number
  min?: number | string
  max?: number | string
  step?: number | string
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        aria-label={label}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => set(e.target.value)}
        min={min}
        max={max}
        maxLength={maxLength}
        step={step}
        autoComplete="off"
      />
      {hint && <small>{hint}</small>}
    </label>
  )
}
function SpreadSelect({ id, f, set }: { id: string; f: Form; set: Setter }) {
  const s = findSpread(id, f.spread),
    all = allSpreads[id],
    unit = id === 'runes' ? '枚' : '张'
  return (
    <>
      <div className="group-stack spread-choose">
        <h3 className="section-head">
          <Sun />
          选择牌阵
        </h3>
        <div className="spread-favs">
          {all.slice(0, 3).map((p, i) => (
            <button
              type="button"
              key={p.key}
              aria-pressed={s.key === p.key}
              className={s.key === p.key ? 'pick' : ''}
              onClick={() => set('spread', p.key)}
            >
              <div className={'spread-mark shape-' + i}>
                {Array.from({ length: i === 0 ? 1 : i === 1 ? 3 : 5 }, (_, j) => (
                  <i key={j} />
                ))}
              </div>
              <b>{p.name}</b>
              <small>
                {p.positions.length} {unit}
              </small>
            </button>
          ))}
        </div>
        {all.length > 3 && (
          <Select
            label={'全部牌阵（' + all.length + ' 种）'}
            value={s.key}
            set={(v) => set('spread', v)}
            options={all.map((a) => [a.key, a.name + '　·　' + a.positions.length + ' ' + unit])}
          />
        )}
        <div className="muted-box">
          <p>{s.description}</p>
          {s.positions.length > 1 && s.positions.length <= 15 && (
            <div className="pos-line">
              {s.positions.map((p, i) => (
                <span key={i}>
                  {i + 1}. {p.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      {id === 'tarot' && (
        <Select
          label="解读方向"
          value={f.topic}
          set={(v) => set('topic', v)}
          options={[
            ['general', '综合指引'],
            ['love', '感情与关系'],
            ['career', '工作与事业'],
            ['spirituality', '内心与成长'],
          ]}
        />
      )}
      {['tarot', 'runes'].includes(id) && (
        <Switch
          label="启用逆位"
          note={id === 'runes' ? '对称符文始终保持正向。' : '洗牌时，牌面会随机出现正位或逆位。'}
          on={f.reversal}
          set={(v) => set('reversal', v)}
        />
      )}
    </>
  )
}
export const titlesForLots = [
  '观音灵签',
  '月老灵签',
  '关公灵签',
  '黄大仙灵签',
  '三山国王 · 四十一签',
  '三山国王 · 六十四签',
]
const subjects = [
  '自身与状态',
  '财物与资源',
  '学习与沟通',
  '住宅与家庭',
  '创意与恋爱',
  '日常事务',
  '伴侣与合作',
  '共享与债务',
  '远行与进修',
  '事业与名誉',
  '朋友与团队',
  '隐情与独处',
]
function HexSelect({ f, set }: { f: Form; set: Setter }) {
  const [list, all] = useState<string[]>([])
  useEffect(() => {
    import('./data/zhouyi.json').then((r) => all(r.default.map((v) => v.name))).catch(() => {})
  }, [])
  return (
    <Select
      label="选择卦象"
      value={f.hexagram}
      options={[
        ['random', '随机抽取一卦'],
        ...list.map((n, i) => [String(i), '第 ' + (i + 1) + ' 卦　' + n] as [string, string]),
      ]}
      set={(v) => set('hexagram', v)}
    />
  )
}
const press: Record<string, string> = {
  qijing: '投掷灵棋',
  zhuge: '取签解读',
  ssgw: '抽一支签',
  lingqian: '抽一支签',
  'astro-dice': '掷出星骰',
  mo: '掷骰两次',
  geomancy: '生成地占盘',
  'sanshan-shengbei': '掷出四筶',
  yapai: '抽取牙牌',
  dream: '查找梦象',
  zhouyi: '查看卦辞',
  liuyao: '起卦解读',
  meihua: '起卦解读',
  xiaoliuren: '起课解读',
  liuren: '起课解读',
  jinkoujue: '起课解读',
  almanac: '比较日期',
  calendar: '查阅节气',
  'bazi-reverse': '反查时段',
  'chinese-naming': '生成名字',
  'chinese-name': '分析名字',
  'character-query': '查询汉字',
  'number-energy': '分析编号',
  chenggu: '查看称骨',
  numerology: '计算灵数',
  fortune: '查看流日',
}
const noQuestion = [
  'chinese-name',
  'chinese-naming',
  'character-query',
  'number-energy',
  'dream',
  'bazi-reverse',
  'calendar',
  'almanac',
  'zhouyi',
  'chenggu',
]
function Config({ t, f, set }: { t: Tool; f: Form; set: Setter }) {
  const id = t.id
  const bind = (k: string) => ({ value: f[k], set: (v: string) => set(k, v) })
  const year = (
    <Field
      label={id === 'numerology' ? '个人年对应年份' : '公历年份'}
      type="number"
      min={1900}
      max={2100}
      {...bind('year')}
    />
  )
  let special: ReactNode = null
  switch (id) {
    case 'meihua':
    case 'xiaoliuren':
      special = (
        <>
          <Select
            label={id === 'meihua' ? '起卦方式' : '起课方式'}
            {...bind('method')}
            options={
              id === 'meihua'
                ? [
                    ['time', '以时间起卦'],
                    ['number', '数字起卦'],
                    ['sound', '声音次数'],
                    ['random', '随机起卦'],
                  ]
                : [
                    ['time', '月日时起课'],
                    ['number', '三数起课'],
                  ]
            }
          />
          {id === 'meihua' && ['number', 'sound'].includes(f.method) && (
            <Field
              label={f.method === 'number' ? '一个正整数' : '声音次数'}
              {...bind('value')}
              type="number"
              min={1}
              placeholder="请输入正整数"
            />
          )}
          {id === 'xiaoliuren' && f.method === 'number' && (
            <div className="three-fields">
              {f.nums.map((n: string, i: number) => (
                <Field
                  key={i}
                  label={'第' + '一二三'[i] + '数'}
                  type="number"
                  min={1}
                  placeholder="正整数"
                  value={n}
                  set={(v) =>
                    set(
                      'nums',
                      f.nums.map((x: string, k: number) => (i === k ? v : x)),
                    )
                  }
                />
              ))}
            </div>
          )}
        </>
      )
      break
    case 'liuyao':
      special = (
        <>
          <Segments
            value={f.method}
            set={(v) => set('method', v)}
            items={[
              ['coins', '三钱摇卦'],
              ['manual', '手动录卦'],
              ['yarrow', '蓍草起卦'],
            ]}
          />
          {f.method === 'manual' && (
            <div className="two-fields manual-rows">
              {f.manual.map((v: number, i: number) => (
                <Select
                  key={i}
                  label={['初爻（下）', '二爻', '三爻', '四爻', '五爻', '上爻'][i]}
                  value={v}
                  set={(a) =>
                    set(
                      'manual',
                      f.manual.map((n: number, j: number) => (j === i ? +a : n)),
                    )
                  }
                  options={[6, 7, 8, 9].map((a) => [a, a + ' · ' + yaoNames[a]])}
                />
              ))}
            </div>
          )}
          {f.method === 'yarrow' && <p className="hint">按十八变模拟分堆，三变得一爻，共六爻。</p>}
        </>
      )
      break
    case 'qimen':
      special = (
        <div className="two-fields">
          <Select
            label="排局方式"
            {...bind('qimen')}
            options={[
              ['zhuanpan', '转盘'],
              ['feipan', '飞盘'],
            ]}
          />
          <Select
            label="排盘范围"
            {...bind('scope')}
            options={[
              ['hour', '时家'],
              ['day', '日家'],
              ['month', '月家'],
              ['year', '年家'],
            ]}
          />
        </div>
      )
      break
    case 'lingqian':
    case 'ssgw': {
      const n = id === 'ssgw' ? 92 : f.book.includes('四十一') ? 41 : f.book.includes('六十四') ? 64 : 100
      special = (
        <>
          {id === 'lingqian' && <Select label="选一筒签" {...bind('book')} options={titlesForLots} />}
          <Segments
            value={f.draw}
            set={(v) => set('draw', v)}
            items={[
              ['random', '随机抽签'],
              ['manual', '按签号查签'],
            ]}
          />
          {f.draw === 'manual' ? (
            <Field label={'签号（1 – ' + n + '）'} type="number" min={1} max={n} {...bind('no')} />
          ) : (
            <div className="ritual-symbol">
              <Artifact i={7} />
              <span>共 {n} 支签</span>
            </div>
          )}
        </>
      )
      break
    }
    case 'numerology':
      special = (
        <>
          {year}
          <Field label="英文名或拼音（选填）" placeholder="例如 Lin Yue" maxLength={80} {...bind('value')} />
        </>
      )
      break
    case 'astro-dice':
    case 'qijing':
    case 'yapai':
    case 'geomancy':
    case 'sanshan-shengbei':
      special = (
        <div className="ritual-symbol">
          <Artifact i={t.icon} />
          <span>{t.desc}</span>
        </div>
      )
      break
    case 'mo': {
      const opts = 'A RA PA TSA NA DHI'.split(' ').map((v, i) => [i, v] as [number, string])
      special = (
        <>
          <Segments
            {...bind('draw')}
            items={[
              ['random', '随机掷骰'],
              ['manual', '录入音节'],
            ]}
          />
          {f.draw === 'manual' ? (
            <div className="two-fields">
              <Select label="第一次" value={f.s1 || 0} options={opts} set={(v) => set('s1', v)} />
              <Select label="第二次" value={f.s2 || 0} options={opts} set={(v) => set('s2', v)} />
            </div>
          ) : (
            <div className="ritual-symbol">
              <Artifact i={11} />
            </div>
          )}
        </>
      )
      break
    }
    case 'horary':
      special = (
        <>
          <GeoFields p={f.p} on={(v) => set('p', adjustTime(v, f.at))} placeLabel="提问地点" />
          <ZoneField p={f.p} on={(v) => set('p', v)} />
          <Select
            label="事体宫"
            {...bind('house')}
            options={subjects.map((v, i) => [i + 1, '第 ' + (i + 1) + ' 宫 · ' + v])}
          />
        </>
      )
      break
    case 'bazi-synastry':
    case 'ziwei-synastry':
      special = (
        <Select
          label="双方关系"
          {...bind('relation')}
          options={[
            ['general', '一般关系'],
            ['marriage', '伴侣'],
            ['friendship', '朋友'],
            ['workplace', '同事'],
            ['siblings', '兄弟姐妹'],
            ['career', '合作伙伴'],
          ]}
        />
      )
      break
    case 'fortune':
      special = <Field label="查看哪一天" type="date" {...bind('reference')} />
      break
    case 'almanac':
      special = (
        <>
          <Select
            label="选择事项"
            {...bind('event')}
            options={[
              ['move', '搬家入宅'],
              ['marriage', '婚嫁'],
              ['opening', '开业'],
              ['contract', '签约'],
              ['travel', '出行'],
              ['study', '入学'],
              ['renovation', '装修'],
            ]}
          />
          <div className="two-fields">
            <Field label="开始日期" type="date" {...bind('from')} />
            <Field label="结束日期" type="date" {...bind('to')} />
          </div>
          <p className="hint">一次可查看连续 31 天。</p>
        </>
      )
      break
    case 'bazhai':
    case 'xuankong':
    case 'residential':
      special = (
        <>
          {id !== 'bazhai' && <Field label="住宅建成年份" type="number" {...bind('period')} />}
          {id === 'xuankong' ? (
            <div className="two-fields">
              <Select label="坐山" options={mountains} {...bind('mountain')} />
              <Field label="查看日期" type="date" {...bind('reference')} />
            </div>
          ) : (
            <>
              <Select
                label="测量方向"
                options={[
                  ['door-to-interior', '门外向室内'],
                  ['sit', '坐山方向'],
                ]}
                {...bind('reading')}
              />
              <Field
                label="方位角（真北为 0°）"
                hint="从正北起顺时针读数，正东为 90°，正南为 180°。"
                type="number"
                step=".01"
                placeholder="0 – 359.99"
                {...bind('degree')}
              />
            </>
          )}
        </>
      )
      break
    case 'zhouyi':
      special = <HexSelect f={f} set={set} />
      break
    case 'bazi-reverse':
      special = (
        <>
          <div className="two-fields">
            {f.pillars.map((n: string, i: number) => (
              <Field
                key={i}
                label={'年月日时'[i] + '柱'}
                value={n}
                maxLength={2}
                set={(v) =>
                  set(
                    'pillars',
                    f.pillars.map((c: string, j: number) => (i === j ? v : c)),
                  )
                }
                placeholder={['甲辰', '丙寅', '戊戌', '庚申'][i]}
              />
            ))}
          </div>
          <div className="two-fields">
            <Field label="起始年" type="number" {...bind('startYear')} />
            <Field label="结束年" type="number" {...bind('endYear')} />
          </div>
        </>
      )
      break
    case 'chinese-naming':
      special = (
        <>
          <Field label="姓氏" placeholder="单姓或复姓" maxLength={2} {...bind('value')} />
          <div className="two-fields">
            <Select
              label="名字长度"
              {...bind('nameLength')}
              options={[
                [1, '一个字'],
                [2, '两个字'],
              ]}
            />
            <Select
              label="用字倾向"
              {...bind('style')}
              options={[
                ['general', '通用'],
                ['female', '偏女性'],
                ['male', '偏男性'],
              ]}
            />
          </div>
        </>
      )
      break
    case 'chinese-name':
      special = (
        <>
          <Field label="完整姓名" placeholder="例如 李知远" maxLength={8} {...bind('value')} />
          <Select
            label="姓氏长度"
            {...bind('surnameLength')}
            options={[
              [1, '单姓'],
              [2, '双字复姓'],
            ]}
          />
        </>
      )
      break
    case 'number-energy':
      special = (
        <>
          <Select
            label="编号类别"
            {...bind('type')}
            options={[
              ['general', '普通数字'],
              ['plate', '车牌'],
              ['phone', '手机号'],
            ]}
          />
          <Field label="编号" maxLength={32} placeholder="例如 123456" {...bind('value')} />
        </>
      )
      break
    case 'dream':
    case 'zhuge':
    case 'character-query':
      special = (
        <Field
          label={id === 'dream' ? '梦中事物' : id === 'zhuge' ? '三个汉字' : '查询文字'}
          placeholder={id === 'dream' ? '例如 鱼' : id === 'zhuge' ? '例如 定乾坤' : '例如 知远'}
          maxLength={id === 'zhuge' ? 3 : 20}
          {...bind('value')}
        />
      )
      break
    default:
      if (years.includes(id)) special = year
  }
  return (
    <>
      {t.people > 0 && <Birthday t={t} f={f} set={set} />}
      {t.paired && <Birthday t={t} f={f} set={set} who={2} />}
      {special}
      {castTools.includes(id) && (
        <div className="field">
          <div className="label-line">
            <span>
              <Clock3 size={16} />
              起盘时刻
            </span>
            <button type="button" className="link" onClick={() => set('at', '')}>
              此刻
            </button>
          </div>
          <input
            type="datetime-local"
            aria-label="指定起盘时刻"
            value={f.at}
            onChange={(e) => set('at', e.target.value)}
          />
          <small>
            留空使用当前时间。
            {id === 'horary' ? '指定时间按提问地的时差换算。' : '指定时间使用北京时间 UTC+8。'}
          </small>
        </div>
      )}
    </>
  )
}
function Aside({ t }: { t: Tool }) {
  const { go } = useX()
  return (
    <aside className="form-aside">
      <Artifact i={t.icon} />
      <h2 className="brush">{t.title}</h2>
      <p>{t.intro}</p>
      {t.deck && (
        <button className="link" onClick={() => go('library/' + t.id)}>
          <BookOpen size={16} />
          打开牌典
        </button>
      )}
      {t.people > 0 && (
        <button className="link" onClick={() => go('profile')}>
          <UserRound size={16} />
          管理个人档案
        </button>
      )}
    </aside>
  )
}
function delay() {
  return new Promise((r) => setTimeout(r, reducedMotion() ? 0 : 220))
}
export function Method({ id, repeat }: { id: string; repeat?: Entry }) {
  const t = byId[id],
    { prefs, showResult, go } = useX()
  const [f, change] = useState<Form>(() =>
    repeat?.input && repeat.parts[0]?.id === id
      ? { ...repeat.input, throws: [] }
      : initialForm(id, id === 'horary' ? undefined : prefs.person),
  )
  const [stage, move] = useState(false),
    [busy, b] = useState(false),
    [error, setError] = useState('')
  const lock = useRef(false),
    alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  function set(k: string, v: any) {
    change((p) => ({ ...p, [k]: v, ...(k === 'at' && t.id === 'horary' ? { p: adjustTime(p.p, v) } : {}) }))
    setError('')
  }
  const coins = id === 'liuyao' && f.method === 'coins'
  async function run(hand?: Choice[]) {
    if (lock.current) return
    try {
      validate(id, f)
      if (coins && f.throws.length < 6) throw Error('请先完成六次摇卦。')
      lock.current = true
      b(true)
      setError('')
      const [p] = await Promise.all([compute(id, f, hand), delay()])
      const entry = entryOf([p], f)
      entry.key = id
      const usedP = t.people || id === 'horary' ? f.p : blankPerson()
      entry.input = { ...f, p: usedP, p2: t.paired ? f.p2 : blankPerson() }
      if (alive.current) showResult(entry)
    } catch (e) {
      if (alive.current) setError(errorText(e))
    } finally {
      lock.current = false
      if (alive.current) b(false)
    }
  }
  if (stage)
    return (
      <Draw
        f={f}
        id={id}
        back={() => {
          move(false)
          setError('')
        }}
        finish={(p) => run(p)}
        busy={busy}
        error={error}
      />
    )
  return (
    <div className="subpage method-page">
      <Heading title={t.title} tool={t} sub={t.desc} />
      <ReadingNotice />
      <div className="method-layout">
        <Aside t={t} />
        <form
          noValidate
          className="panel form-stack"
          onSubmit={(e) => {
            e.preventDefault()
            if (t.deck) {
              move(true)
              window.scrollTo(0, 0)
            } else run()
          }}
        >
          <div className="mobile-intro">
            <Artifact i={t.icon} />
            <p>{t.intro}</p>
          </div>
          {!noQuestion.includes(id) && <Question f={f} set={set} />}
          {t.deck ? <SpreadSelect id={id} f={f} set={set} /> : <Config t={t} f={f} set={set} />}
          {coins && <Coins f={f} set={set} run={() => run()} busy={busy} />}
          <Problem message={error} />
          {!coins && (
            <div className="actions">
              <button className="solid grow" type="submit" disabled={busy}>
                {busy ? <LoaderCircle size={17} className="spin" /> : <Sparkles size={17} />}
                {busy
                  ? '正在计算…'
                  : t.deck
                    ? '开始选牌'
                    : f.draw === 'manual'
                      ? id === 'mo'
                        ? '查看解读'
                        : '查看签文'
                      : press[id] || '开始排盘'}
              </button>
              {t.deck && (
                <button className="soft" type="button" onClick={() => run()} disabled={busy}>
                  <Shuffle size={16} />
                  随机抽取
                </button>
              )}
            </div>
          )}
          {t.deck && (
            <button type="button" className="link hide-wide" onClick={() => go('library/' + id)}>
              <BookOpen size={16} />
              查看牌典
            </button>
          )}
        </form>
      </div>
    </div>
  )
}
export function Combine({ repeat }: { repeat?: Entry }) {
  const { prefs, showResult } = useX()
  const [kind, mode] = useState(repeat?.combineMode || 'ask'),
    [ids, select] = useState<string[]>(repeat?.parts.map((v) => v.id) || ['tarot', 'meihua']),
    [f, change] = useState<Form>(repeat?.input || initialForm('tarot', prefs.person)),
    [error, setError] = useState(''),
    [busy, wait] = useState('')
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  const birth = kind === 'birth',
    opts = birth ? bornTools : chooseTools
  const [all, setAll] = useState(false)
  const set = (k: string, v: any) => {
    change({ ...f, [k]: v })
    setError('')
  }
  const target = {
    ...tools[1],
    id: 'combine',
    gender: ids.some((id) => byId[id].gender),
    where: ids.some((id) => byId[id].where),
    exact: ids.some((id) => byId[id].exact),
  }
  async function run() {
    if (ids.length < 2 || ids.length > 4) {
      setError('请选择两至四种方式。')
      return
    }
    const inputs = ids.map((id) => ({
      ...initialForm(id, f.p),
      question: f.question,
      spread: id === 'tarot' ? 'three_card' : 'three',
    }))
    const at = new Date()
    try {
      setError('')
      ids.forEach((id, i) => validate(id, inputs[i]))
      const parts = []
      for (const [i, id] of ids.entries()) {
        if (!alive.current) return
        wait('正在计算' + byId[id].title + '…')
        parts.push(await compute(id, inputs[i], undefined, at))
      }
      const e = entryOf(parts, f, birth ? '生辰合参' : '一问多算')
      e.input = { ...f, p: birth ? f.p : blankPerson() }
      e.combineMode = kind
      e.key = 'combine'
      if (alive.current) showResult(e)
    } catch (e) {
      if (alive.current) setError(errorText(e))
    } finally {
      if (alive.current) wait('')
    }
  }
  return (
    <div className="subpage combine-page">
      <Heading title="多法合参" sub="选两到四种方法，放在同一页对照。" />
      <ReadingNotice />
      <div className="combine-layout">
        <div className="panel form-stack">
          <Segments
            value={kind}
            set={(v) => {
              if (v !== kind) {
                mode(v)
                select(v === 'birth' ? ['bazi', 'astrolabe'] : ['tarot', 'meihua'])
                setError('')
                setAll(false)
              }
            }}
            items={[
              ['ask', '一问多算'],
              ['birth', '生辰合参'],
            ]}
          />
          <Question f={f} set={set} label={birth ? '想了解哪一方面？' : '这次想问什么？'} />
          {birth && <Birthday t={target} f={f} set={set} />}
          <div className="label-line">
            <h2 className="section-head">
              <Sun />
              选择方式
            </h2>
            <span className="hint">{ids.length} / 4</span>
          </div>
          <div className="checks">
            {opts.slice(0, all ? opts.length : 8).map((id) => {
              const t = byId[id],
                on = ids.includes(id)
              return (
                <button
                  type="button"
                  key={id}
                  className={on ? 'on' : ''}
                  aria-pressed={on}
                  onClick={() => {
                    if (!on && ids.length >= 4) {
                      setError('最多选择四种，先取消一种再添加。')
                      return
                    }
                    setError('')
                    select(on ? ids.filter((k) => id !== k) : [...ids, id])
                  }}
                >
                  <Artifact i={t.icon} />
                  <span>{t.title}</span>
                  <i>{on && <Check size={13} />}</i>
                </button>
              )
            })}
          </div>
          {opts.length > 8 && (
            <button className="link" onClick={() => setAll(!all)}>
              {all ? '收起' : '展开其余 ' + (opts.length - 8) + ' 种方式'}
              <ChevronDown size={15} />
            </button>
          )}
          <p className="hint">
            {birth
              ? '使用同一组出生资料，各自按对应规则计算。'
              : '抽牌和投掷采用随机方式，时间起卦使用同一时刻。'}
          </p>
          <Problem message={error} />
          <button className="solid" disabled={!!busy || ids.length < 2} onClick={run}>
            {busy ? <RefreshCcw className="spin" size={18} /> : <Sparkles size={18} />}
            {busy || '开始合参'}
          </button>
        </div>
        <aside className="panel compare-aside">
          <h2 className="brush">本次合参</h2>
          <p className="hint">{localDate().replaceAll('-', ' / ')}</p>
          {ids.map((id) => (
            <div key={id}>
              <Artifact i={byId[id].icon} />
              <span>
                {byId[id].title}
                <small>{byId[id].desc}</small>
              </span>
            </div>
          ))}
          {!ids.length && <p className="dim">选择后将在这里显示。</p>}
          <p className="hint">不同方法的象征可以互相补充。留意差异，写下你更认同的说法。</p>
        </aside>
      </div>
    </div>
  )
}
