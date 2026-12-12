/* ---------------------------------------------------------------
   截图时间线，竖向：一月一行，左边月份，右边逐日柱。
   放在截图瀑布流侧边，作为导航用 —— 点了跳到那个月。
   --------------------------------------------------------------- */

const MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']

export default function ShotTimeline({
  dates,
  onJump,
}: {
  dates: Record<string, number>
  onJump?: (month: string) => void
}) {
  const entries = Object.entries(dates).sort((a, b) => a[0].localeCompare(b[0]))
  if (!entries.length) return null

  const byMonth = new Map<string, { date: string; n: number }[]>()
  for (const [date, n] of entries) {
    const ym = date.slice(0, 7)
    const arr = byMonth.get(ym) ?? []
    arr.push({ date, n })
    byMonth.set(ym, arr)
  }

  const months = [...byMonth.keys()].sort()
  const peak = Math.max(...entries.map(([, n]) => n))
  const first = entries[0][0]
  const last = entries[entries.length - 1][0]

  return (
    <div className="flex flex-col">
      <div className="mb-3 text-[11.5px] tabular-nums text-ink-400">
        {entries.length} 天 · 峰值 {peak}
      </div>

      <div className="flex flex-col gap-[3px]">
        {months.map((ym) => {
          const list = byMonth.get(ym)!
          const total = list.reduce((s, x) => s + x.n, 0)
          return (
            <button
              key={ym}
              onClick={() => onJump?.(ym)}
              className="group flex items-center gap-2 rounded px-1 py-0.5 text-left transition-colors hover:bg-ink-900/[0.04]"
              title={`${ym}：${total} 张 / ${list.length} 天`}
            >
              <span className="w-[38px] shrink-0 text-[10.5px] tabular-nums text-ink-400">{ym.slice(2)}</span>
              <span className="flex h-3 flex-1 items-end gap-[1px]">
                {list.map((d) => (
                  <span
                    key={d.date}
                    className="min-w-[2px] flex-1 rounded-[1px] bg-amber/80 group-hover:bg-amber"
                    style={{ height: `${Math.max(12, (d.n / peak) * 100)}%` }}
                  />
                ))}
              </span>
              <span className="w-[30px] shrink-0 text-right text-[10px] tabular-nums text-ink-400">
                {total > 999 ? `${(total / 1000).toFixed(1)}k` : total}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-3 text-[10px] tabular-nums text-ink-300">
        {first === last ? first : `${first.slice(2)} → ${last.slice(2)}`}
        <br />
        {MONTHS[Number(last.slice(5, 7)) - 1]}最后
      </div>
    </div>
  )
}
