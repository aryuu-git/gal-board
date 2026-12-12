/* ---------------------------------------------------------------
   足迹页：日 / 周 / 月 / 年 / 总 五个粒度看同一份数据。
   上半是粒度的格子序列（柱状），点一格下方就换成那一格的明细。
   「总」没有时间轴，直接给全库分布。
   --------------------------------------------------------------- */

import { useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts'
import { C, categoryAxis, tooltip, valueAxis } from '../lib/chart'
import type { Bucket, Derived, Granularity } from '../lib/aggregate'
import { inBucket } from '../lib/aggregate'
import type { Game } from '../types'

const GRAINS: { key: Granularity; label: string }[] = [
  { key: 'day', label: '日' },
  { key: 'week', label: '周' },
  { key: 'month', label: '月' },
  { key: 'year', label: '年' },
  { key: 'total', label: '总' },
]

const WEEKDAYS = '日一二三四五六'
const weekdayOf = (date: string) => `星期${WEEKDAYS[new Date(`${date}T00:00:00`).getDay()]}`

export default function Heatmap({
  data,
  games,
  onOpen,
}: {
  data: Derived
  games: Game[]
  onOpen: (g: Game) => void
}) {
  const [gran, setGran] = useState<Granularity>('month')

  const buckets = data.buckets[gran]

  // 选中项带粒度一起存：切粒度时旧 key 自然对不上，不用额外同步
  const [sel, setSel] = useState<{ gran: Granularity; key: string } | null>(null)
  const pick = sel && sel.gran === gran ? sel.key : null

  const current = useMemo(() => {
    const hit = pick ? buckets.find((b) => b.key === pick) : null
    return hit ?? buckets[buckets.length - 1]
  }, [buckets, pick])

  /** 落在当前格子里的作品，按截图数排 */
  const works = useMemo(() => {
    if (!current) return []
    return games
      .map((g) => ({
        g,
        n:
          gran === 'total'
            ? g.shots
            : Object.entries(g.dates).reduce(
                (acc, [d, n]) => (inBucket(d, gran, current.key) ? acc + n : acc),
                0
              ),
      }))
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n)
  }, [games, gran, current])

  /** 格子里的逐日明细，「总」和「日」不展开 */
  const innerDays = useMemo(() => {
    if (!current || gran === 'day' || gran === 'total') return []
    return [...data.dayIndex]
      .filter(([d]) => inBucket(d, gran, current.key))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
  }, [data.dayIndex, gran, current])

  const maxCount = Math.max(1, ...buckets.map((b) => b.count))

  const barOption: EChartsOption = useMemo(
    () => ({
      grid: { left: 4, right: 12, top: 16, bottom: 4, containLabel: true },
      tooltip: {
        ...tooltip,
        trigger: 'axis',
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(24,24,27,0.03)' } },
        formatter: (p: any) => {
          const b = buckets[p[0].dataIndex]
          if (!b) return ''
          return `${b.label}<br/><b>${b.count.toLocaleString()}</b> 张截图<br/>活跃 ${b.activeDays} 天`
        },
      },
      xAxis: categoryAxis(
        buckets.map((b) => shortLabel(b.key, gran)),
        gran === 'total' ? { show: false } : {}
      ),
      yAxis: valueAxis(),
      series: [
        {
          type: 'bar',
          data: buckets.map((b) => ({
            value: b.count,
            itemStyle: { color: b.key === current?.key ? C.amber : 'rgba(63,63,70,0.32)' },
          })),
          barWidth: gran === 'day' ? '62%' : '48%',
          barMaxWidth: 34,
          itemStyle: { borderRadius: [3, 3, 0, 0] },
          cursor: 'pointer',
        },
      ],
    }),
    [buckets, gran, current]
  )

  const s = data.summary

  return (
    <div className="anim-fade pb-20">
      <section className="panel mb-6 grid grid-cols-2 divide-x divide-y divide-ink-900/[0.06] sm:grid-cols-4 sm:divide-y-0">
        <Ledger label="累计截图" value={s.totalShots.toLocaleString()} sub="全库总计" />
        <Ledger label="活跃天数" value={data.byDay.length} sub={`${data.byMonth.length} 个活跃月`} />
        <Ledger label="单日峰值" value={Math.max(0, ...data.byDay.map((d) => d.count)).toLocaleString()} sub="一张最多的一天" />
        <Ledger
          label="记录跨度"
          value={s.firstShot && s.lastShot ? `${s.firstShot.slice(0, 4)}–${s.lastShot.slice(0, 4)}` : '—'}
          sub={`${s.firstShot ?? '—'} 起`}
        />
      </section>

      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-900/[0.07] pb-4">
        <div className="rail">
          {GRAINS.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => setGran(g.key)}
              aria-pressed={gran === g.key}
              className={`rail-btn ${gran === g.key ? 'rail-btn-on' : ''}`}
            >
              {g.label}
            </button>
          ))}
        </div>
        <div className="flex items-baseline gap-3">
          <h2 className="big-num text-[26px] leading-none text-ink-900">{current?.count.toLocaleString() ?? '—'}</h2>
          <span className="text-[12.5px] text-ink-500">张</span>
          <span className="text-[12px] tabular-nums text-ink-400">{current?.label ?? ''}</span>
        </div>
      </header>

      {gran !== 'total' && (
        <section className="panel mt-6 p-4">
          <ReactECharts
            option={barOption}
            style={{ height: 200 }}
            opts={{ renderer: 'svg' }}
            onEvents={{
              click: (p: any) => {
                const hit = buckets[p.dataIndex]
                if (hit) setSel({ gran, key: hit.key })
              },
            }}
          />
        </section>
      )}

      <section className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="panel p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="font-serif text-[14px] font-semibold text-ink-900">
              {gran === 'total' ? '有记录的作品' : `${current?.label ?? ''} 的作品`}
            </h3>
            <span className="text-[11px] tabular-nums text-ink-400">
              {works.length} 部
              {data.undatedShots > 0 && (
                <span className="ml-2 text-ink-300">
                  {gran === 'total' ? `${data.undatedShots} 张无日期` : `另有 ${data.undatedShots} 张无日期`}
                </span>
              )}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {works.map(({ g, n }) => (
              <button
                key={g.dir}
                onClick={() => onOpen(g)}
                className="flex items-center gap-2 rounded-md p-1.5 text-left transition-colors hover:bg-ink-900/[0.04]"
              >
                <span className="h-12 w-9 shrink-0 overflow-hidden rounded bg-ink-100">
                  {g.bgm?.cover && (
                    <img
                      src={g.bgm.cover}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-medium text-ink-900">
                    {g.bgm?.nameCn || g.title}
                  </span>
                  <span className="block truncate text-[10.5px] tabular-nums text-ink-400">
                    {n.toLocaleString()} 张
                  </span>
                </span>
              </button>
            ))}
            {works.length === 0 && <p className="text-[12px] text-ink-400">这一格没有记录</p>}
          </div>
        </div>

        <div className="panel p-4">
          <h3 className="mb-3 font-serif text-[14px] font-semibold text-ink-900">
            {gran === 'total' ? '历年分布' : gran === 'day' ? '当日构成' : '最忙的几天'}
          </h3>
          <div className="space-y-2">
            {gran === 'total' &&
              data.byYear
                .slice()
                .reverse()
                .map((y) => (
                  <Row key={y.date} label={`${y.date} 年`} value={y.count} max={maxCount} />
                ))}
            {gran === 'day' &&
              works.slice(0, 8).map(({ g, n }) => (
                <Row key={g.dir} label={g.bgm?.nameCn || g.title} value={n} max={works[0]?.n ?? 1} />
              ))}
            {innerDays.map(([d, n]) => (
              <Row key={d} label={`${d.slice(5)} ${weekdayOf(d)}`} value={n} max={innerDays[0]?.[1] ?? 1} />
            ))}
            {gran !== 'total' && gran !== 'day' && innerDays.length === 0 && (
              <p className="text-[12px] text-ink-400">—</p>
            )}
          </div>
        </div>
      </section>

      <section className="mt-10">
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="font-serif text-[17px] font-semibold text-ink-900">长篇驻留</h3>
          <span className="text-[11.5px] text-ink-400">截图数最多的作品</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {games
            .filter((g) => g.bgm?.cover && g.shots > 0)
            .sort((a, b) => b.shots - a.shots)
            .slice(0, 8)
            .map((g) => (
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
                  <span className="block truncate text-[12.5px] font-medium text-white">
                    {g.bgm?.nameCn || g.title}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] tabular-nums text-white/70">
                    {g.shots.toLocaleString()} 张
                  </span>
                </span>
              </button>
            ))}
        </div>
      </section>
    </div>
  )
}

/** 轴上太长的标签会挤成一团，按粒度截断 */
function shortLabel(key: string, gran: Granularity): string {
  switch (gran) {
    case 'day':
      return key.slice(5)
    case 'week':
      return key.slice(5)
    case 'month':
      return `${Number(key.slice(5))}月`
    case 'year':
      return key.slice(2)
    case 'total':
      return ''
  }
}

function Row({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.max(6, Math.round((value / Math.max(1, max)) * 100))
  return (
    <div className="flex items-center gap-2">
      <span className="w-[72px] shrink-0 truncate text-[11px] tabular-nums text-ink-500">{label}</span>
      <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-ink-900/[0.06]">
        <span className="block h-full rounded-full bg-amber/70" style={{ width: `${pct}%` }} />
      </span>
      <span className="w-10 shrink-0 text-right text-[10.5px] tabular-nums text-ink-400">
        {value.toLocaleString()}
      </span>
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
