import type { Bgm, Game, Library } from '../types'

/* ---------------------------------------------------------------
   全部派生数据在这里算。
   构建脚本只吐原子表（每部作品一行），任何图表要的聚合都从
   games 实时派生，所以改一个图表的统计口径不用重跑磁盘扫描。
   232 部作品的全量 reduce 在两毫秒内，不是性能瓶颈。
   --------------------------------------------------------------- */

export interface Summary {
  games: number
  withShots: number
  withBgm: number
  /** 有 BGM 评分的部数，平均分按这个分母算 */
  byScore: number
  totalShots: number
  writers: number
  studios: number
  firstShot: string | null
  lastShot: string | null
  avgScore: number
}

export interface DayCount {
  date: string
  count: number
}

export interface WriterAgg {
  writer: string
  games: number
  shots: number
  studios: Record<string, number>
}

export interface StudioAgg {
  studio: string
  games: number
  shots: number
  writers: Record<string, number>
}

export interface Pair {
  writer: string
  studio: string
  count: number
}

/** 时间粒度：日 / 周 / 月 / 年 / 总 */
export type Granularity = 'day' | 'week' | 'month' | 'year' | 'total'

/** 每个粒度下的一格：key 用来对齐作品数据，label 是给人看的 */
export interface Bucket {
  key: string
  label: string
  count: number
  /** 这一格里有多少天有记录 */
  activeDays: number
}

export interface Derived {
  summary: Summary
  byYear: DayCount[]
  byMonth: { month: string; count: number }[]
  byDay: DayCount[]
  byWeek: { week: string; count: number }[]
  byWriter: WriterAgg[]
  byStudio: StudioAgg[]
  pairs: Pair[]
  scoreBuckets: { score: string; count: number }[]
  tags: { tag: string; count: number }[]
  /** 每部作品的逐日截图数，合并成一张检索表 */
  dayIndex: Map<string, number>
  /** 能定位到日期的截图数 */
  datedShots: number
  /** 文件名解析不出日期、进不了时间轴的截图数 */
  undatedShots: number
  /** 五个粒度各自的格子序列，按时间正序 */
  buckets: Record<Granularity, Bucket[]>
}

/** 2026-12-12 → 2026-W50（ISO 周，周一为一周之始，跨年按 ISO 规则归属） */
export function weekKey(date: string): string {
  const d = new Date(`${date}T00:00:00`)
  // 挪到本周四：ISO 规定周四所在的年份就是这一周所属的年份
  const thu = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - ((d.getDay() + 6) % 7))
  // 这一年第一个周四
  const jan4 = new Date(thu.getFullYear(), 0, 4)
  const firstThu = new Date(
    jan4.getFullYear(),
    jan4.getMonth(),
    jan4.getDate() + 3 - ((jan4.getDay() + 6) % 7)
  )
  const week = 1 + Math.round((thu.getTime() - firstThu.getTime()) / (7 * 86400000))
  return `${thu.getFullYear()}-W${String(week).padStart(2, '0')}`
}

/** 某天是否落在这一格里。聚合和页面筛选共用这一条规则 */
export function inBucket(date: string, gran: Granularity, key: string): boolean {
  switch (gran) {
    case 'day':
      return date === key
    case 'week':
      return weekKey(date) === key
    case 'month':
      return date.slice(0, 7) === key
    case 'year':
      return date.slice(0, 4) === key
    case 'total':
      return true
  }
}

const labelOf: Record<Granularity, (key: string) => string> = {
  day: (k) => k,
  week: (k) => k.replace('-W', ' 第 ') + ' 周',
  month: (k) => `${k.slice(0, 4)} 年 ${Number(k.slice(5))} 月`,
  year: (k) => `${k} 年`,
  total: () => '全部',
}

/** 把每部作品的 dates 累进日 / 周 / 月 / 年，再汇总成五档格子 */
function deriveTimeline(games: Game[]) {
  const day = new Map<string, number>()
  for (const g of games) {
    for (const [d, n] of Object.entries(g.dates)) {
      day.set(d, (day.get(d) || 0) + n)
    }
  }

  const month = new Map<string, number>()
  const year = new Map<string, number>()
  const week = new Map<string, number>()
  for (const [d, n] of day) {
    const ym = d.slice(0, 7)
    const y = d.slice(0, 4)
    const w = weekKey(d)
    month.set(ym, (month.get(ym) || 0) + n)
    year.set(y, (year.get(y) || 0) + n)
    week.set(w, (week.get(w) || 0) + n)
  }

  const byDay = [...day]
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date))

  const byWeek = [...week]
    .map(([w, count]) => ({ week: w, count }))
    .sort((a, b) => a.week.localeCompare(b.week))

  const sortedDays = [...day.keys()].sort()
  /** 能定位到日期的截图 */
  const datedShots = [...day.values()].reduce((s, n) => s + n, 0)
  /** 全库截图，含文件名解析不出日期的 */
  const allShots = games.reduce((s, g) => s + g.shots, 0)

  /** 从已排好的天表里数出每个格子的活跃天数 */
  const build = (keys: string[], gran: Granularity, counts: Map<string, number>): Bucket[] =>
    keys.map((key) => ({
      key,
      label: labelOf[gran](key),
      count: counts.get(key) ?? 0,
      activeDays: sortedDays.filter((d) => inBucket(d, gran, key)).length,
    }))

  const dayKeys = sortedDays
  const weekKeys = [...week.keys()].sort()
  const monthKeys = [...month.keys()].sort()
  const yearKeys = [...year.keys()].sort()

  return {
    byDay,
    byWeek,
    byMonth: [...month]
      .map(([m, count]) => ({ month: m, count }))
      .sort((a, b) => a.month.localeCompare(b.month)),
    byYear: [...year]
      .map(([y, count]) => ({ date: y, count }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    dayIndex: day,
    datedShots,
    undatedShots: allShots - datedShots,
    buckets: {
      day: build(dayKeys, 'day', day),
      week: build(weekKeys, 'week', week),
      month: build(monthKeys, 'month', month),
      year: build(yearKeys, 'year', year),
      // 「总」是全库口径，包含解析不出日期的截图
      total: [
        {
          key: 'total',
          label: labelOf.total('total'),
          count: allShots,
          activeDays: sortedDays.length,
        },
      ],
    } as Record<Granularity, Bucket[]>,
  }
}

function derivePeople(games: Game[]) {
  const writers = new Map<string, WriterAgg>()
  const studios = new Map<string, StudioAgg>()

  for (const g of games) {
    const w = writers.get(g.writer) ?? { writer: g.writer, games: 0, shots: 0, studios: {} }
    w.games++
    w.shots += g.shots
    w.studios[g.studio] = (w.studios[g.studio] || 0) + 1
    writers.set(g.writer, w)

    const s = studios.get(g.studio) ?? { studio: g.studio, games: 0, shots: 0, writers: {} }
    s.games++
    s.shots += g.shots
    s.writers[g.writer] = (s.writers[g.writer] || 0) + 1
    studios.set(g.studio, s)
  }

  const byWriter = [...writers.values()].sort((a, b) => b.games - a.games)
  const byStudio = [...studios.values()].sort((a, b) => b.games - a.games)

  const pairs: Pair[] = []
  for (const w of byWriter) {
    for (const [studio, count] of Object.entries(w.studios)) pairs.push({ writer: w.writer, studio, count })
  }

  return { byWriter, byStudio, pairs }
}

function deriveSummary(games: Game[], writers: number, studios: number): Summary {
  const scored = games.filter((g) => g.bgm?.score)
  const firsts = games.map((g) => g.firstShot).filter(Boolean) as string[]
  const lasts = games.map((g) => g.lastShot).filter(Boolean) as string[]

  return {
    games: games.length,
    withShots: games.filter((g) => g.shots > 0).length,
    withBgm: games.filter((g) => g.bgm).length,
    byScore: scored.length,
    totalShots: games.reduce((s, g) => s + g.shots, 0),
    writers,
    studios,
    firstShot: firsts.sort()[0] ?? null,
    lastShot: lasts.sort().pop() ?? null,
    avgScore: scored.reduce((s, g) => s + (g.bgm as Bgm).score!, 0) / Math.max(1, scored.length),
  }
}

/** 评分按 0.5 分档 */
function deriveScores(games: Game[]) {
  const buckets = new Map<string, number>()
  for (const g of games) {
    const score = g.bgm?.score
    if (!score) continue
    const key = (Math.floor(score * 2) / 2).toFixed(1)
    buckets.set(key, (buckets.get(key) || 0) + 1)
  }
  return [...buckets]
    .map(([score, count]) => ({ score, count }))
    .sort((a, b) => Number(a.score) - Number(b.score))
}

/** 标签频次，取前 60 */
function deriveTags(games: Game[]) {
  const counts = new Map<string, number>()
  for (const g of games) {
    for (const t of g.bgm?.tags ?? []) counts.set(t, (counts.get(t) || 0) + 1)
  }
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 60)
}

/** 一次性把整库算成视图模型；筛选用的是同一条管道 */
export function derive(library: Library): Derived {
  const games = library.games
  const timeline = deriveTimeline(games)
  const people = derivePeople(games)

  return {
    summary: deriveSummary(games, people.byWriter.length, people.byStudio.length),
    ...timeline,
    ...people,
    scoreBuckets: deriveScores(games),
    tags: deriveTags(games),
  }
}
