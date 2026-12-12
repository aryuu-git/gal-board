import { useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts'
import { barGradient, C, categoryAxis, tooltip, valueAxis } from '../lib/chart'
import type { Derived } from '../lib/aggregate'
import type { Game } from '../types'

type Mode = 'calendar' | 'year' | 'month'

const MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
const monthName = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1]
const weekdayOf = (date: string) => '星期' + '日一二三四五六'[new Date(`${date}T00:00:00`).getDay()]

export default function Heatmap({
  data,
  games,
  onOpen,
}: {
  data: Derived
  games: Game[]
  onOpen: (g: Game) => void
}) {
  const [mode, setMode] = useState<Mode>('calendar')
  const [month, setMonth] = useState(() => data.byMonth[data.byMonth.length - 1]?.month || '')

  const year = month.slice(0, 4)
  const yearMonths = useMemo(() => data.byMonth.filter((m) => m.month.startsWith(year)), [data.byMonth, year])
  const maxMonth = useMemo(() => Math.max(1, ...yearMonths.map((m) => m.count)), [yearMonths])

  // 当月每天：有截图的格子按密度上色，没有的留空
  const cells = useMemo(() => {
    if (!month) return []
    const [y, mo] = month.split('-').map(Number)
    const lead = (new Date(y, mo - 1, 1).getDay() + 6) % 7 // 周一开头
    const total = new Date(y, mo, 0).getDate()
    const out: { date: string | null; n: number }[] = []
    for (let i = 0; i < lead; i++) out.push({ date: null, n: 0 })
    for (let d = 1; d <= total; d++) {
      const date = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      out.push({ date, n: data.dayIndex.get(date) ?? 0 })
    }
    return out
  }, [month, data.dayIndex])

  const busiest = useMemo(() => data.byDay.slice().sort((a, b) => b.count - a.count).slice(0, 5), [data.byDay])

  // 当月里截图最多的作品，给这个月配图
  const monthWorks = useMemo(() => {
    if (!month) return []
    return games
      .map((g) => ({ g, n: Object.entries(g.dates).reduce((s, [d, n]) => (d.startsWith(month) ? s + n : s), 0) }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 4)
      .map((x) => x.g)
  }, [games, month])

  const yearBarOption: EChartsOption = useMemo(
    () => ({
      grid: { left: 4, right: 12, top: 16, bottom: 4, containLabel: true },
      tooltip: {
        ...tooltip,
        trigger: 'axis',
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(18,20,34,0.04)' } },
        formatter: (p: any) => `${p[0].axisValue}<br/><b>${p[0].value.toLocaleString()}</b> 张截图`,
      },
      xAxis: categoryAxis(yearMonths.map((m) => monthName(m.month).slice(0, 2))),
      yAxis: valueAxis(),
      series: [
        {
          type: 'bar',
          data: yearMonths.map((m) => ({
            value: m.count,
            itemStyle: {
              color:
                m.month === month
                  ? barGradient(C.amber, 'rgba(208,132,48,0.4)')
                  : barGradient('rgba(64,64,79,0.6)', 'rgba(64,64,79,0.12)'),
            },
          })),
          barWidth: '52%',
          itemStyle: { borderRadius: [5, 5, 0, 0] },
          cursor: 'pointer',
        },
      ],
    }),
    [yearMonths, month]
  )

  return (
    <div className="anim-in pb-24">
      <header className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex items-baseline gap-3">
          <h2 className="big-num text-[26px] leading-none text-ink-900">{monthName(month)}</h2>
          <span className="text-[12px] tabular-nums text-ink-400">{year}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="field" aria-label="选择月份">
            {data.byMonth
              .slice()
              .reverse()
              .map((m) => (
                <option key={m.month} value={m.month}>
                  {m.month.slice(0, 4)} 年 {Number(m.month.slice(5))} 月 · {m.count} 张
                </option>
              ))}
          </select>
        </div>
      </header>

      <section className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="panel p-5">
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {['一', '二', '三', '四', '五', '六', '日'].map((d) => (
              <div key={d} className="pb-1 text-[11px] text-ink-300">
                {d}
              </div>
            ))}
            {cells.map((c, i) => {
              const t = c.n / maxMonth
              return (
                <div
                  key={c.date ?? `pad${i}`}
                  title={c.date ? `${c.date} ${weekdayOf(c.date)}：${c.n} 张` : ''}
                  className="relative flex aspect-square flex-col items-center justify-center rounded-[9px] text-[12px] tabular-nums transition-colors duration-200"
                  style={
                    c.date
                      ? {
                          background:
                            c.n > 0 ? `rgba(208,132,48,${0.1 + Math.max(t, 0.12) * 0.78})` : 'rgba(255,255,255,0.34)',
                          border: '1px solid rgba(255,255,255,0.55)',
                        }
                      : undefined
                  }
                >
                  {c.date && (
                    <>
                      <span style={{ color: t > 0.5 ? '#fff' : '#71717F' }}>{Number(c.date.slice(8))}</span>
                      {c.n > 0 && (
                        <span
                          className="text-[9.5px] leading-none"
                          style={{ color: t > 0.5 ? 'rgba(255,255,255,0.75)' : '#9399A8' }}
                        >
                          {c.n}
                        </span>
                      )}
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="panel p-4">
            <h3 className="mb-3 text-[12px] text-ink-400">本月截图最多</h3>
            <div className="space-y-2.5">
              {monthWorks.map((g) => (
                <button key={g.dir} onClick={() => onOpen(g)} className="flex w-full items-center gap-2.5 text-left">
                  <span className="h-12 w-9 shrink-0 overflow-hidden rounded bg-ink-100">
                    {g.bgm?.cover && (
                      <img src={g.bgm.cover} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] text-ink-900">{g.bgm?.nameCn || g.title}</span>
                    <span className="block truncate text-[10.5px] tabular-nums text-ink-400">
                      {Object.entries(g.dates)
                        .filter(([d]) => d.startsWith(month))
                        .reduce((s, [, n]) => s + n, 0)
                        .toLocaleString()}
                    </span>
                  </span>
                </button>
              ))}
              {monthWorks.length === 0 && <p className="text-[12px] text-ink-300">—</p>}
            </div>
          </div>

          <div className="panel p-4">
            <h3 className="mb-3 text-[12px] text-ink-400">最密的几天</h3>
            <div className="space-y-1.5">
              {busiest.map((d) => (
                <div key={d.date} className="flex items-baseline justify-between text-[11.5px]">
                  <span className="tabular-nums text-ink-500">{d.date}</span>
                  <span className="tabular-nums text-ink-900">{d.count.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="panel mt-4 p-4">
        <ReactECharts
          option={yearBarOption}
          style={{ height: 200 }}
          opts={{ renderer: 'svg' }}
          onEvents={{
            click: (p: any) => {
              const hit = yearMonths[p.dataIndex]
              if (hit) setMonth(hit.month)
            },
          }}
        />
      </section>

      <section className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {data.byYear
          .slice()
          .reverse()
          .map((y) => {
            const inYear = data.byDay.filter((d) => d.date.startsWith(y.date))
            const top = inYear.slice().sort((a, b) => b.count - a.count)[0]
            return (
              <div key={y.date} className="panel px-4 py-3">
                <div className="flex items-baseline justify-between">
                  <span className="big-num text-[22px] leading-none text-ink-900">{y.count.toLocaleString()}</span>
                  <span className="text-[11px] tabular-nums text-ink-400">{y.date}</span>
                </div>
                <div className="mt-1 text-[10.5px] tabular-nums text-ink-400">
                  {inYear.length} 天 · 峰值 {top?.count ?? 0}
                </div>
              </div>
            )
          })}
      </section>
    </div>
  )
}
