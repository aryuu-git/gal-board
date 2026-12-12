import { useEffect } from 'react'
import ShotTimeline from '../components/ShotTimeline'
import ShotGallery from '../components/ShotGallery'
import type { Game } from '../types'

/** 作品详情页：#work/<目录名> */
export default function WorkPage({
  game,
  all,
  onBack,
  onGo,
}: {
  game: Game
  all: Game[]
  onBack: () => void
  onGo: (g: Game) => void
}) {
  const b = game.bgm
  const title = b?.nameCn || game.title

  useEffect(() => {
    window.scrollTo({ top: 0 })
    document.title = `${title} · Works`
    return () => {
      document.title = 'Works · Gal 库看板'
    }
  }, [title])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onBack()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onBack])

  const sameStudio = all
    .filter((g) => g.dir !== game.dir && g.studio === game.studio)
    .sort((a, b) => b.shots - a.shots)
    .slice(0, 8)
  const sameWriter = all
    .filter((g) => g.dir !== game.dir && g.writer === game.writer)
    .sort((a, b) => b.shots - a.shots)
    .slice(0, 8)

  return (
    <div className="anim-in pb-24">
      <button onClick={onBack} className="mb-5 flex items-center gap-1.5 text-[12px] text-ink-500 hover:text-ink-900">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
          <path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        作品墙
      </button>

      <div className="flex flex-col gap-8 md:flex-row md:gap-10">
        <div className="w-full shrink-0 md:w-[300px]">
          <div className="overflow-hidden rounded-[16px] bg-ink-100" style={{ boxShadow: '0 10px 40px -20px rgba(18,20,34,0.45)' }}>
            {b?.cover ? (
              <img
                src={b.cover}
                alt={title}
                referrerPolicy="no-referrer"
                className="block h-auto w-full"
              />
            ) : (
              <div className="flex aspect-[3/4] items-center justify-center text-[12px] text-ink-400">无封面</div>
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="text-balance text-[26px] font-semibold leading-tight tracking-tightest text-ink-900">{title}</h1>
          {b?.name && b.name !== title && <p className="mt-1 text-[13px] text-ink-400">{b.name}</p>}

          <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
            <Stat label="截图" value={game.shots.toLocaleString()} />
            <Stat label="BGM" value={b?.score ? b.score.toFixed(1) : '—'} />
            <Field label="剧本家" value={game.writer} />
            <Field label="会社" value={game.studio} />
            <Field label="发售" value={b?.date || '—'} />
            <Field label="首帧" value={game.firstShot || '—'} />
            <Field label="末帧" value={game.lastShot || '—'} />
          </div>

          {b?.tags?.length ? (
            <div className="mt-6 flex flex-wrap gap-1.5">
              {b.tags.slice(0, 16).map((t) => (
                <span key={t} className="rounded-md bg-ink-900/[0.04] px-2 py-0.5 text-[11px] text-ink-500">
                  {t}
                </span>
              ))}
            </div>
          ) : null}

          {b?.summary && (
            <p className="mt-6 max-w-[62ch] text-[13px] leading-[1.8] text-ink-500">{b.summary.trim()}</p>
          )}

          <div className="mt-8 font-mono text-[10px] text-ink-300">{game.dir}</div>
        </div>
      </div>

      {sameStudio.length > 0 && <Rail title={`同会社 · ${game.studio}`} games={sameStudio} onGo={onGo} />}
      {sameWriter.length > 0 && <Rail title={`同剧本家 · ${game.writer}`} games={sameWriter} onGo={onGo} />}

      {/* 截图区：左边是瀑布流主体，右边挂着竖向时间线 */}
      {game.files.length > 0 && (
        <section className="mt-12 flex gap-6">
          <div className="min-w-0 flex-1">
            <ShotGallery dir={game.dir} files={game.files} />
          </div>
          <aside className="hidden w-[188px] shrink-0 xl:block">
            <div className="sticky top-4 rounded-xl bg-white/70 p-3">
              <h2 className="mb-2 text-[11.5px] text-ink-400">时间线</h2>
              <ShotTimeline dates={game.dates} />
            </div>
          </aside>
        </section>
      )}
    </div>
  )
}

function Rail({ title, games, onGo }: { title: string; games: Game[]; onGo: (g: Game) => void }) {
  return (
    <section className="mt-12">
      <h2 className="mb-3 text-[12px] text-ink-400">{title}</h2>
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 108px), 1fr))' }}>
        {games.map((g) => (
          <button key={g.dir} onClick={() => onGo(g)} className="text-left">
            <span className="block overflow-hidden rounded-lg bg-ink-100">
              {g.bgm?.cover ? (
                <img
                  src={g.bgm.cover}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="block h-auto w-full transition-transform duration-500 hover:scale-[1.04]"
                />
              ) : (
                <span className="block aspect-[3/4]" />
              )}
            </span>
            <span className="mt-1.5 block truncate text-[11.5px] text-ink-700">{g.bgm?.nameCn || g.title}</span>
            <span className="block truncate text-[10px] tabular-nums text-ink-400">{g.shots.toLocaleString()}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10.5px] text-ink-400">{label}</div>
      <div className="big-num mt-0.5 text-[20px] leading-none text-ink-900">{value}</div>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[10.5px] text-ink-400">{label}</div>
      <div className="truncate text-[13px] text-ink-700" title={value}>
        {value}
      </div>
    </div>
  )
}
