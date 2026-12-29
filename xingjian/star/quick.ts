import { rand, type Reading, type Form } from './core'
import extra from './data/extra.json'

const keyNotes: Record<number, [string, string, string]> = {
  1: ['开创', '独立、主动，容易成为第一个起步的人。', '选一件不用等别人点头的小事，写清第一步。'],
  2: ['协作', '善于倾听和协调，有时会为了和气而压下真实的需要。', '在下一次商量之前，先说清自己的一个期待。'],
  3: ['表达', '容易从创作和交流中获得能量，灵感多时也容易分心。', '把脑中最鲜明的一个想法说出来或画下来。'],
  4: [
    '秩序',
    '重视稳固和规则，擅长把复杂的任务拆成可以重复的步骤。',
    '给计划留一点缓冲，把最关键的环节先做一遍。',
  ],
  5: ['探索', '对新的环境和视角敏感，行动力常来自变化和好奇。', '尝试一条新路径，同时给自己设一个结束时间。'],
  6: [
    '照料',
    '重视关系、承诺与美感，容易替身边的人担起太多责任。',
    '分清哪些事是自己想做的，哪些可以请人帮忙。',
  ],
  7: ['求知', '习惯追问原因，独处时常能发现新的联系。', '找一个可验证的问题，再去听一个不同的观点。'],
  8: ['经营', '留意资源与结果，习惯为了长远的目标安排眼前的事情。', '在成果之外，记下这次投入的时间和感受。'],
  9: ['整合', '能看到更广的视角，也擅长为经历赋予意义。', '把一件没有收尾的小事完成，给下一件事让出空间。'],
  11: ['直觉', '对微小的情绪和变化格外敏感，容易在灵感与焦虑间摆动。', '把观察到的事实和自己的猜测分开写。'],
  22: ['建造', '擅长把长远的愿景落到可执行的结构上。', '试着把一个大目标缩短到一周能完成的范围。'],
  33: [
    '引导',
    '倾向借助分享与照料传递经验，也需要给自己的成长留出位置。',
    '帮助别人前，先问清对方期待怎样的支持。',
  ],
}
function digits(x: number) {
  return String(x)
    .split('')
    .reduce((s, c) => s + Number(c), 0)
}
const root = (x: number, master = true): number =>
  x < 10 || (master && [11, 22, 33].includes(x)) ? x : root(digits(x), master)
function numbers(f: Form): Reading {
  const raw = f.p.date.replaceAll('-', ''),
    year = String(f.year)
  const sum = digits(+raw),
    n = root(sum),
    b = +raw.slice(-2),
    y = root(digits(+raw.slice(4)) + digits(+year), false)
  const alpha = String(f.value)
    .replace(/[\s'-]/g, '')
    .toUpperCase()
  if (!/^([A-Z]+)?$/.test(alpha)) throw Error('姓名数请使用英文字母或拼音，也可以留空。')
  const items: [string, string][] = [
    ['生日数 ' + root(b), keyNotes[root(b)][1]],
    [year + ' 年的个人年数 ' + y, keyNotes[y][2]],
  ]
  if (alpha) {
    let v = root([...alpha].reduce((s, c) => s + 1 + ((c.charCodeAt(0) - 65) % 9), 0))
    items.push(['姓名数 ' + v, keyNotes[v][1]])
  }
  return {
    id: 'numerology',
    title: '生命灵数 ' + n + ' · ' + keyNotes[n][0],
    tags: ['生日数 ' + root(b), '个人年 ' + y],
    body: keyNotes[n][1],
    tip: keyNotes[n][2],
    custom: { big: n, sub: [raw.split('').join(' ＋ '), sum, sum !== n ? n : ''].filter(Boolean).join(' ＝ ') },
    extras: items,
    source: '生命灵数保留 11、22、33，个人年化为个位数。英文姓名按 A 到 I 对应 1 到 9，循环排列。',
  }
}
const planets = '太阳 月亮 水星 金星 火星 木星 土星 天王星 海王星 冥王星 北交点 南交点'.split(' ')
const signs = '白羊 金牛 双子 巨蟹 狮子 处女 天秤 天蝎 射手 摩羯 水瓶 双鱼'.split(' ')
export const houses = '自我 资源 表达 家庭 创造 日常 关系 共享 远景 事业 社群 内心'.split(' ')
const why =
  '想被看见的愿望|内在的安全感|沟通和判断|吸引力和价值取向|行动的冲动|拓展和学习的机会|责任与界限|突破惯例的动力|想象与理想|深度改变的契机|想探索的新方向|习以为常的模式'.split(
    '|',
  )
const how =
  '直接地迈出一步|让节奏稳定下来|多问几个问题|照顾彼此的感受|大方展示自己的作品|从细节入手|为不同的诉求找到平衡|看清没有说出的需要|放宽观察的视野|制定一个能执行的计划|试一试和平时不同的方式|给直觉和想象留出空间'.split(
    '|',
  )
const where =
  '个人形象和自主选择|自己拥有和看重的事物|日常交流与短途往来|家庭生活和归属感|兴趣、表达与玩乐|日常事务和工作习惯|一对一的承诺与合作|共同资源和信任|学习、旅行和信念|事业方向与社会角色|朋友和共同愿景|独处时的情绪和心事'.split(
    '|',
  )
function dice(): Reading {
  const [a, b, c] = [rand(12), rand(12), rand(12)],
    tags = [planets[a], signs[b] + '座', '第 ' + (c + 1) + ' 宫']
  return {
    id: 'astro-dice',
    title: tags.join(' · '),
    tags,
    body: '在「' + where[c] + '」这件事上，留意' + why[a] + '。' + signs[b] + '座的提示是' + how[b] + '。',
    tip: '最近哪一次经历最能让你想起这组词？',
    extras: [
      [tags[0] + ' · 动力', why[a]],
      [tags[1] + ' · 方式', how[b]],
      [tags[2] + ' · 领域', where[c]],
    ],
    custom: {
      dice: [
        ['☉', '☽', '☿', '♀', '♂', '♃', '♄', '♅', '♆', '♇', '☊', '☋'][a],
        Array.from('♈♉♊♋♌♍♎♏♐♑♒♓')[b],
        String(c + 1),
      ],
    },
  }
}
const geoTitles = '道路 人群 相会 囚牢 大吉 小吉 收获 失去 喜悦 忧思 少女 少年 白色 红色 龙首 龙尾'.split(' ')
const geoText =
  '事情尚在流动中，先留有余地，观察下一次转折。|周围人的态度容易影响局面，听听群体里不同的声音。|两条线索相遇，尝试找出双方能够配合的接口。|限制已经明确，先厘清边界和手里能调动的资源。|有利条件来自长期的积累，把已经稳固的部分保护好。|眼下可能有短暂的助力，适合完成一件范围明确的小事。|看清哪些资源正在汇聚，再判断自己能承接多少。|有些负担可以放下。想想舍去什么会让生活更轻松。|向上舒展的意象，留意身边真诚的肯定和邀请。|节奏下沉，适合给未处理的感受一点时间。|温和与协调是眼前的线索，也要记得表达不同意见。|行动的冲劲很足，出手前先确定目标。|清晰而安静，试着用事实把困惑一层层拆开。|强烈的情绪容易占据注意力，等平静些再回应。|新的入口正在出现，试着迈出可以撤回的一小步。|到了适合收尾的时候，检查尚未完成的约定。'.split(
    '|',
  )
export function geomancy(seed?: number[][]): Reading {
  const m = seed ?? Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => rand(2) + 1))
  const rows = [...m, ...m.map((_, i) => m.map((v) => v[i]))]
  for (const [l, r] of [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [8, 9],
    [10, 11],
    [12, 13],
    [14, 0],
  ])
    rows.push(rows[l].map((v, i) => (v === rows[r][i] ? 2 : 1)))
  const indexes = rows.map((row) => extra.geomancy.findIndex((f) => f.rows.join() === row.join()))
  const z = indexes[14],
    label = (i: number) => geoTitles[indexes[i]]
  return {
    id: 'geomancy',
    title: '判官 · ' + geoTitles[z],
    caption: extra.geomancy[z].name,
    tags: ['右证人 ' + label(12), '左证人 ' + label(13), '调停者 ' + label(15)],
    body: geoText[z],
    tip: '把自己的条件与外部的条件分开写下，看看能从哪一边开始。',
    custom: { rows, names: indexes.map((i) => geoTitles[i]) },
    extras: [12, 13, 15].map((idx, i) => [
      ['右证人', '左证人', '调停者'][i] + ' · ' + label(idx),
      geoText[indexes[idx]],
    ]),
    source: '用四母生成四女，再取同为双、异为单。判官与第一母合成调停者。',
  }
}
const moName =
  '无垢晴空 旭日光芒 凉月甘露 明星 黄金大地 金刚之音 明灯 火上添酥 死魔 威力王 枯树 吉祥之门 甘露瓶 无源水池 甘露海 烦恼魔 金莲 甘露妙药 吉祥白伞 烈火法器 智慧空缺 扬名幢 五蕴魔 佳音之屋 金山 天子魔 满溢宝瓶 散沙山 黄金宫殿 珍宝藏 文殊显现 吉祥结 金鱼 白海螺 金轮 胜利宝幢'.split(
    ' ',
  )
const moWords =
  '把注意力从假设移回眼前，哪些事已经很清楚？|让一个想法走到亮处，问问别人看见了什么。|留一点安静的空隙，心绪平和时更容易看清下一步。|把一个清楚的方向当作路标，暂时忽略其他诱惑。|已有的基础值得珍惜，先从最稳妥的一块继续。|留意承诺的分量，想清楚哪句话是你能兑现的。|一盏小灯也能照亮近处，先把眼前的一件事说明白。|动力越旺，越需要一个合适的出口。|把这个意象理解为旧阶段的结束，给改变留下余地。|主导一件事时，也听一听没有出声的人。|旧的做法也许失去了养分，看看什么仍值得照料。|留意最近收到的邀请，哪一个值得你多了解一点？|试着接住一份好意，也把关心传递出去。|检查精力从哪里补充，避免只付出不休息。|可用的帮助可能比想象中多，从一次交流开始寻找。|先认出困扰的来源，再区分事实和情绪。|珍惜在复杂环境里依然长出来的想法。|把注意力留给能让日常恢复秩序的小习惯。|想一想，哪些关系提供了可以依靠的支持？|把力量集中在一件事上，注意说话的分寸。|眼下缺的可能是一条关键信息，先核实它。|声誉来自具体行动，留意自己怎样对待小约定。|当不同的感受纠缠，给它们分别起一个名字。|与信任的人分享一件最近的小进展。|先盘点长期积累的能力，再考虑扩大目标。|别让表面的吸引力遮住真正的代价。|有余力时，想一想还能把什么分享给别人。|分散的目标很难聚拢，先保留最重要的一个。|为一个长期目标保留稳定的时间和空间。|翻看过去的积累，可能有一项被遗忘的资源。|用一个更清晰的问题代替反复的猜想。|留意彼此的依赖，看看怎样协同才会更顺。|在变化中舒展，给自己多一种选择。|选择合适的时间，把重要的信息说清楚。|稳定的节律有助于推进，今天能重复哪一步？|记下这次完成的里程碑，也感谢参与其中的人。'.split(
    '|',
  )
function mo(f: Form): Reading {
  let index = f.draw === 'manual' ? Number(f.s1 || 0) * 6 + Number(f.s2 || 0) : rand(36)
  const v = extra.mo[index],
    tags = v.s.map((s) => s.toUpperCase())
  return {
    id: 'mo',
    title: moName[index],
    caption: v.name,
    tags,
    body: moWords[index],
    custom: { dice: tags },
    tip: '第一次掷出 ' + tags[0] + '，第二次掷出 ' + tags[1] + '。同样的两个音节，交换顺序会得到不同的组合。',
    source: '音节与图象顺序按 Tibetan Mo Reading 整理，中文意译和思考提示由星笺编写。',
  }
}
export async function quick(id: string, f: Form): Promise<Reading> {
  if (id === 'mo') return mo(f)
  if (id === 'geomancy') return geomancy()
  if (id === 'astro-dice') return dice()
  if (id === 'numerology') return numbers(f)
  if (id === 'lingqian') {
    const list = (await import('./data/lots.json')).default as any
    const v = list[f.book]
    const s = f.draw === 'manual' ? v.find((p: any) => p.no === +f.no) : v[rand(v.length)]
    if (!s) throw Error('请输入 1 至 ' + v.length + ' 之间的签号。')
    return {
      id,
      title: '第 ' + s.no + ' 签' + (s.gu ? ' · ' + s.gu : ''),
      caption: f.book,
      tags: [f.book, s.lv].filter(Boolean),
      body: s.jie || '这一签只收录签诗。读一遍，挑一句与你眼下的处境最有联系的话。',
      custom: { poem: s.shi.join('\n') },
      lines: s.shi,
      source: '签诗与传统解说出自玄机排盘签本。吉凶等级为原签用语，仅作民俗阅读。',
    }
  }
  if (id === 'qijing') {
    const v = (await import('./data/qijing.json')).default as any
    const hits = Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => rand(2)))
    const key =
      hits
        .map((h, i) => {
          const n = h.reduce((a, b) => a + b, 0)
          return n ? ' 一二三四'[n] + '上中下'[i] : ''
        })
        .join('') || '纯阴馒'
    const s = v[key]
    if (!s) throw Error('未找到该课的经文。')
    return {
      id,
      title: s.name + ' · ' + key,
      tags: s.symbol.split(' '),
      body: s.xiang,
      custom: { poem: s.shi, hits },
      lines: [s.shi],
      source: '《灵棋经》维基文库修订 2259789，玄机排盘整理。',
    }
  }
  if (id === 'dream') {
    const z = (await import('./data/dream.json')).default
    const q = f.value
      .trim()
      .replace(/^(我)?(梦见|梦到|梦中|梦里)/, '')
      .trim()
    if (!q) throw Error('试着写一个梦中的事物，比如“水”。')
    let all = z.items.filter((r) => String(r[1]).includes(q))
    const fuzzy = !all.length
    if (fuzzy)
      all = z.items.filter((r) =>
        [...q].filter((a) => !'一个的了有我和在'.includes(a)).some((a) => String(r[1]).includes(a)),
      )
    if (!all.length) throw Error('未找到相近的梦象。换成一个汉字试一试，例如“雨”。')
    return {
      id,
      title: '梦里的「' + q + '」',
      tags: [all.length + ' 条相关摘句', fuzzy ? '按单字匹配' : '词语匹配'],
      body: '梦里出现这个意象时，你的第一反应是什么？比起对照古人的吉凶判断，更值得记录的是那份感受和最近的经历。',
      extras: all.map(([cat, a, b]) => [String(a) + ' · ' + z.cats[Number(cat) - 1], String(b)]),
      source: '《周公解梦》民俗资料。摘句沿用古代措辞，仅供传统文化查阅。',
    }
  }
  throw Error('该方法无法加载，请刷新页面。')
}
