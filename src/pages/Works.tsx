import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import WorkCard, { cardHeight } from '../components/WorkCard'
import TimelineRail, { type TimelineEntry } from '../components/TimelineRail'
import RandomShotModal from '../components/RandomShotModal'
import { GAP, colsFor, layout, useRatios, useWidth } from '../lib/masonry'
import type { Game } from '../types'

type SortKey = 'played' | 'date' | 'score' | 'shots'
type Dir = 'desc' | 'asc'

export interface WorksFilter {
  q: string
  tag: string
  year: string
}

const SORTS: [SortKey, string][] = [
  ['played', '最近游玩'],
  ['date', '发售日'],
  ['score', '评分'],
  ['shots', '截图数'],
]

const PAGE = 48
const playedAt = (g: Game) => g.lastShot ?? ''
const flip = (d: Dir): Dir => (d === 'desc' ? 'asc' : 'desc')

function timelineKeyOf(g: Game, sortKey: SortKey): string {
  if (sortKey === 'played') return g.lastShot ? g.lastShot.slice(0, 7) : 'undated'
  if (sortKey === 'date') return g.bgm?.date ? g.bgm.date.slice(0, 4) : 'undated'
  return ''
}

export default function Works({
  games,
  tags,
  routeFilter,
  onOpen,
}: {
  games: Game[]
  tags: { tag: string; count: number }[]
  routeFilter?: WorksFilter
  onOpen: (g: Game) => void
}) {
  const [sortKey, setSortKey] = useState<SortKey>('played')
  const [dir, setDir] = useState<Dir>('desc')
  const [q, setQ] = useState(routeFilter?.q ?? '')
  const [tag, setTag] = useState(routeFilter?.tag ?? '')
  const [year, setYear] = useState(routeFilter?.year ?? '')
  const [limit, setLimit] = useState(PAGE)
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const [highlightDir, setHighlightDir] = useState<string | null>(null)
  const [showRandomShot, setShowRandomShot] = useState(false)

  const pendingJumpDirRef = useRef<string | null>(null)
  const deferredQ = useDeferredValue(q)

  useEffect(() => {
    if (!routeFilter) return
    setQ(routeFilter.q)
    setTag(routeFilter.tag)
    setYear(routeFilter.year)
  }, [routeFilter?.q, routeFilter?.tag, routeFilter?.year])

  useEffect(() => {
    const sp = new URLSearchParams()
    if (q) sp.set('q', q)
    if (tag) sp.set('tag', tag)
    if (year) sp.set('year', year)
    const qs = sp.toString()
    const target = qs ? `#works?${qs}` : '#works'
    if (window.location.hash !== target && (window.location.hash === '' || window.location.hash.startsWith('#works'))) {
      window.history.replaceState(null, '', target)
    }
  }, [q, tag, year])

  const { ref, width } = useWidth()
  const { ratio, learn, version } = useRatios()

  const years = useMemo(
    () => [...new Set(games.map((g) => g.bgm?.date?.slice(0, 4)).filter(Boolean) as string[])].sort().reverse(),
    [games]
  )

  const searchIndex = useMemo(
    () =>
      new Map(
        games.map((g) => [
          g.dir,
          `${g.title}\0${g.writer}\0${g.studio}\0${g.bgm?.nameCn || ''}\0${g.bgm?.name || ''}\0${(g.bgm?.tags ?? []).join('\0')}`.toLowerCase(),
        ])
      ),
    [games]
  )

  const list = useMemo(() => {
    let l = games
    const k = deferredQ.trim().toLowerCase()
    if (k) l = l.filter((g) => (searchIndex.get(g.dir) ?? '').includes(k))
    if (tag) l = l.filter((g) => g.bgm?.tags?.includes(tag))
    if (year) l = l.filter((g) => g.bgm?.date?.startsWith(year))

    return l.slice().sort((a, b) => {
      let va: number | string
      let vb: number | string
      switch (sortKey) {
        case 'played':
          va = playedAt(a) || '0000-00-00'
          vb = playedAt(b) || '0000-00-00'
          break
        case 'date':
          va = a.bgm?.date ?? ''
          vb = b.bgm?.date ?? ''
          break
        case 'score':
          va = a.bgm?.score ?? -1
          vb = b.bgm?.score ?? -1
          break
        default:
          va = a.shots
          vb = b.shots
      }
      if (va < vb) return dir === 'asc' ? -1 : 1
      if (va > vb) return dir === 'asc' ? 1 : -1
      return 0
    })
  }, [games, searchIndex, deferredQ, tag, year, sortKey, dir])

  useEffect(() => setLimit(PAGE), [deferredQ, tag, year, sortKey, dir])

  const shown = useMemo(() => list.slice(0, limit), [list, limit])

  const showDateRail = sortKey === 'played' || sortKey === 'date'

  // 按当前排序构建侧边日期标尺条目
  const timelineEntries = useMemo<TimelineEntry[]>(() => {
    if (!showDateRail) return []
    const map = new Map<string, { count: number; shots: number }>()
    for (const g of list) {
      const k = timelineKeyOf(g, sortKey)
      const cur = map.get(k) ?? { count: 0, shots: 0 }
      cur.count += 1
      cur.shots += g.shots
      map.set(k, cur)
    }
    return [...map.entries()].map(([key, v]) => {
      if (key === 'undated') {
        return {
          key,
          label: sortKey === 'played' ? '无截图' : '未知',
          group: '',
          count: v.count,
          subCount: v.shots,
        }
      }
      if (sortKey === 'played') {
        return {
          key,
          label: `${key.slice(5)}月`,
          group: key.slice(0, 4),
          count: v.count,
          subCount: v.shots,
        }
      }
      return {
        key,
        label: key,
        group: '',
        count: v.count,
        subCount: v.shots,
      }
    })
  }, [list, sortKey, showDateRail])

  const cols = colsFor(width)
  const colW = width > 0 ? (width - GAP * (cols - 1)) / cols : 0

  const { slots, height } = useMemo(() => {
    if (colW <= 0) return { slots: [], height: 0 }
    const heights = shown.map((g) => cardHeight(g.bgm?.cover ?? null, colW, ratio(g.bgm?.cover) ?? 3 / 4))
    return layout(heights, cols)
  }, [shown, colW, cols, ratio, version])

  // 滚动同步侧边日期标尺高亮
  useEffect(() => {
    if (!showDateRail || !slots.length) {
      setActiveKey(null)
      return
    }
    let raf = 0
    const sync = () => {
      raf = 0
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const viewY = 120 - rect.top
      let bestIdx = 0
      let bestDist = Infinity
      for (let i = 0; i < slots.length; i++) {
        const d = Math.abs(slots[i].top - viewY)
        if (d < bestDist) {
          bestDist = d
          bestIdx = i
        }
        if (slots[i].top > viewY + 450) break
      }
      const next = timelineKeyOf(shown[bestIdx], sortKey)
      setActiveKey((prev) => (prev === next ? prev : next))
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(sync)
    }
    sync()
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
    }
  }, [showDateRail, slots, shown, sortKey, ref])

  const handleTimelineJump = useCallback(
    (key: string) => {
      const idx = list.findIndex((g) => timelineKeyOf(g, sortKey) === key)
      if (idx === -1) return
      pendingJumpDirRef.current = list[idx].dir
      setActiveKey(key)
      if (idx >= limit) {
        setLimit(Math.min(list.length, idx + PAGE))
      } else {
        // 已渲染时直接触发定位
        const el = ref.current
        const slot = slots[idx]
        if (el && slot) {
          pendingJumpDirRef.current = null
          const top = el.getBoundingClientRect().top + window.scrollY + slot.top - 76
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
          const targetDir = list[idx].dir
          setHighlightDir(targetDir)
          window.setTimeout(() => setHighlightDir((cur) => (cur === targetDir ? null : cur)), 1400)
        }
      }
    },
    [list, sortKey, limit, ref, slots]
  )

  // 当 limit 扩展后执行待跳转的滚动定位
  useEffect(() => {
    const targetDir = pendingJumpDirRef.current
    if (!targetDir) return
    const idx = shown.findIndex((g) => g.dir === targetDir)
    const slot = slots[idx]
    const el = ref.current
    if (idx === -1 || !slot || !el) return
    pendingJumpDirRef.current = null
    const top = el.getBoundingClientRect().top + window.scrollY + slot.top - 76
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    setHighlightDir(targetDir)
    const timer = window.setTimeout(() => setHighlightDir((cur) => (cur === targetDir ? null : cur)), 1400)
    return () => window.clearTimeout(timer)
  }, [shown, slots, ref])

  const sentinel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = sentinel.current
    if (!el || limit >= list.length) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setLimit((l) => Math.min(l + PAGE, list.length))
      },
      { rootMargin: '600px 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [limit, list.length])

  const filtered = Boolean(q || tag || year)

  const pickRandom = () => {
    if (!list.length) return
    const idx = Math.floor(Math.random() * list.length)
    onOpen(list[idx])
  }

  return (
    <div className="pb-20">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-ink-900/[0.07] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="搜片名 / 剧本家 / 会社 / 标签"
            className="field w-[210px]"
            aria-label="搜索作品"
          />
          <select value={year} onChange={(e) => setYear(e.target.value)} className="field" aria-label="按年份筛选">
            <option value="">全部年份</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <select value={tag} onChange={(e) => setTag(e.target.value)} className="field max-w-[148px]" aria-label="按标签筛选">
            <option value="">全部标签</option>
            {tags.map((t) => (
              <option key={t.tag} value={t.tag}>
                {t.tag} ({t.count})
              </option>
            ))}
          </select>
          <div className="rail">
            {SORTS.map(([k, label]) => (
              <button
                key={k}
                className={`rail-btn ${sortKey === k ? 'rail-btn-on' : ''}`}
                onClick={() => {
                  if (k === sortKey) setDir(flip)
                  else {
                    setSortKey(k)
                    setDir('desc')
                  }
                }}
                aria-pressed={sortKey === k}
              >
                {label}
                {sortKey === k && <span className="ml-1 text-[10px] text-ink-400">{dir === 'asc' ? '↑' : '↓'}</span>}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[12px] tabular-nums text-ink-400">
            {filtered ? `${list.length} / ${games.length}` : `${games.length} 部`}
          </span>
          <button
            type="button"
            onClick={() => setShowRandomShot(true)}
            className="chip"
            title="从截图库中随机抽取一张重温"
          >
            随机剧照
          </button>
          {list.length > 1 && (
            <button type="button" onClick={pickRandom} className="chip" title="从当前列表中随机打开一部">
              随机一部
            </button>
          )}
          {filtered && (
            <button
              type="button"
              className="ml-1 text-[12px] text-ink-500 underline decoration-ink-300 underline-offset-2 hover:text-ink-900"
              onClick={() => {
                setQ('')
                setTag('')
                setYear('')
              }}
            >
              重置
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-6">
        <div className="min-w-0 flex-1">
          <div ref={ref} style={{ height: height || undefined, position: 'relative' }}>
            {list.length === 0 ? (
              <p className="py-24 text-center text-[13px] text-ink-400">未找到相关作品</p>
            ) : (
              colW > 0 &&
              shown.map((g, i) => {
                const s = slots[i]
                if (!s) return null
                const cardRatio = ratio(g.bgm?.cover) ?? 3 / 4
                const isHl = highlightDir === g.dir
                return (
                  <div
                    key={g.dir}
                    className={`absolute rounded-[10px] transition-[transform,box-shadow] duration-300 ease-settle ${
                      isHl ? 'ring-2 ring-amber ring-offset-2 ring-offset-paper' : ''
                    }`}
                    style={{
                      width: colW,
                      height: cardHeight(g.bgm?.cover ?? null, colW, cardRatio),
                      transform: `translate3d(${s.col * (colW + GAP)}px, ${s.top}px, 0)`,
                    }}
                  >
                    <WorkCard g={g} w={colW} ratio={cardRatio} onOpen={onOpen} onRatio={learn} />
                  </div>
                )
              })
            )}
          </div>
          <div ref={sentinel} className="h-px" />
        </div>

        {showDateRail && list.length > 0 && (
          <TimelineRail
            title={sortKey === 'played' ? '游玩时间线' : '发售年份'}
            entries={timelineEntries}
            activeKey={activeKey}
            onJump={handleTimelineJump}
          />
        )}
      </div>

      {showRandomShot && (
        <RandomShotModal games={games} onClose={() => setShowRandomShot(false)} onOpenGame={onOpen} />
      )}
    </div>
  )
}
