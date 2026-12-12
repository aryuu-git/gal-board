import { useCallback, useMemo, useRef } from 'react'

export default function ShotTimeline({
  dates,
  undatedCount = 0,
  activeKey,
  onJump,
}: {
  dates: Record<string, number>
  undatedCount?: number
  activeKey?: string | null
  onJump?: (key: string) => void
}) {
  const draggingRef = useRef(false)
  const lastKeyRef = useRef<string | null>(null)

  const { groups, totalDays, peak } = useMemo(() => {
    const entries = Object.entries(dates).sort((a, b) => b[0].localeCompare(a[0]))
    if (!entries.length) return { groups: [], totalDays: 0, peak: 0 }

    const byMonth = new Map<string, { date: string; n: number }[]>()
    let maxN = 0
    for (const [date, n] of entries) {
      if (n > maxN) maxN = n
      const ym = date.slice(0, 7)
      const arr = byMonth.get(ym) ?? []
      arr.push({ date, n })
      byMonth.set(ym, arr)
    }

    const months = [...byMonth.keys()].sort((a, b) => b.localeCompare(a))
    const byYear: { year: string; items: { ym: string; list: { date: string; n: number }[]; total: number }[] }[] = []
    for (const ym of months) {
      const y = ym.slice(0, 4)
      const list = byMonth.get(ym)!.slice().reverse()
      const total = list.reduce((s, x) => s + x.n, 0)
      const last = byYear[byYear.length - 1]
      if (!last || last.year !== y) byYear.push({ year: y, items: [{ ym, list, total }] })
      else last.items.push({ ym, list, total })
    }

    return { groups: byYear, totalDays: entries.length, peak: maxN }
  }, [dates])

  const triggerAt = useCallback(
    (clientX: number, clientY: number) => {
      if (!onJump) return
      const el = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-shot-tl]')
      const key = el?.dataset.shotTl
      if (key && key !== lastKeyRef.current) {
        lastKeyRef.current = key
        onJump(key)
      }
    },
    [onJump]
  )

  if (!groups.length && !undatedCount) return null

  return (
    <div className="flex flex-col select-none">
      <div className="mb-2.5 flex items-baseline justify-between border-b border-ink-900/[0.06] pb-2 text-[11px] tabular-nums text-ink-400">
        <span>{totalDays} 个活跃日</span>
        {peak > 0 && <span>峰值 {peak} 张</span>}
      </div>

      <div
        className="scrollbar-thin flex max-h-[calc(100vh-11.5rem)] flex-col gap-2.5 overflow-y-auto pr-0.5"
        onPointerDown={(e) => {
          draggingRef.current = true
          lastKeyRef.current = null
          e.currentTarget.setPointerCapture(e.pointerId)
          triggerAt(e.clientX, e.clientY)
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return
          triggerAt(e.clientX, e.clientY)
        }}
        onPointerUp={() => {
          draggingRef.current = false
          lastKeyRef.current = null
        }}
        onPointerCancel={() => {
          draggingRef.current = false
          lastKeyRef.current = null
        }}
      >
        {groups.map((g) => (
          <div key={g.year}>
            <div className="mb-1 flex items-center gap-1.5 px-1">
              <span className="font-serif text-[11px] font-semibold tabular-nums text-ink-500">{g.year}</span>
              <span className="h-px flex-1 bg-ink-900/[0.06]" />
            </div>
            <div className="flex flex-col gap-[2px]">
              {g.items.map(({ ym, list, total }) => {
                const active = activeKey === ym
                return (
                  <button
                    key={ym}
                    type="button"
                    data-shot-tl={ym}
                    className={`group flex items-center gap-2 rounded-md border-l-2 px-2 py-1 text-left transition-all ${
                      active
                        ? 'border-amber bg-amber-soft/75 text-ink-900'
                        : 'border-transparent hover:bg-ink-900/[0.04]'
                    }`}
                    title={`${ym}：${total} 张 / ${list.length} 天`}
                  >
                    <span className={`w-[28px] shrink-0 text-[11px] tabular-nums ${active ? 'font-semibold text-ink-900' : 'text-ink-500'}`}>
                      {ym.slice(5)}月
                    </span>
                    <span className="flex h-3 flex-1 items-end gap-[1px]">
                      {list.map((d) => (
                        <span
                          key={d.date}
                          className={`min-w-[2px] flex-1 rounded-[1px] ${
                            active ? 'bg-amber' : 'bg-amber/65 group-hover:bg-amber'
                          }`}
                          style={{ height: `${Math.max(15, (d.n / Math.max(1, peak)) * 100)}%` }}
                        />
                      ))}
                    </span>
                    <span className="w-[30px] shrink-0 text-right text-[10.5px] tabular-nums text-ink-400">
                      {total > 999 ? `${(total / 1000).toFixed(1)}k` : total}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}

        {undatedCount > 0 && (
          <button
            type="button"
            data-shot-tl="undated"
            className={`mt-1 flex items-center justify-between rounded-md border-l-2 px-2 py-1 text-left text-[11px] transition-colors ${
              activeKey === 'undated'
                ? 'border-amber bg-amber-soft/75 font-medium text-ink-900'
                : 'border-transparent text-ink-400 hover:bg-ink-900/[0.04] hover:text-ink-700'
            }`}
          >
            <span>无日期</span>
            <span className="tabular-nums">{undatedCount}</span>
          </button>
        )}
      </div>
    </div>
  )
}
