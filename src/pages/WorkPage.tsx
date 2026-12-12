import { useCallback, useEffect, useMemo, useState } from 'react'
import ShotTimeline from '../components/ShotTimeline'
import ShotGallery, { type JumpTarget } from '../components/ShotGallery'
import type { Game } from '../types'
import type { WorksFilter } from './Works'

const GENERIC_TAGS = new Set([
  'galgame',
  'Galgame',
  'GAL',
  'PC',
  'ADV',
  'AVG',
  'RPG',
  'JRPG',
  'PS4',
  'PS5',
  'PSV',
  'PSP',
  'Switch',
  'NS',
  'Steam',
  '全年龄',
  '汉化',
  '生肉',
  '推土机',
  '视觉小说',
  '恋爱',
])

function isMeaningfulTag(t: string) {
  return !GENERIC_TAGS.has(t) && !/^\d{4}$/.test(t)
}

function dayDiff(a: string, b: string) {
  const ms = new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()
  return Math.max(1, Math.round(ms / 86400000) + 1)
}

export default function WorkPage({
  game,
  all,
  onBack,
  onGo,
  onFilter,
}: {
  game: Game
  all: Game[]
  onBack: () => void
  onGo: (g: Game) => void
  onFilter: (f: Partial<WorksFilter>) => void
}) {
  const b = game.bgm
  const title = b?.nameCn || game.title
  const [jumpTo, setJumpTo] = useState<JumpTarget | null>(null)
  const [activeMonth, setActiveMonth] = useState<string | null>(null)

  useEffect(() => {
    window.scrollTo({ top: 0 })
    document.title = `${title} · 作品志`
    return () => {
      document.title = '作品志 · Gal Archive'
    }
  }, [title])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onBack()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBack])

  const rhythm = useMemo(() => {
    const entries = Object.entries(game.dates)
    if (!entries.length) return null
    let peak = 0
    let peakDate = ''
    for (const [d, n] of entries) {
      if (n > peak) {
        peak = n
        peakDate = d
      }
    }
    const span = game.firstShot && game.lastShot ? dayDiff(game.firstShot, game.lastShot) : entries.length
    return { activeDays: entries.length, span, peak, peakDate }
  }, [game.dates, game.firstShot, game.lastShot])

  const undatedCount = useMemo(
    () => game.files.reduce((s, f) => (f.startsWith('undated/') ? s + 1 : s), 0),
    [game.files]
  )

  const sameStudio = useMemo(
    () => all.filter((g) => g.dir !== game.dir && g.studio === game.studio).sort((a, b) => b.shots - a.shots).slice(0, 8),
    [all, game.dir, game.studio]
  )
  const sameWriter = useMemo(
    () => all.filter((g) => g.dir !== game.dir && g.writer === game.writer).sort((a, b) => b.shots - a.shots).slice(0, 8),
    [all, game.dir, game.writer]
  )

  const similarByTags = useMemo(() => {
    const myTags = new Set((b?.tags ?? []).filter(isMeaningfulTag))
    if (!myTags.size) return []
    const exclude = new Set([game.dir, ...sameStudio.map((g) => g.dir), ...sameWriter.map((g) => g.dir)])
    return all
      .filter((g) => !exclude.has(g.dir) && g.bgm?.tags?.length)
      .map((g) => {
        const other = g.bgm!.tags.filter(isMeaningfulTag)
        let overlap = 0
        for (const t of other) if (myTags.has(t)) overlap++
        return { g, overlap, union: myTags.size + other.length - overlap }
      })
      .filter((x) => x.overlap >= 2)
      .sort((a, b) => b.overlap / Math.max(1, b.union) - a.overlap / Math.max(1, a.union) || b.g.shots - a.g.shots)
      .slice(0, 8)
      .map((x) => x.g)
  }, [all, game.dir, b?.tags, sameStudio, sameWriter])

  const handleJump = useCallback((month: string) => {
    setActiveMonth(month)
    setJumpTo((prev) => ({ month, seq: (prev?.seq ?? 0) + 1 }))
  }, [])

  return (
    <div className="anim-fade pb-20">
      {/* 现代画报式 Hero 区域：以当前作品封面取色作为极淡环境氛围底 */}
      <section className="panel relative overflow-hidden p-5 sm:p-8">
        {b?.cover && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-0 overflow-hidden opacity-[0.14]"
            style={{
              maskImage: 'linear-gradient(135deg, #000 0%, transparent 72%)',
              WebkitMaskImage: 'linear-gradient(135deg, #000 0%, transparent 72%)',
            }}
          >
            <img
              src={b.cover}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full scale-125 object-cover blur-3xl saturate-150"
            />
          </div>
        )}

        <div className="relative z-10">
          <button
            onClick={onBack}
            className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-ink-900/[0.08] bg-white/80 px-3 py-1 text-[12px] text-ink-600 transition-colors hover:bg-white hover:text-ink-900"
          >
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden>
              <path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            返回作品墙
          </button>

          <div className="flex flex-col gap-8 md:flex-row md:gap-10">
            <div className="w-full shrink-0 md:w-[272px]">
              <div className="overflow-hidden rounded-[14px] border border-ink-900/[0.1] bg-ink-100 shadow-[0_18px_40px_-18px_rgba(24,24,27,0.38)]">
                {b?.cover ? (
                  <img src={b.cover} alt={title} referrerPolicy="no-referrer" className="block h-auto w-full" />
                ) : (
                  <div className="flex aspect-[3/4] items-center justify-center text-[12px] text-ink-400">暂无封面</div>
                )}
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                {b?.score !== null && b?.score !== undefined && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-2.5 py-0.5 text-[11.5px] font-medium tabular-nums text-white">
                    <span>BGM {b.score.toFixed(1)}</span>
                    {b.rank && <span className="text-white/60">#{b.rank}</span>}
                  </span>
                )}
                {b?.date && (
                  <span className="rounded-full border border-ink-900/[0.08] bg-white/80 px-2.5 py-0.5 text-[11.5px] tabular-nums text-ink-600">
                    {b.date} 发售
                  </span>
                )}
              </div>

              <h1 className="mt-3 font-serif text-balance text-[28px] font-semibold leading-snug tracking-tight text-ink-900 sm:text-[32px]">
                {title}
              </h1>
              {b?.name && b.name !== title && <p className="mt-1 text-[13.5px] text-ink-500">{b.name}</p>}

              <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-ink-900/[0.08] py-4 sm:grid-cols-4">
                <LinkField label="剧本家" value={game.writer} onClick={() => onFilter({ q: game.writer })} />
                <LinkField label="会社" value={game.studio} onClick={() => onFilter({ q: game.studio })} />
                <Stat label="截图" value={`${game.shots.toLocaleString()} 张`} />
                <Field label="游玩区间" value={game.firstShot && game.lastShot ? `${game.firstShot} → ${game.lastShot}` : '—'} />
              </div>

              {rhythm && (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] tabular-nums text-ink-600">
                  <span className="rounded-lg bg-ink-900/[0.045] px-2.5 py-1">
                    活跃 <strong className="font-semibold text-ink-900">{rhythm.activeDays}</strong> 天
                  </span>
                  <span className="rounded-lg bg-ink-900/[0.045] px-2.5 py-1">
                    跨度 <strong className="font-semibold text-ink-900">{rhythm.span}</strong> 天
                  </span>
                  <span className="rounded-lg bg-amber-soft/75 px-2.5 py-1 text-ink-800">
                    单日峰值 <strong className="font-semibold text-amber">{rhythm.peak}</strong> 张
                    <span className="ml-1.5 text-[11px] text-ink-500">({rhythm.peakDate})</span>
                  </span>
                </div>
              )}

              {b?.tags?.length ? (
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {b.tags.slice(0, 16).map((t) => (
                    <button key={t} type="button" onClick={() => onFilter({ tag: t })} className="chip">
                      {t}
                    </button>
                  ))}
                </div>
              ) : null}

              {b?.summary && (
                <p className="mt-6 max-w-[66ch] text-[13.5px] leading-[1.85] text-ink-700">{b.summary.trim()}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {sameStudio.length > 0 && <Rail title={`同会社 · ${game.studio}`} games={sameStudio} onGo={onGo} />}
      {sameWriter.length > 0 && <Rail title={`同剧本家 · ${game.writer}`} games={sameWriter} onGo={onGo} />}
      {similarByTags.length > 0 && <Rail title="题材相近" games={similarByTags} onGo={onGo} />}

      {game.files.length > 0 && (
        <section className="mt-12 flex gap-6">
          <div className="min-w-0 flex-1">
            <ShotGallery dir={game.dir} files={game.files} jumpTo={jumpTo} onActiveMonth={setActiveMonth} />
          </div>
          <aside className="hidden w-[200px] shrink-0 lg:block">
            <div className="panel sticky top-[72px] p-3.5">
              <h2 className="mb-2 font-serif text-[12.5px] font-semibold text-ink-900">时间线</h2>
              <ShotTimeline
                dates={game.dates}
                undatedCount={undatedCount}
                activeKey={activeMonth}
                onJump={handleJump}
              />
            </div>
          </aside>
        </section>
      )}
    </div>
  )
}

function Rail({ title, games, onGo }: { title: string; games: Game[]; onGo: (g: Game) => void }) {
  return (
    <section className="mt-10">
      <div className="mb-3 flex items-center gap-3">
        <h2 className="font-serif text-[16px] font-semibold text-ink-900">{title}</h2>
        <span className="h-px flex-1 bg-ink-900/[0.06]" />
      </div>
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 118px), 1fr))' }}>
        {games.map((g) => (
          <button key={g.dir} onClick={() => onGo(g)} className="group text-left">
            <span className="block overflow-hidden rounded-[10px] border border-ink-900/[0.08] bg-ink-100 shadow-sm transition-shadow group-hover:shadow-md">
              {g.bgm?.cover ? (
                <img
                  src={g.bgm.cover}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="block aspect-[3/4] h-auto w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
              ) : (
                <span className="block aspect-[3/4]" />
              )}
            </span>
            <span className="mt-1.5 block truncate text-[12px] font-medium text-ink-800 group-hover:text-amber">
              {g.bgm?.nameCn || g.title}
            </span>
            <span className="block truncate text-[10.5px] tabular-nums text-ink-400">
              {g.shots > 0 ? `${g.shots.toLocaleString()} 张` : '无截图'}
              {g.bgm?.score ? ` · ${g.bgm.score.toFixed(1)}` : ''}
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] text-ink-400">{label}</div>
      <div className="mt-0.5 text-[14px] font-semibold tabular-nums text-ink-900">{value}</div>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] text-ink-400">{label}</div>
      <div className="mt-0.5 truncate text-[13px] text-ink-700" title={value}>
        {value}
      </div>
    </div>
  )
}

function LinkField({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] text-ink-400">{label}</div>
      <button
        type="button"
        onClick={onClick}
        className="mt-0.5 block max-w-full truncate text-[13.5px] font-medium text-ink-900 underline decoration-ink-300 underline-offset-2 transition-colors hover:text-amber hover:decoration-amber"
        title={`筛选：${value}`}
      >
        {value}
      </button>
    </div>
  )
}
