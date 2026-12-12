import { useEffect, useMemo, useRef, useState } from 'react'
import WorkCard, { cardHeight } from '../components/WorkCard'
import { GAP, colsFor, layout, useRatios, useWidth } from '../lib/masonry'
import type { Game } from '../types'

type SortKey = 'played' | 'date' | 'score' | 'shots'

const SORTS: [SortKey, string][] = [
  ['played', '最近游玩'],
  ['date', '发售日'],
  ['score', '评分'],
  ['shots', '截图'],
]

/** 首屏一批的数量，滚到底自动追加同样多 */
const PAGE = 48

/** 最近游玩：最后一次截图的那天；没有截图的沉到最底 */
const playedAt = (g: Game) => g.lastShot ?? ''

/**
 * 排序方向。语义直接对齐「谁排前面」：
 *   'desc' = 大的、新的在前（默认）
 *   'asc'  = 小的、旧的在前
 * 不直接用 ±1 当方向，那玩意在比较函数里容易把语义搞反。
 */
type Dir = 'desc' | 'asc'

const flip = (d: Dir): Dir => (d === 'desc' ? 'asc' : 'desc')

export default function Works({ games, onOpen }: { games: Game[]; onOpen: (g: Game) => void }) {
  const [sortKey, setSortKey] = useState<SortKey>('played')
  const [dir, setDir] = useState<Dir>('desc')
  const [q, setQ] = useState('')
  const [year, setYear] = useState('')
  const [limit, setLimit] = useState(PAGE)

  const { ref, width } = useWidth()
  const ratios = useRatios()

  const years = useMemo(
    () => [...new Set(games.map((g) => g.bgm?.date?.slice(0, 4)).filter(Boolean) as string[])].sort().reverse(),
    [games]
  )

  const list = useMemo(() => {
    let l = games
    if (q) {
      const k = q.toLowerCase()
      l = l.filter(
        (g) =>
          g.title.toLowerCase().includes(k) ||
          g.writer.toLowerCase().includes(k) ||
          g.studio.toLowerCase().includes(k) ||
          (g.bgm?.nameCn || '').toLowerCase().includes(k) ||
          (g.bgm?.name || '').toLowerCase().includes(k)
      )
    }
    if (year) l = l.filter((g) => g.bgm?.date?.startsWith(year))

    return l.slice().sort((a, b) => {
      let va: number | string
      let vb: number | string
      switch (sortKey) {
        case 'played':
          // 空值统一沉底：有日期的按日期，没日期的排最后，不受升降序翻转影响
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
  }, [games, q, year, sortKey, dir])

  useEffect(() => setLimit(PAGE), [q, year, sortKey, dir])

  const shown = list.slice(0, limit)

  const cols = colsFor(width)
  const colW = width > 0 ? (width - GAP * (cols - 1)) / cols : 0

  // 卡片高度依赖封面比例，比例未知时按 3:4 估，封面加载完会重排
  const { slots, height } = useMemo(() => {
    if (colW <= 0) return { slots: [], height: 0 }
    const heights = shown.map((g) => cardHeight(g.bgm?.cover ?? null, colW, ratios.ratio(g.bgm?.cover) ?? 3 / 4))
    return layout(heights, cols)
  }, [shown, colW, cols, ratios])

  // 滚到底自动追加，不用点按钮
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

  const filtered = Boolean(q || year)

  return (
    <div className="pb-24">
      <header className="sticky top-0 z-20 -mx-4 mb-4 px-4 pb-3 pt-5 sm:-mx-6 sm:px-6">
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              'linear-gradient(to bottom, rgba(244,245,249,0.95) 0%, rgba(244,245,249,0.75) 60%, rgba(244,245,249,0) 100%)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            maskImage: 'linear-gradient(to bottom, #000 60%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, #000 60%, transparent 100%)',
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜作品 / 剧本家 / 会社"
              className="field w-[190px]"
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
                  {sortKey === k && (
                    <span className="ml-1 text-[10px] text-ink-400">{dir === 'asc' ? '↑' : '↓'}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {filtered && (
            <button
              className="text-[12px] text-ink-500 underline decoration-ink-300 underline-offset-2 hover:text-ink-900"
              onClick={() => {
                setQ('')
                setYear('')
              }}
            >
              清空
            </button>
          )}
        </div>
      </header>

      <div ref={ref} style={{ height: height || undefined, position: 'relative' }}>
        {list.length === 0 ? (
          <p className="py-24 text-center text-[13px] text-ink-400">没有匹配的作品</p>
        ) : (
          colW > 0 &&
          shown.map((g, i) => {
            const s = slots[i]
            if (!s) return null
            const ratio = ratios.ratio(g.bgm?.cover) ?? 3 / 4
            return (
              <div
                key={g.dir}
                className="absolute transition-[transform] duration-500 ease-settle"
                style={{
                  width: colW,
                  height: cardHeight(g.bgm?.cover ?? null, colW, ratio),
                  transform: `translate3d(${s.col * (colW + GAP)}px, ${s.top}px, 0)`,
                }}
              >
                <WorkCard g={g} w={colW} ratio={ratio} onOpen={onOpen} />
              </div>
            )
          })
        )}
      </div>

      <div ref={sentinel} className="h-px" />
    </div>
  )
}
