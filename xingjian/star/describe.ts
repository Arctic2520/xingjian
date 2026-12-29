import type { Form, Reading } from './core'
import { timeCN } from './core'
import { byId } from './catalog'

const elements: Record<string, string> = {
  木: '生长与伸展，留意什么环境有助于你持续学习。',
  火: '表达与热情，留意怎样让行动有稳定的节奏。',
  土: '承载与协调，留意责任和个人空间如何平衡。',
  金: '取舍与边界，留意哪些标准能真正帮你做决定。',
  水: '流动与观察，留意信息怎样转化成你的下一步行动。',
}
const signs: Record<string, string> = {
  白羊: '主动尝试',
  金牛: '稳定积累',
  双子: '好奇交流',
  巨蟹: '照料与归属',
  狮子: '展现与创造',
  处女: '细致整理',
  天秤: '协商与平衡',
  天蝎: '深入探究',
  射手: '扩展视野',
  摩羯: '承担与规划',
  水瓶: '独立思考',
  双鱼: '想象与共情',
}
const little: Record<string, string> = {
  大安: '安定守常。先把已经谈妥的安排落实，观察事情能否自然推进。',
  留连: '拖延、反复。先找出卡住的环节，给等待设一个期限。',
  速喜: '消息与进展。提前准备好收到回应后要做的第一件事。',
  赤口: '容易争执。把关键约定说得具体，先确认彼此理解一致。',
  小吉: '助力与协作。留意身边能提供具体帮助的人，从小处开始。',
  空亡: '信息尚不充分。先确定你等待的对象是否存在，再考虑投入。',
}
const hexGuide: Record<string, string> = {
  乾: '先辨认自己所处的阶段，再决定何时主动。',
  坤: '留意周围人的节奏，看看有什么值得耐心承接。',
  震: '变化突然而至时，先稳住能掌控的事情。',
  巽: '试着用持续、小幅的影响代替一次推动。',
  坎: '查清反复出现的阻碍，给每一步留下退路。',
  离: '把事情放在明处，先弄清它依靠什么才能维持。',
  艮: '有意识地停一步，划清自己与外界的边界。',
  兑: '通过真诚的交流，找出双方都愿意接受的办法。',
}
const forElements: Record<string, string> = {
  用生体: '外部有滋养主体的倾向。看看哪些资源已经可以请人协助。',
  体生用: '主体向外付出较多。先想清楚自己能承受的时间与精力。',
  用克体: '外部条件对自己形成限制。找出最难绕过的一条约束。',
  体克用: '自己有推动事情的余地。先明确要推进到什么程度。',
  比和: '两边性质相近，适合把已有共识具体化。',
}
const clean = (s: any) => (typeof s === 'string' ? s.replace(/；/g, '。').replace(/。+/g, '。').trim() : '')
export async function describe(id: string, r: any, f: Form): Promise<Reading> {
  const d = r.data,
    s = r.summary || {},
    lines: string[] = (s.lines || []).filter((v: any) => typeof v === 'string').map(clean)
  const z: Reading = {
    id,
    title: byId[id].title,
    tags: (s.tags || []).map(clean),
    body: lines[0] || byId[id].intro,
    lines: lines.slice(0, 9),
    board: r,
  }
  const put = (more: Partial<Reading>) => Object.assign(z, more)
  const pairs = (p: any) => ['year', 'month', 'day', 'hour'].map((k) => p?.[k]?.ganZhi || '—')
  if (id === 'chenggu') {
    const [{ default: table }, { SolarDay }] = await Promise.all([
      import('./data/bone.json'),
      import('tyme4ts'),
    ])
    const t = table as any,
      { year, month, day } = d.input.birth,
      p = d.chart.pillars
    const lunar = SolarDay.fromYmd(year, month, day).getLunarDay().getDay()
    const vals = [t.YEAR[p.year.ganZhi], t.MONTH[p.month.zhi], t.DAY[lunar], t.HOUR[p.hour.zhi]]
    const n = vals.reduce((s, a) => s + a, 0)
    const verdict = t.levels.find(([cut]: any) => n <= Math.round(cut * 10)) || t.levels.at(-1)
    return {
      id,
      title: Math.floor(n / 10) + ' 两 ' + (n % 10) + ' 钱',
      caption: '传统称骨',
      tags: [p.year.ganZhi + '年', p.month.zhi + '月', '农历第' + lunar + '日', p.hour.zhi + '时'],
      body: verdict[1] + '。',
      custom: { big: n + ' 钱', sub: vals.join(' ＋ ') + ' ＝ ' + n },
      extras: ['年柱 ' + p.year.ganZhi, '月支 ' + p.month.zhi, '农历日 ' + lunar, '时支 ' + p.hour.zhi].map(
        (a, i) => [a, vals[i] + ' 钱'],
      ),
      source: '沿用玄机排盘的节气年柱、月支与分段简解。各版本计重口径不同。',
    }
  }
  switch (id) {
    case 'bazi': {
      const p = d.chart?.pillars,
        t = d.chart?.strength
      if (!p?.day) {
        put({
          title: '三柱与候选时辰',
          body: '未指定出生时刻。请对照下方的候选时辰，留意哪些结论会随时柱变化。',
        })
        break
      }
      const tags = pairs(p)
      put({
        title: (p.day.gan || '') + p.day.stemElement + '日主',
        tags,
        body:
          '日柱为' +
          p.day.ganZhi +
          '，生于' +
          p.month.zhi +
          '月。传统五行以' +
          p.day.stemElement +
          '象征' +
          elements[p.day.stemElement],
        tip: t?.status
          ? '本盘的日主强弱为「' + t.status + '」。强弱描述五行在节令中的相对力量，与个人能力无关。'
          : '',
        custom: { pillars: tags },
        source: d.chart.basis?.chinaDstWarning
          ? '出生日期在中国大陆历史夏令时区间内。如果原始记录采用夏令时，请核对后把当地 UTC 时差改为 +9。'
          : undefined,
      })
      break
    }
    case 'ziwei': {
      const n = d.natal,
        p = n.palaces.find((x: any) => x.name === '命宫'),
        stars = p?.majorStars.map((a: any) => a.name).join('、')
      put({
        title: '命宫在' + n.soulBranch + ' · ' + n.fiveElementsClass,
        tags: ['命主 ' + n.soul, '身主 ' + n.body, '身宫 ' + n.bodyBranch],
        body:
          (stars ? '命宫主星为' + stars + '。' : '命宫没有主星，可同时对照迁移宫的主星。') +
          '命宫常用来观察一贯的处事习惯，身宫则提示平时精力投向的领域。',
        tip: '先看命宫，再对读财帛、官禄与迁移三宫，分别对应资源、工作和外部环境。',
      })
      break
    }
    case 'bazi-ziwei':
    case 'minglu': {
      const q = d.charts || d,
        p = q.bazi?.chart?.pillars,
        n = q.ziwei?.natal
      if (p && n)
        put({
          title: p.day.ganZhi + '日 · 命宫在' + n.soulBranch,
          tags: pairs(p),
          body:
            '日主' +
            p.day.gan +
            p.day.stemElement +
            '，紫微命主' +
            n.soul +
            '，身主' +
            n.body +
            '。先从日主与月令看自身节奏，再对照命宫和身宫里出现的主星。',
          tip:
            id === 'minglu'
              ? '下方可继续查看西洋星盘和八宅命卦。'
              : '同一生辰用两种体系描述，分别记录有共鸣的地方。',
        })
      break
    }
    case 'instant':
      if (d.bazi?.pillars)
        put({
          title: '即时八字与紫微',
          tags: pairs(d.bazi.pillars),
          body: lines[0] + '。这是起盘时刻的四柱与紫微盘。',
        })
      break
    case 'bazi-synastry':
      put({
        title: '日柱对照',
        tags: lines.slice(0, 2),
        body: '把两个人的日干与日支分开看。日干常用来观察表达方式，日支可作为讨论日常相处节奏的起点。',
        tip: '两人遇到分歧时，各自更需要空间还是即时回应？',
      })
      break
    case 'ziwei-synastry':
      put({
        title: '两人的十二宫',
        body: lines.join('。') + '。可先读命宫与夫妻宫，再看同一颗主星落在两人各自的哪个生活领域。',
      })
      break
    case 'astrolabe-synastry': {
      const a = d.aspects?.[0]
      if (a)
        put({
          title: a.person1Name + '与' + a.person2Name + ' · ' + a.label,
          tags: lines,
          body:
            '比较盘中，一方的' +
            a.person1Name +
            '和另一方的' +
            a.person2Name +
            '形成' +
            a.label +
            '。结合两颗星分别落入的宫位，看看这段互动最容易出现在哪里。',
          tip: '回忆一次合作顺利的经历，哪些分工可以保留下来？',
        })
      break
    }
    case 'astrolabe': {
      const sun = d.points.find((x: any) => x.id === 'sun'),
        moon = d.points.find((x: any) => x.id === 'moon'),
        asc = d.angles?.find((x: any) => x.id === 'asc')
      const trio = [sun, moon, asc].filter(Boolean)
      put({
        title: '太阳' + sun.sign + ' · 月亮' + moon.sign + (asc ? ' · 上升' + asc.sign : ''),
        tags: trio.map((t) => t.name + ' ' + t.sign + '座 ' + t.degreeInSign.toFixed(1) + '°'),
        body:
          '太阳常对应想成为怎样的人，' +
          sun.sign +
          '座的关键词是' +
          signs[sun.sign] +
          '。月亮侧重情绪需要，' +
          moon.sign +
          '座的关键词是' +
          signs[moon.sign] +
          '。',
        tip: asc
          ? '上升' + asc.sign + '提示你初入一个环境时，可能先表现出「' + signs[asc.sign] + '」的一面。'
          : '',
        extras: trio.map((v) => [
          v.name + ' · ' + v.sign + '座',
          signs[v.sign] + (v.house ? '，第 ' + v.house + ' 宫' : ''),
        ]),
      })
      break
    }
    case 'vedic':
      put({
        title: '上升' + d.lagna.signZh,
        tags: ['太阳 ' + d.grahas.sun.signZh, '月亮 ' + d.grahas.moon.signZh],
        body:
          '按恒星黄道，上升在' + d.lagna.signZh + '。先从第一宫看整体布局，再查看月亮所在的星宿与大运分期。',
        tip: '同一时刻按热带黄道计算时，星座位置可能不同。',
      })
      break
    case 'human-design':
      put({
        title: d.type.nameZh,
        tags: [d.authority.nameZh, lines[0]?.split(' · ')[1]].filter(Boolean),
        body: '在这套体系中，' + d.type.nameZh + '的策略是' + d.type.strategyZh + '。',
        tip: d.authority.guidanceZh,
      })
      break
    case 'maya':
      put({
        title: 'Kin ' + d.kin + ' · ' + d.fullName,
        tags: d.seal.keywords,
        body:
          '你的图腾为' +
          d.seal.nameZh +
          '，行动词是「' +
          d.seal.actionZh +
          '」。把「' +
          d.seal.powerZh +
          '」和「' +
          d.seal.essenceZh +
          '」放在一起，可以怎样描述最近发生的一件事？',
        tip: lines[1],
      })
      break
    case 'suyao':
      put({
        title: '两种星宿关系',
        tags: lines,
        body: '农历法以出生月日推宿，恒星法依据月亮的实际位置。两者可分别作为相处话题，关系仍要看共同经历。',
      })
      break
    case 'qimen':
    case 'qimen-lifetime': {
      if (id === 'qimen')
        put({
          title: tagsText(z.tags[0]) + ' · ' + d.zhiShi + '当值',
          body:
            '值符为' +
            d.zhiFu +
            '，值使为' +
            d.zhiShi +
            '。值符用来观察主导局面的条件，值使提示事情采用的渠道。',
          tip: '在下方九宫中找到' + d.zhiShi + '，看看同宫的天盘干、地盘干与九星。',
        })
      else
        put({
          title: z.tags[0] + ' · 终身局',
          body: lines.slice(0, 2).join('。') + '。从本命局与各十年阶段的变化看长期节奏。',
        })
      break
    }
    case 'meihua':
    case 'liuyao': {
      const hx = (await import('./data/zhouyi.json')).default,
        h = hx.find((v) => v.name === d.originalName),
        isMei = id === 'meihua'
      const changed: number[] = isMei ? [d.movingYao.position] : d.changingYaos.map((c: any) => c.position)
      const same = !changed.length || d.changedName === d.originalName
      let body =
        (changed.length ? '第' + changed.join('、') + '爻动。' : '本次为静卦。') + (h ? hexGuide[h.upper] : '')
      if (isMei) {
        const relation = d.analysis.tiYongRelation
        body =
          '体卦为' +
          d.tiGua.name +
          d.tiGua.element +
          '，用卦为' +
          d.yongGua.name +
          d.yongGua.element +
          '，两者为' +
          relation +
          '。' +
          (forElements[relation] || (relation === '体用比和' ? forElements['比和'] : body))
      }
      put({
        title: d.originalName + (same ? ' · 静卦' : ' 之 ' + d.changedName),
        body,
        tip: h?.daXiang,
        custom: { yaos: isMei ? undefined : d.yaoArray, hex: h?.id, changed, coins: d.generation?.coinThrows },
        extras: h
          ? [
              ['本卦卦辞', h.guaCi],
              ...h.yaos
                .filter((v) => changed.includes(v.position))
                .map((v) => [v.positionName + ' · ' + v.yaoCi, v.xiaoXiang] as [string, string]),
            ]
          : [],
      })
      break
    }
    case 'liuren':
      put({
        title: z.tags[2] || '四课三传',
        body: '月将加占时后，依四课取传。初传看发端，中传看转折，末传观察事情的收束。',
        tip: lines[1],
      })
      break
    case 'jinkoujue':
      put({
        title: '四位起课',
        body: '本课' + z.tags.join('，') + '。发用指这一课里作为观察中心的一位，先看其与其余三位的生克。',
      })
      break
    case 'xiaoliuren':
      put({
        title: d.primary.name,
        body: little[d.primary.name] || lines[0],
        tip: lines[0],
        custom: { big: d.primary.name, sub: d.methodLabel },
      })
      break
    case 'ssgw':
      put({
        title: d.title,
        caption: '三山国王 · 九十二签',
        tags: [d.details['吉凶'] || '三山国王'],
        body: d.details['核心寓意'] || d.details['解签总论'],
        tip: d.details['提醒'],
        custom: { poem: d.poem },
        extras: [['典故', d.story]],
      })
      break
    case 'zhuge':
      put({
        title: '第 ' + d.number + ' 签 · ' + d.text,
        body: d.interpretation?.interpretation || d.sign.summary,
        tip: d.interpretation?.condition,
        custom: { poem: d.sign.poem },
      })
      break
    case 'sanshan-shengbei':
      put({ title: z.tags[1] || '四筶合局', body: lines.join('。'), tip: d.target?.tripod?.keyAdvice })
      break
    case 'yapai':
      put({
        title: d.spreadNameZh,
        body: '九张牙牌共 ' + d.totalPips + ' 点，分成三组依次读初运、中程与归宿。',
        extras: d.groups.map((v: any) => [v.nameZh + ' · ' + v.result.nameZh, v.result.meaningZh]),
      })
      break
    case 'calendar': {
      const terms = d.result.terms
      put({
        title: f.year + ' 年 · 二十四节气',
        board: undefined,
        tags: ['北京时间', '共 ' + terms.length + ' 个节气'],
        body: '节与气交替排列。春分、夏至、秋分、冬至是观察四季变化的四个重要节点。',
        extras: terms.map((v: any) => [v.name, timeCN(new Date(v.utcTimestamp)).replace('T', ' ')]),
      })
      break
    }
    case 'zhouyi': {
      const h = d.result.hexagram
      put({
        title: '第 ' + h.id + ' 卦 · ' + h.name,
        board: undefined,
        tags: ['上' + h.upper, '下' + h.lower, h.palace + '宫'],
        body: h.guaCi,
        tip: h.daXiang,
        custom: { hex: h.id },
        extras: [
          ['彖传', h.tuanCi],
          ...h.yaos.map((x: any) => [x.positionName + ' · ' + x.yaoCi, x.xiaoXiang]),
        ],
        source: '《周易》经文来自维基文库各页贡献者，由命语整理，按 CC BY-SA 4.0 提供。',
      })
      break
    }
    case 'bazi-reverse':
      put({
        title: '找到 ' + d.candidateCount + ' 个候选时段',
        board: undefined,
        tags: f.pillars,
        body: d.candidateCount
          ? '以下时段均满足给出的四柱。右侧结束时刻属于下一个时段。'
          : '此区间内没有相符时段。请核对各柱干支，或扩大年份范围。',
        extras: d.candidates.map((v: any) => [
          v.start.slice(0, 10),
          v.start.slice(11, 19) +
            ' 至 ' +
            (v.end.slice(0, 10) === v.start.slice(0, 10) ? '' : v.end.slice(0, 10) + ' ') +
            v.end.slice(11, 19),
        ]),
      })
      break
    case 'almanac': {
      const ds = d.recommendations.preferredDays || []
      put({
        title: d.topicLabel + ' · ' + d.days.length + ' 天',
        tags: ds.slice(0, 4).map((v: any) => v.date),
        body: ds.length
          ? '按所选事项，优先列出 ' + ds.length + ' 个候选日。可在下方查看每日冲合与宜忌，再结合实际日程挑选。'
          : '按所选事项，这段日期没有优先候选日。下方可逐日查阅传统历注。',
        extras: ds.slice(0, 5).map((v: any) => [v.date + ' ' + v.weekday, v.lunarDate + ' · ' + v.tier]),
      })
      break
    }
    case 'chinese-name': {
      const s = d.analysis.chars || []
      put({
        title: f.value.trim(),
        tags: s.map((v: any) => v.char + ' · ' + v.kangxiStrokes + ' 画 ' + v.wuxing),
        body: lines.join('，') + '。文字按康熙字形计笔画，可能与日常书写不同。',
        tip: s.map((v: any) => v.pinyin).join(' '),
      })
      break
    }
    case 'chinese-naming':
      put({
        title: f.value + '姓 · ' + d.candidates.length + ' 个名字',
        tags: d.candidates.map((v: any) => v.fullName),
        body: '把候选名和姓氏连起来念一遍，看看读音、声调和字形是否合意。下方可查看每个名字的释义。',
      })
      break
    case 'character-query':
      put({
        title: d.result.text,
        tags: d.result.characters.map((z: any) => z.char + ' · ' + (z.detail?.pinyin || '未收录')),
        body: '按字查阅读音、笔画和字义。字典里的读音可能与具体姓氏或方言读法不同。',
      })
      break
    case 'number-energy':
      put({
        title: '主数 ' + d.primaryIndex,
        tags: [d.primaryNumerology?.poem, lines[0]].filter(Boolean),
        body: d.primaryNumerology?.text || lines[0],
        tip: '编号在这里仅作文化取象，保留真实用途中的便利和隐私更重要。',
      })
      break
    case 'residential':
    case 'bazhai': {
      const h = d.houses?.[0],
        p = (d.persons || d.bazhai?.persons)?.[0]
      if (h)
        put({
          title: '坐' + h.sitMountain + '向' + h.facingMountain,
          tags: [p ? '命卦 ' + p.gua : '', h.houseGua ? '宅卦 ' + h.houseGua : ''].filter(Boolean),
          body:
            '坐山指房屋背靠的方向，朝向与之相反。' +
            (p ? '命卦属于' + p.group + '命。' : '') +
            '若测量刚好靠近分界，建议核对角度和测量方向。',
        })
      break
    }
    case 'xuankong': {
      const a = d.charts[0]
      if (a)
        put({
          title: '坐' + a.sitMountain + '向' + a.facingMountain,
          tags: [a.period.yuan + a.period.yun + '运', a.mode, a.formation].filter(Boolean),
          body:
            '住宅建成年落在' +
            a.period.startYear +
            ' 至 ' +
            a.period.endYear +
            ' 年之间。飞星盘按坐山和朝向分别排出山星与向星。',
        })
      break
    }
    case 'taiyi':
    case 'huangji-jingshi':
    case 'wuyun-liuqi':
      put({
        title: f.year + ' 年 · ' + (z.tags.at(-1) || byId[id].title),
        body: lines.join('。'),
        tip: byId[id].intro,
      })
      break
    case 'qizheng':
      put({
        title: lines[0]?.split('，')[0] || '七政四余',
        body: lines[2] || lines[0],
        tip: '可将主星和命宫作为读盘的起点，逐项查看下方星曜落宫。',
      })
      break
    case 'horary':
      put({
        title: '事体宫 · 第 ' + f.house + ' 宫',
        body: lines[0] + '。第一宫代表发问的人，事体宫代表所问的人或事。',
        tip: lines[1],
      })
      break
  }
  z.body = clean(z.body) || byId[id].intro
  z.tags = z.tags.filter(Boolean).map(String)
  return z
}
const tagsText = (s: string) => s || '奇门'
