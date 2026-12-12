import { useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts'
import { barGradient, C, categoryAxis, tooltip, valueAxis } from '../lib/chart'
import type { Derived } from '../lib/aggregate'
import type { Game } from '../types'

export default function Overview({
  data,
  games,
  onOpen,
}: {
  data: Derived
  games: Game[]
  onOpen: (g: Game) => void
}) {
  const s = data.summary

  const byCol = useMemo(
    () => games.filter((g) => g.bgm?.cover).sort((a, b) => b.shots - a.shots).slice(0, 8),
    [games]
  )

  const yearOption: EChartsOption = {
    grid: { left: 4, right: 12, top: 18, bottom: 4, containLabel: true },
    tooltip: { ...tooltip, trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(18,20,34,0.04)' } } },
    xAxis: categoryAxis(data.byYear.map((d) => d.date)),
    yAxis: valueAxis(),
    series: [
      {
        type: 'bar',
        data: data.byYear.map((d) => d.count),
        barWidth: '46%',
        itemStyle: { color: barGradient(C.amber, 'rgba(208,132,48,0.28)'), borderRadius: [5, 5, 0, 0] },
      },
    ],
  }

  const scoreOption: EChartsOption = {
    grid: { left: 4, right: 12, top: 18, bottom: 4, containLabel: true },
    tooltip: { ...tooltip, trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(18,20,34,0.04)' } } },
    xAxis: categoryAxis(data.scoreBuckets.map((d) => d.score), { axisLabel: { color: C.ink400, fontSize: 10.5 } }),
    yAxis: valueAxis(),
    series: [
      {
        type: 'bar',
        data: data.scoreBuckets.map((d) => d.count),
        barWidth: '58%',
        itemStyle: { color: barGradient('rgba(64,64,79,0.72)', 'rgba(64,64,79,0.18)'), borderRadius: [4, 4, 0, 0] },
      },
    ],
  }

  const topW = data.byWriter.slice(0, 6)
  const topS = data.byStudio.slice(0, 6)

  return (
    <div className="anim-in pb-24">
      <section className="panel mt-2 flex flex-wrap items-stretch divide-y divide-white/60 sm:flex-nowrap sm:divide-x sm:divide-y-0">
        <Ledger label="作品" value={s.games} />
        <Ledger label="截图" value={s.totalShots.toLocaleString()} />
        <Ledger label="平均分" value={s.avgScore.toFixed(2)} />
        <Ledger label="剧本家" value={s.writers} />
      </section>

      <section className="mt-10">
        <div className="mb-4 flex items-baseline justify-between">
          <h3 className="text-[15px] font-medium tracking-tight text-ink-900">截图最多</h3>
          <span className="text-[11.5px] text-ink-400">{s.firstShot} — {s.lastShot}</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {byCol.map((g) => (
            <button
              key={g.dir}
              onClick={() => onOpen(g)}
              className="group relative overflow-hidden rounded-[14px] text-left
                         transition-[transform,box-shadow] duration-300 ease-decel hover:-translate-y-[2px]"
              style={{ boxShadow: '0 1px 2px rgba(18,20,34,0.06), 0 14px 30px -18px rgba(18,20,34,0.34)' }}
            >
              <img
                src={g.bgm!.cover!}
                alt=""
                loading="lazy"
                className="block h-auto w-full transition-transform duration-[900ms] ease-decel group-hover:scale-[1.04]"
              />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(16,17,26,0.82)] to-transparent px-2.5 pb-2 pt-8">
                <span className="block truncate text-[12px] font-medium text-white">{g.bgm?.nameCn || g.title}</span>
                <span className="mt-0.5 block truncate text-[10.5px] tabular-nums text-white/55">
                  {g.shots.toLocaleString()}
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="panel p-6">
          <h3 className="mb-3 text-[13px] font-medium text-ink-700">年度</h3>
          <ReactECharts option={yearOption} style={{ height: 170 }} opts={{ renderer: 'svg' }} />
        </div>
        <div className="panel p-6">
          <h3 className="mb-3 text-[13px] font-medium text-ink-700">评分</h3>
          <ReactECharts option={scoreOption} style={{ height: 170 }} opts={{ renderer: 'svg' }} />
        </div>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="panel p-6">
          <h3 className="mb-4 text-[13px] font-medium text-ink-700">剧本家</h3>
          <div className="space-y-2.5">
            {topW.map((w) => (
              <Row key={w.writer} label={w.writer} value={w.games} max={topW[0].games} tail={w.shots.toLocaleString()} />
            ))}
          </div>
        </div>
        <div className="panel p-6">
          <h3 className="mb-4 text-[13px] font-medium text-ink-700">会社</h3>
          <div className="space-y-2.5">
            {topS.map((st) => (
              <Row key={st.studio} label={st.studio} value={st.games} max={topS[0].games} tail={st.shots.toLocaleString()} />
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

function Ledger({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="min-w-0 flex-1 px-5 py-4">
      <div className="text-[11px] text-ink-400">{label}</div>
      <div className="big-num mt-1 text-[26px] leading-none text-ink-900">{value}</div>
    </div>
  )
}

function Row({ label, value, max, tail }: { label: string; value: number; max: number; tail: string }) {
  return (
    <div className="flex items-center gap-3 text-[13px]">
      <span className="w-[104px] shrink-0 truncate text-ink-700" title={label}>
        {label}
      </span>
      <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-ink-900/[0.06]">
        <span
          className="block h-full rounded-full"
          style={{ width: `${(value / max) * 100}%`, background: `linear-gradient(90deg, ${C.amber}, rgba(208,132,48,0.35))` }}
        />
      </span>
      <span className="w-7 shrink-0 text-right text-[12px] tabular-nums text-ink-700">{value}</span>
      <span className="w-[46px] shrink-0 text-right text-[11px] tabular-nums text-ink-400">{tail}</span>
    </div>
  )
}
