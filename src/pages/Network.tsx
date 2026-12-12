import { useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts'
import { C, categoryAxis, tooltip, valueAxis } from '../lib/chart'
import type { Derived } from '../lib/aggregate'
import type { Game } from '../types'
import type { WorksFilter } from './Works'

type Mode = 'sankey' | 'graph'

function isNamed(x: string) {
  return x.length > 1 && /^[\u3040-\u30ff\u4e00-\u9fff\u30fc\uff66-\uff9fa-zA-Z]/.test(x) && !/^\d+$/.test(x)
}

export default function Network({
  data,
  games,
  onOpen,
  onFilter,
}: {
  data: Derived
  games: Game[]
  onOpen: (g: Game) => void
  onFilter: (f: Partial<WorksFilter>) => void
}) {
  const [mode, setMode] = useState<Mode>('sankey')
  const [topW, setTopW] = useState(14)
  const [topS, setTopS] = useState(10)
  const [selected, setSelected] = useState<string | null>(null)

  const writers = useMemo(() => data.byWriter.filter((w) => isNamed(w.writer)).slice(0, topW), [data.byWriter, topW])
  const studios = useMemo(() => data.byStudio.filter((s) => isNamed(s.studio)).slice(0, topS), [data.byStudio, topS])

  const links = useMemo(() => {
    const W = new Set(writers.map((w) => w.writer))
    const S = new Set(studios.map((s) => s.studio))
    return data.pairs.filter((p) => W.has(p.writer) && S.has(p.studio))
  }, [data.pairs, writers, studios])

  const usedWriters = useMemo(() => new Set(links.map((l) => l.writer)), [links])
  const usedStudios = useMemo(() => new Set(links.map((l) => l.studio)), [links])

  const sankeyOption: EChartsOption = useMemo(() => {
    const maxCount = Math.max(1, ...links.map((l) => l.count))
    return {
      tooltip: { ...tooltip, trigger: 'item' },
      series: [
        {
          type: 'sankey',
          left: 4,
          right: 112,
          top: 8,
          bottom: 8,
          nodeWidth: 7,
          nodeGap: 9,
          data: [
            ...writers.filter((w) => usedWriters.has(w.writer)).map((w) => ({ name: w.writer, depth: 0 })),
            ...studios.filter((s) => usedStudios.has(s.studio)).map((s) => ({ name: s.studio, depth: 1 })),
          ],
          links: links.map((l) => ({
            source: l.writer,
            target: l.studio,
            value: l.count,
            lineStyle: {
              color: l.count / maxCount > 0.5 ? 'rgba(184,98,30,0.52)' : 'rgba(63,63,70,0.2)',
              opacity: 1,
            },
          })),
          itemStyle: { borderWidth: 0, color: 'rgba(63,63,70,0.62)' },
          lineStyle: { curveness: 0.55, opacity: 1 },
          label: { color: C.ink700, fontSize: 11.5 },
          emphasis: {
            focus: 'adjacency',
            itemStyle: { color: C.amber },
            lineStyle: { color: C.amber, opacity: 1 },
          },
        },
      ],
    } as EChartsOption
  }, [writers, studios, usedWriters, usedStudios, links])

  const graphOption: EChartsOption = useMemo(() => {
    return {
      tooltip: {
        ...tooltip,
        formatter: (p: any) =>
          p.dataType === 'edge' ? `${p.data.source} → ${p.data.target}<br/>合作 ${p.data.value} 部` : `${p.name}`,
      },
      series: [
        {
          type: 'graph',
          layout: 'force',
          roam: true,
          draggable: true,
          top: 8,
          bottom: 8,
          data: [
            ...writers
              .filter((w) => usedWriters.has(w.writer))
              .map((w) => ({
                name: w.writer,
                value: w.games,
                symbolSize: 9 + Math.sqrt(w.games) * 3.4,
                itemStyle: { color: C.ink },
              })),
            ...studios
              .filter((s) => usedStudios.has(s.studio))
              .map((s) => ({
                name: s.studio,
                value: s.games,
                symbolSize: 12 + Math.sqrt(s.games) * 4.6,
                itemStyle: { color: C.amber },
              })),
          ],
          links: links.map((l) => ({ source: l.writer, target: l.studio, value: l.count })),
          force: { repulsion: 300, edgeLength: [70, 160], gravity: 0.06, layoutAnimation: true },
          label: { show: true, position: 'right', color: C.ink500, fontSize: 10.5 },
          lineStyle: { color: 'rgba(63,63,70,0.16)', curveness: 0.12, width: 1 },
          emphasis: { focus: 'adjacency', lineStyle: { color: C.amber, width: 2, opacity: 0.9 } },
          scaleLimit: { min: 0.4, max: 4 },
        },
      ],
    } as EChartsOption
  }, [writers, studios, usedWriters, usedStudios, links])

  const scoreOption: EChartsOption = useMemo(
    () => ({
      grid: { left: 4, right: 12, top: 18, bottom: 4, containLabel: true },
      tooltip: { ...tooltip, trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(24,24,27,0.03)' } } },
      xAxis: categoryAxis(data.scoreBuckets.map((d) => d.score), { axisLabel: { color: C.ink500, fontSize: 10.5 } }),
      yAxis: valueAxis(),
      series: [
        {
          type: 'bar',
          data: data.scoreBuckets.map((d) => d.count),
          barWidth: '52%',
          itemStyle: { color: C.ink700, borderRadius: [3, 3, 0, 0] },
        },
      ],
    }),
    [data.scoreBuckets]
  )

  const totalLinks = links.length
  const topPair = useMemo(
    () => links.reduce<(typeof links)[number] | undefined>((best, cur) => (!best || cur.count > best.count ? cur : best), undefined),
    [links]
  )

  const selectedGames = useMemo(() => {
    if (!selected) return []
    return games
      .filter((g) => g.writer === selected || g.studio === selected)
      .sort((a, b) => b.shots - a.shots)
  }, [games, selected])

  const topTags = data.tags.slice(0, 36)

  return (
    <div className="anim-fade pb-20">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink-900/[0.07] pb-4">
        <div>
          <h2 className="font-serif text-[26px] font-semibold leading-none tracking-tight text-ink-900">审美偏好与制作脉络</h2>
          <p className="mt-2 text-[13px] text-ink-500">
            {writers.length} 位剧本家 · {studios.length} 家会社 · {totalLinks} 条合作关系
            {topPair && ` · 最多合作 ${topPair.writer} × ${topPair.studio}（${topPair.count} 部）`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rail">
            {(
              [
                ['sankey', '合作流向'],
                ['graph', '关系图谱'],
              ] as [Mode, string][]
            ).map(([k, label]) => (
              <button key={k} className={`rail-btn ${mode === k ? 'rail-btn-on' : ''}`} onClick={() => setMode(k)}>
                {label}
              </button>
            ))}
          </div>
          <select value={topW} onChange={(e) => setTopW(Number(e.target.value))} className="field" aria-label="剧本家数量">
            {[8, 14, 20, 30].map((n) => (
              <option key={n} value={n}>
                {n} 位剧本家
              </option>
            ))}
          </select>
          <select value={topS} onChange={(e) => setTopS(Number(e.target.value))} className="field" aria-label="会社数量">
            {[6, 10, 16, 24].map((n) => (
              <option key={n} value={n}>
                {n} 家会社
              </option>
            ))}
          </select>
        </div>
      </header>

      <section className="panel mt-6 p-4">
        <ReactECharts
          option={mode === 'sankey' ? sankeyOption : graphOption}
          style={{ height: 540 }}
          opts={{ renderer: 'svg' }}
          notMerge
          onEvents={{
            click: (p: any) => {
              if (p.dataType === 'node' && p.name) {
                setSelected(p.name)
              }
            },
          }}
        />
      </section>

      {selected && selectedGames.length > 0 ? (
        <section className="panel mt-4 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <h3 className="font-serif text-[16px] font-semibold text-ink-900">{selected}</h3>
              <span className="text-[12px] tabular-nums text-ink-400">共 {selectedGames.length} 部</span>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => onFilter({ q: selected })} className="text-[12px] text-amber hover:underline">
                在作品墙查看 →
              </button>
              <button type="button" onClick={() => setSelected(null)} className="text-[12px] text-ink-400 hover:text-ink-900">
                收起
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {selectedGames.map((g) => (
              <button key={g.dir} onClick={() => onOpen(g)} className="group text-left">
                <span className="block overflow-hidden rounded-lg border border-ink-900/[0.06] bg-ink-100">
                  {g.bgm?.cover ? (
                    <img
                      src={g.bgm.cover}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="block aspect-[3/4] h-auto w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <span className="block aspect-[3/4]" />
                  )}
                </span>
                <span className="mt-1.5 block truncate text-[12px] font-medium text-ink-900">{g.bgm?.nameCn || g.title}</span>
                <span className="block truncate text-[10.5px] tabular-nums text-ink-400">
                  {g.shots > 0 ? `${g.shots.toLocaleString()} 张` : '无截图'}
                  {g.bgm?.score ? ` · ${g.bgm.score.toFixed(1)}` : ''}
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : (
        <p className="mt-3 text-center text-[12px] text-ink-400">点击图中任意剧本家或会社节点，可展开对应作品清单</p>
      )}

      <section className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="panel p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="font-serif text-[15px] font-semibold text-ink-900">评分分布</h3>
            <span className="text-[12px] tabular-nums text-ink-400">
              均分 {data.summary.avgScore.toFixed(2)}（{data.summary.byScore} 部）
            </span>
          </div>
          <ReactECharts option={scoreOption} style={{ height: 210 }} opts={{ renderer: 'svg' }} />
        </div>

        <div className="panel p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <h3 className="font-serif text-[15px] font-semibold text-ink-900">高频标签</h3>
            <span className="text-[11px] text-ink-400">点击标签筛选作品墙</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {topTags.map((t) => (
              <button key={t.tag} onClick={() => onFilter({ tag: t.tag })} className="chip">
                <span>{t.tag}</span>
                <span className="text-[10.5px] tabular-nums text-ink-400">{t.count}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
