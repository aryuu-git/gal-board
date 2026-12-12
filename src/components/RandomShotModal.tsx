import { useCallback, useEffect, useState } from 'react'
import type { Game } from '../types'

interface Pick {
  game: Game
  file: string
}

const srcOf = (dir: string, file: string) =>
  `/gal/${encodeURIComponent(dir)}/shots/${encodeURI(file.split('/').pop()!)}`

function parseShotMeta(file: string) {
  const [prefix, name] = file.includes('/') ? [file.split('/')[0], file.split('/').slice(1).join('/')] : ['undated', file]
  return {
    date: prefix === 'undated' ? '无日期' : prefix,
    name,
  }
}

function pickRandomShot(games: Game[]): Pick | null {
  const pool = games.filter((g) => g.files.length > 0)
  if (!pool.length) return null
  const game = pool[Math.floor(Math.random() * pool.length)]
  const file = game.files[Math.floor(Math.random() * game.files.length)]
  return { game, file }
}

export default function RandomShotModal({
  games,
  onClose,
  onOpenGame,
}: {
  games: Game[]
  onClose: () => void
  onOpenGame: (g: Game) => void
}) {
  const [pick, setPick] = useState<Pick | null>(() => pickRandomShot(games))
  const [failed, setFailed] = useState(false)

  const next = useCallback(() => {
    setFailed(false)
    setPick(pickRandomShot(games))
  }, [games])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose, next])

  if (!pick) return null

  const { game, file } = pick
  const title = game.bgm?.nameCn || game.title
  const meta = parseShotMeta(file)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="随机剧照回顾"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center p-4 sm:p-8"
      style={{ background: 'rgba(16,16,20,0.9)' }}
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="关闭"
        className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-lg text-white/80 transition-colors hover:bg-white/20 hover:text-white"
      >
        ×
      </button>

      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#1B1B20] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative flex min-h-[260px] flex-1 items-center justify-center bg-black/50 p-2">
          {!failed ? (
            <img
              src={srcOf(game.dir, file)}
              alt={title}
              onError={() => setFailed(true)}
              className="max-h-[68vh] max-w-full rounded object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
              <span className="text-[13px] text-white/75">无法加载本地截图原图</span>
              <span className="max-w-md truncate font-mono text-[11px] text-white/40">{meta.name}</span>
              <span className="text-[11px] text-white/40">请确认已通过本地开发服务挂载截图目录</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-3 text-white">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2.5">
              <span className="truncate font-serif text-[16px] font-semibold text-white">{title}</span>
              <span className="shrink-0 text-[11.5px] tabular-nums text-white/55">{meta.date}</span>
            </div>
            <div className="mt-0.5 truncate text-[12px] text-white/55">
              {game.writer} · {game.studio}
              {game.bgm?.score ? ` · BGM ${game.bgm.score.toFixed(1)}` : ''}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={next}
              className="rounded-md border border-white/15 bg-white/10 px-3 py-1.5 text-[12.5px] text-white transition-colors hover:bg-white/20"
            >
              换一张 (空格)
            </button>
            <button
              type="button"
              onClick={() => {
                onClose()
                onOpenGame(game)
              }}
              className="rounded-md bg-amber px-3 py-1.5 text-[12.5px] font-medium text-white transition-opacity hover:opacity-90"
            >
              进入作品 →
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
