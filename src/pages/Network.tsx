import { useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts'
import { C, tooltip } from '../lib/chart'
import type { Derived } from '../lib/aggregate'

type Mode = 'sankey' | 'graph'

/** 人名/会社名里混进了占位符和时间戳，画到图上就露馅，这里先挡掉 */
function isNamed(x: string) {
  return x.length > 1 && /^[\u3040-\u30ff\u4e00-\u9fff\u30fc\uff66-\uff9fa-zA-Z]/.test(x) && !/^\d+$/.test(x)
}

export default function Network({ data }: { data: Derived }) {
  const [mode, setMode] = useState<Mode>('sankey')
  const [topW, setTopW] = useState(14)
  const [topS, setTopS] = useState(10)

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
          right: 108,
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
              color: l.count / maxCount > 0.5 ? 'rgba(208,132,48,0.55)' : 'rgba(64,64,79,0.22)',
              opacity: 1,
            },
          })),
          itemStyle: { borderWidth: 0, color: 'rgba(64,64,79,0.55)' },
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
          p.dataType === 'edge' ? `${p.data.source} → ${p.data.target}<br/>共同作品 ${p.data.value} 部` : `${p.name}`,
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
                itemStyle: { color: 'rgba(22,22,31,0.82)' },
              })),
            ...studios
              .filter((s) => usedStudios.has(s.studio))
              .map((s) => ({
                name: s.studio,
                value: s.games,
                symbolSize: 12 + Math.sqrt(s.games) * 4.6,
                itemStyle: { color: 'rgba(208,132,48,0.9)' },
              })),
          ],
          links: links.map((l) => ({ source: l.writer, target: l.studio, value: l.count })),
          force: { repulsion: 300, edgeLength: [70, 160], gravity: 0.06, layoutAnimation: true },
          label: { show: true, position: 'right', color: C.ink500, fontSize: 10.5 },
          lineStyle: { color: 'rgba(64,64,79,0.16)', curveness: 0.12, width: 1 },
          emphasis: { focus: 'adjacency', lineStyle: { color: C.amber, width: 2, opacity: 0.9 } },
          scaleLimit: { min: 0.4, max: 4 },
        },
      ],
    } as EChartsOption
  }, [writers, studios, usedWriters, usedStudios, links])

  const totalLinks = links.length
  const topPair = links.slice().sort((a, b) => b.count - a.count)[0]

  return (
    <div className="anim-in pb-24">
      <header className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div>
          <h2 className="big-num text-[30px] leading-none text-ink-900">谁跟谁做过什么</h2>
          <p className="mt-2 text-[13px] text-ink-500">
            {writers.length} 位剧本家 · {studios.length} 家会社 · 当前 {totalLinks} 条合作线
            {topPair && (
              <>
                ，最粗的一条是 {topPair.writer} / {topPair.studio}（{topPair.count} 部）
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="rail">
            {(
              [
                ['sankey', '流向'],
                ['graph', '网络'],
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
          style={{ height: 620 }}
          opts={{ renderer: 'svg' }}
          notMerge
        />
      </section>



      {/* 单独重复一条「作品数」比在图上再塞一个图表更清楚 */}
      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        <div className="panel p-6">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="text-[15px] font-medium tracking-tight text-ink-900">剧本家产量</h3>
            
          </div>
          <div className="space-y-2.5">
            {writers.slice(0, 10).map((w) => (
              <div key={w.writer} className="flex items-center gap-3 text-[13px]">
                <span className="w-[104px] shrink-0 truncate text-ink-700" title={w.writer}>
                  {w.writer}
                </span>
                <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/60">
                  <span
                    className="block h-full rounded-full bg-ink-900"
                    style={{ width: `${(w.games / writers[0].games) * 100}%` }}
                  />
                </span>
                <span className="w-8 text-right text-[12px] tabular-nums text-ink-700">{w.games}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel p-6">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="text-[15px] font-medium tracking-tight text-ink-900">会社产量</h3>
            
          </div>
          <div className="space-y-2.5">
            {studios.slice(0, 10).map((s) => (
              <div key={s.studio} className="flex items-center gap-3 text-[13px]">
                <span className="w-[104px] shrink-0 truncate text-ink-700" title={s.studio}>
                  {s.studio}
                </span>
                <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/60">
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${(s.games / studios[0].games) * 100}%`, background: C.amber }}
                  />
                </span>
                <span className="w-8 text-right text-[12px] tabular-nums text-ink-700">{s.games}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
