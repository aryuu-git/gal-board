import { useEffect, useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts'
import { C, categoryAxis, tooltip, valueAxis } from '../lib/chart'
import type { Derived } from '../lib/aggregate'
import type { Game } from '../types'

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
  const [month, setMonth] = useState(() => data.byMonth[data.byMonth.length - 1]?.month || '')
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const s = data.summary
  const monthIdx = useMemo(() => data.byMonth.findIndex((m) => m.month === month), [data.byMonth, month])
  const year = month.slice(0, 4)
  const yearMonths = useMemo(() => data.byMonth.filter((m) => m.month.startsWith(year)), [data.byMonth, year])
  const maxMonth = useMemo(() => Math.max(1, ...yearMonths.map((m) => m.count)), [yearMonths])

  const longPlay = useMemo(
    () => games.filter((g) => g.bgm?.cover && g.shots > 0).sort((a, b) => b.shots - a.shots).slice(0, 8),
    [games]
  )

  const cells = useMemo(() => {
    if (!month) return []
    const [y, mo] = month.split('-').map(Number)
    const lead = (new Date(y, mo - 1, 1).getDay() + 6) % 7
    const total = new Date(y, mo, 0).getDate()
    const out: { date: string | null; n: number }[] = []
    for (let i = 0; i < lead; i++) out.push({ date: null, n: 0 })
    for (let d = 1; d <= total; d++) {
      const date = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      out.push({ date, n: data.dayIndex.get(date) ?? 0 })
    }
    return out
  }, [month, data.dayIndex])

  useEffect(() => {
    let bestDate: string | null = null
    let bestCount = 0
    for (const c of cells) {
      if (c.date && c.n > bestCount) {
        bestCount = c.n
        bestDate = c.date
      }
    }
    setSelectedDay(bestDate)
  }, [month, cells])

  const dayWorks = useMemo(() => {
    if (!selectedDay) return []
    return games
      .map((g) => ({ g, n: g.dates[selectedDay] ?? 0 }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n)
  }, [games, selectedDay])

  const monthWorks = useMemo(() => {
    if (!month) return []
    return games
      .map((g) => ({
        g,
        n: Object.entries(g.dates).reduce((acc, [d, n]) => (d.startsWith(month) ? acc + n : acc), 0),
      }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 5)
  }, [games, month])

  const yearStats = useMemo(() => {
    const byYearDays = new Map<string, { days: number; peak: number }>()
    for (const d of data.byDay) {
      const y = d.date.slice(0, 4)
      const cur = byYearDays.get(y) ?? { days: 0, peak: 0 }
      cur.days += 1
      if (d.count > cur.peak) cur.peak = d.count
      byYearDays.set(y, cur)
    }
    return data.byYear
      .slice()
      .reverse()
      .map((y) => {
        const st = byYearDays.get(y.date) ?? { days: 0, peak: 0 }
        return { date: y.date, count: y.count, days: st.days, peak: st.peak }
      })
  }, [data.byYear, data.byDay])

  const reversedMonths = useMemo(() => data.byMonth.slice().reverse(), [data.byMonth])

  const yearBarOption: EChartsOption = useMemo(
    () => ({
      grid: { left: 4, right: 12, top: 16, bottom: 4, containLabel: true },
      tooltip: {
        ...tooltip,
        trigger: 'axis',
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(24,24,27,0.03)' } },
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
              color: m.month === month ? C.amber : 'rgba(63,63,70,0.35)',
            },
          })),
          barWidth: '48%',
          itemStyle: { borderRadius: [3, 3, 0, 0] },
          cursor: 'pointer',
        },
      ],
    }),
    [yearMonths, month]
  )

  return (
    <div className="anim-fade pb-20">
      <section className="panel mb-6 grid grid-cols-2 divide-x divide-y divide-ink-900/[0.06] sm:grid-cols-4 sm:divide-y-0">
        <Ledger label="收录作品" value={s.games} sub={`有截图 ${s.withShots} 部`} />
        <Ledger label="累计截图" value={s.totalShots.toLocaleString()} sub="全库总计" />
        <Ledger label="活跃天数" value={data.byDay.length} sub={`${data.byMonth.length} 个活跃月`} />
        <Ledger label="记录跨度" value={s.firstShot && s.lastShot ? `${s.firstShot.slice(0, 4)}–${s.lastShot.slice(0, 4)}` : '—'} sub={`${s.firstShot ?? '—'} 起`} />
      </section>

      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-900/[0.07] pb-4">
        <div className="flex items-baseline gap-3">
          <h2 className="big-num text-[26px] leading-none text-ink-900">{monthName(month)}</h2>
          <span className="text-[12.5px] tabular-nums text-ink-400">{year}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rail">
            <button
              type="button"
              disabled={monthIdx <= 0}
              onClick={() => monthIdx > 0 && setMonth(data.byMonth[monthIdx - 1].month)}
              className="rail-btn disabled:opacity-35"
              aria-label="上个月"
            >
              ←
            </button>
            <button
              type="button"
              disabled={monthIdx < 0 || monthIdx >= data.byMonth.length - 1}
              onClick={() => monthIdx < data.byMonth.length - 1 && setMonth(data.byMonth[monthIdx + 1].month)}
              className="rail-btn disabled:opacity-35"
              aria-label="下个月"
            >
              →
            </button>
          </div>
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="field" aria-label="选择月份">
            {reversedMonths.map((m) => (
              <option key={m.month} value={m.month}>
                {m.month.slice(0, 4)} 年 {Number(m.month.slice(5))} 月 · {m.count} 张
              </option>
            ))}
          </select>
        </div>
      </header>

      <section className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="panel p-5">
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {['一', '二', '三', '四', '五', '六', '日'].map((d) => (
              <div key={d} className="pb-1 text-[11px] text-ink-400">
                {d}
              </div>
            ))}
            {cells.map((c, i) => {
              const t = c.n / maxMonth
              const isSelected = Boolean(c.date && c.date === selectedDay)
              const active = Boolean(c.date && c.n > 0)
              return (
                <button
                  type="button"
                  key={c.date ?? `pad${i}`}
                  disabled={!active}
                  onClick={() => c.date && c.n > 0 && setSelectedDay(c.date)}
                  title={c.date ? `${c.date} ${weekdayOf(c.date)}：${c.n} 张` : undefined}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-[12px] tabular-nums transition-all duration-150 ${
                    active ? 'cursor-pointer hover:brightness-95' : 'cursor-default'
                  } ${isSelected ? 'ring-2 ring-ink-900 ring-offset-1' : ''}`}
                  style={
                    c.date
                      ? {
                          background:
                            c.n > 0 ? `rgba(184,98,30,${0.12 + Math.max(t, 0.12) * 0.78})` : 'rgba(24,24,27,0.025)',
                          border: '1px solid rgba(24,24,27,0.05)',
                        }
                      : { background: 'transparent' }
                  }
                >
                  {c.date && (
                    <>
                      <span style={{ color: t > 0.5 ? '#fff' : '#52525B' }}>{Number(c.date.slice(8))}</span>
                      {c.n > 0 && (
                        <span
                          className="text-[9.5px] leading-none"
                          style={{ color: t > 0.5 ? 'rgba(255,255,255,0.82)' : '#71717A' }}
                        >
                          {c.n}
                        </span>
                      )}
                    </>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="panel p-4">
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="font-serif text-[14px] font-semibold text-ink-900">当日记录</h3>
              <span className="text-[11px] tabular-nums text-ink-400">
                {selectedDay ? `${selectedDay.slice(5)} ${weekdayOf(selectedDay)}` : '—'}
              </span>
            </div>
            <div className="space-y-2.5">
              {dayWorks.map(({ g, n }) => (
                <button
                  key={g.dir}
                  onClick={() => onOpen(g)}
                  className="flex w-full items-center gap-2.5 rounded-md p-1 text-left transition-colors hover:bg-ink-900/[0.04]"
                >
                  <span className="h-11 w-8 shrink-0 overflow-hidden rounded bg-ink-100">
                    {g.bgm?.cover && (
                      <img src={g.bgm.cover} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-medium text-ink-900">{g.bgm?.nameCn || g.title}</span>
                    <span className="block truncate text-[10.5px] tabular-nums text-ink-400">{n.toLocaleString()} 张</span>
                  </span>
                </button>
              ))}
              {dayWorks.length === 0 && <p className="text-[12px] text-ink-400">本月暂无截图记录</p>}
            </div>
          </div>

          <div className="panel p-4">
            <h3 className="mb-3 font-serif text-[14px] font-semibold text-ink-900">本月常玩</h3>
            <div className="space-y-2">
              {monthWorks.map(({ g, n }) => (
                <button
                  key={g.dir}
                  onClick={() => onOpen(g)}
                  className="flex w-full items-baseline justify-between gap-2 rounded px-1 py-0.5 text-left text-[12px] transition-colors hover:bg-ink-900/[0.04]"
                >
                  <span className="truncate text-ink-700">{g.bgm?.nameCn || g.title}</span>
                  <span className="shrink-0 tabular-nums text-ink-400">{n.toLocaleString()}</span>
                </button>
              ))}
              {monthWorks.length === 0 && <p className="text-[12px] text-ink-400">—</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="panel mt-4 p-4">
        <ReactECharts
          option={yearBarOption}
          style={{ height: 190 }}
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
        {yearStats.map((y) => (
          <div key={y.date} className="panel px-4 py-3">
            <div className="flex items-baseline justify-between">
              <span className="big-num text-[22px] leading-none text-ink-900">{y.count.toLocaleString()}</span>
              <span className="text-[11px] tabular-nums text-ink-400">{y.date}</span>
            </div>
            <div className="mt-1.5 text-[11px] tabular-nums text-ink-400">
              活跃 {y.days} 天 · 单日最高 {y.peak} 张
            </div>
          </div>
        ))}
      </section>

      {longPlay.length > 0 && (
        <section className="mt-10">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="font-serif text-[17px] font-semibold text-ink-900">长篇驻留</h3>
            <span className="text-[11.5px] text-ink-400">截图数最多的作品</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {longPlay.map((g) => (
              <button
                key={g.dir}
                onClick={() => onOpen(g)}
                className="group relative overflow-hidden rounded-[10px] border border-ink-900/[0.08] bg-ink-100 text-left
                           transition-[transform,box-shadow] duration-200 ease-decel hover:-translate-y-[2px] hover:shadow-[0_10px_24px_-12px_rgba(24,24,27,0.22)]"
              >
                <img
                  src={g.bgm!.cover!}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="block aspect-[3/4] h-auto w-full object-cover transition-transform duration-500 ease-decel group-hover:scale-[1.03]"
                />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(18,18,22,0.86)] via-[rgba(18,18,22,0.45)] to-transparent px-3 pb-2.5 pt-10">
                  <span className="block truncate text-[12.5px] font-medium text-white">{g.bgm?.nameCn || g.title}</span>
                  <span className="mt-0.5 block truncate text-[11px] tabular-nums text-white/70">
                    {g.shots.toLocaleString()} 张
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function Ledger({ label, value, sub }: { label: string; value: number | string; sub: string }) {
  return (
    <div className="min-w-0 flex-1 px-5 py-4">
      <div className="text-[11.5px] text-ink-500">{label}</div>
      <div className="big-num mt-1 text-[24px] leading-none text-ink-900">{value}</div>
      <div className="mt-1.5 text-[11px] tabular-nums text-ink-400">{sub}</div>
    </div>
  )
}
