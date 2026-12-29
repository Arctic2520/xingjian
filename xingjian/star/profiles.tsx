import { useEffect, useState } from 'react'
import { Check, MapPin, UserRound, Search, ChevronDown, Trash2 } from 'lucide-react'
import { blankPerson, personA, type Person } from './core'
import { Modal, Heading, Segments, Ask, Problem, Loading, useX } from './ui'
import { checkPerson, errorText } from './compute'
import { adjustTime, cityList, type Loc } from './places'
const cities = [
  '北京市',
  '上海市',
  '广州市',
  '深圳市',
  '杭州市',
  '成都市',
  '重庆市',
  '武汉市',
  '南京市',
  '西安市',
  '香港',
  '台北市',
]
function CityModal({ close, pick }: { close: () => void; pick: (c: Loc) => void }) {
  const [places, setPlaces] = useState<Loc[]>([]),
    [q, s] = useState(''),
    [error, setError] = useState('')
  useEffect(() => {
    cityList()
      .then(setPlaces)
      .catch(() => setError('城市库未能加载。可以返回手动填写经纬度。'))
  }, [])
  const rows = q.trim()
    ? places
        .filter(
          (x) =>
            x.name.replaceAll(' ', '').includes(q.trim().replaceAll('臺', '台')) ||
            x.aliases.includes(q.trim().toLowerCase()),
        )
        .sort((a, b) => Number(!a.name.endsWith(q)) - Number(!b.name.endsWith(q)))
        .slice(0, 100)
    : (cities
        .map((n) => places.find((i) => i.name.endsWith(n)) || places.find((i) => i.name.includes(n)))
        .filter(Boolean) as Loc[])
  return (
    <Modal title="选择出生地或观测地" close={close} className="place-modal">
      <div className="searchbox">
        <Search size={17} />
        <input
          type="search"
          value={q}
          onChange={(e) => s(e.target.value)}
          placeholder="输入省市、区县或海外城市"
          autoFocus
          aria-label="查找城市"
        />
      </div>
      <div className="small-label">{q ? '匹配地点' : '常用城市'}</div>
      <Problem message={error} />
      <div className="places">
        {!places.length && !error && <Loading message="正在读取城市库…" />}
        {rows.map((c, i) => (
          <button key={c.name + i} onClick={() => pick(c)}>
            <MapPin size={16} />
            <span>{c.name}</span>
            <small>
              {Math.abs(c.lat).toFixed(2)}°{c.lat < 0 ? 'S' : 'N'}　{Math.abs(c.lon).toFixed(2)}°
              {c.lon < 0 ? 'W' : 'E'}
            </small>
          </button>
        ))}
        {!!places.length && !rows.length && <p className="dim">暂未收录。可直接填写经纬度和当地 UTC 时差。</p>}
      </div>
      <div className="hint">所选坐标为该地区的参考点。时差按日期自动换算，记录不详时可手动调整。</div>
    </Modal>
  )
}
export function GeoFields({
  p,
  on,
  placeLabel = '出生地',
  optional = false,
}: {
  p: Person
  on: (v: Person) => void
  placeLabel?: string
  optional?: boolean
}) {
  const [open, setOpen] = useState(false),
    [manual, show] = useState(!!p.lat && !p.city)
  function set(k: keyof Person, v: string) {
    on({ ...p, [k]: v, ...(k === 'lat' || k === 'lon' ? { city: '', zoneId: undefined } : {}) })
  }
  return (
    <>
      <div className="geo-block">
        <div className="label-line">
          <span>
            {placeLabel}
            {optional ? '（可选）' : ''}
          </span>
          <button className="link" type="button" onClick={() => show(!manual)}>
            {manual ? '收起坐标' : '手动填经纬度'}
            <ChevronDown size={14} />
          </button>
        </div>
        <button type="button" className="location-select" onClick={() => setOpen(true)}>
          <MapPin size={17} />
          <span>{p.city || (p.lat && p.lon ? '自定位置 · ' + p.lat + '，' + p.lon : '选择城市或区县')}</span>
          <ChevronDown size={16} />
        </button>
      </div>
      {manual && (
        <div className="two-fields">
          <label className="field">
            <span>纬度（北正南负）</span>
            <input
              type="number"
              min="-90"
              max="90"
              step="any"
              placeholder="如 39.90"
              value={p.lat}
              onChange={(e) => set('lat', e.target.value)}
            />
          </label>
          <label className="field">
            <span>经度（东正西负）</span>
            <input
              type="number"
              min="-180"
              max="180"
              step="any"
              placeholder="如 116.40"
              value={p.lon}
              onChange={(e) => set('lon', e.target.value)}
            />
          </label>
        </div>
      )}
      {open && (
        <CityModal
          close={() => setOpen(false)}
          pick={(c) => {
            on(adjustTime({ ...p, city: c.name, lat: String(c.lat), lon: String(c.lon), zoneId: c.zoneId }))
            setOpen(false)
          }}
        />
      )}
    </>
  )
}
export function ZoneField({ p, on }: { p: Person; on: (v: Person) => void }) {
  return (
    <label className="field">
      <span>当地 UTC 时差（小时）</span>
      <div className="zone-input">
        <b>UTC</b>
        <input
          type="number"
          aria-label="时差小时"
          step="any"
          min={-12}
          max={14}
          value={p.zone}
          onChange={(e) => on({ ...p, zone: e.target.value, zoneId: undefined })}
        />
      </div>
      <small>
        {p.zoneId
          ? p.zone
            ? '已按 ' + p.zoneId + ' 换算，可根据记录手动修正。'
            : '该时刻可能遇到夏令时跳时或重叠，请核对钟表记录并手填实际时差。'
          : '中国标准时间为 +8，夏令时请填当时实际时差。'}
      </small>
    </label>
  )
}
export function PersonFields({
  p,
  on,
  where = false,
  gender = true,
  exact = true,
  askName = false,
  profile = false,
}: {
  p: Person
  on: (v: Person) => void
  where?: boolean
  gender?: boolean
  exact?: boolean
  askName?: boolean
  profile?: boolean
}) {
  function set(k: keyof Person, v: string) {
    on(adjustTime({ ...p, [k]: v }))
  }
  return (
    <>
      {askName && (
        <label className="field">
          <span>称呼（可选）</span>
          <input
            placeholder="昵称即可"
            value={p.name}
            maxLength={18}
            onChange={(e) => set('name', e.target.value)}
          />
        </label>
      )}
      <div className={exact ? 'two-fields' : 'one-field'}>
        <label className="field">
          <span>公历出生日期</span>
          <input
            type="date"
            aria-label="公历出生日期"
            value={p.date}
            min="1900-01-01"
            max="2100-12-31"
            onChange={(e) => set('date', e.target.value)}
          />
        </label>
        {exact && (
          <label className="field">
            <span>出生时间{profile ? '（可选）' : ''}</span>
            <input
              type="time"
              aria-label="出生时间"
              value={p.time}
              onChange={(e) => set('time', e.target.value)}
            />
          </label>
        )}
      </div>
      {gender && (
        <div className="field">
          <span>排盘性别{profile ? '（可选）' : ''}</span>
          <Segments
            label="排盘性别"
            value={p.gender}
            set={(v) => set('gender', v === p.gender && profile ? '' : v)}
            items={[
              ['female', '女'],
              ['male', '男'],
            ]}
          />
        </div>
      )}
      {where && <GeoFields p={p} on={on} optional={profile} />}
      {exact && <ZoneField p={p} on={on} />}
    </>
  )
}
export function Profile() {
  const { prefs, update, notify, go } = useX()
  const [v, set] = useState(prefs.person || blankPerson()),
    [message, error] = useState(''),
    [ask, confirm] = useState(false)
  function save() {
    try {
      checkPerson(v, { exact: !!v.time, where: !!(v.lat || v.lon) })
      if (update({ person: v })) notify('个人档案已保存在当前浏览器')
      go('home')
    } catch (e) {
      error(errorText(e))
    }
  }
  return (
    <div className="subpage narrow">
      <Heading title="个人档案" sub="这份资料会自动填入需要生辰的表单。" />
      <section className="panel form-stack">
        <div className="label-line">
          <h2 className="section-head">
            <UserRound size={18} />
            我的生辰
          </h2>
          <button
            className="link"
            onClick={() => {
              set(personA())
              error('')
            }}
          >
            填入示例
          </button>
        </div>
        <PersonFields p={v} on={set} where profile askName />
        <p className="hint">资料仅保存在当前浏览器。没有档案也能抽牌、起卦和查签。更换设备后可另行填写。</p>
        <Problem message={message} />
        <div className="row">
          <button className="solid grow" onClick={save}>
            <Check size={18} />
            保存档案
          </button>
          {prefs.person && (
            <button className="soft" onClick={() => confirm(true)}>
              <Trash2 size={17} />
              删除
            </button>
          )}
        </div>
      </section>
      {ask && (
        <Ask
          label="删除个人档案？"
          text="已保存的手记和其中的排盘结果将保留。需要时可在手记中另行删除。"
          cancel={() => confirm(false)}
          ok={() => {
            const ok = update({ person: undefined })
            set(blankPerson())
            confirm(false)
            if (ok) notify('个人档案已删除')
          }}
          confirm="删除档案"
          danger
        />
      )}
    </div>
  )
}
