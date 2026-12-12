import { memo, useState } from 'react'
import { META_H } from '../lib/masonry'
import type { Game } from '../types'

const FALLBACK_RATIO = 3 / 4

export function cardHeight(cover: string | null, w: number, ratio: number) {
  return Math.round(w / ratio) + META_H
}

export function ratioOf(get: (u: string | null) => number | undefined, cover: string | null) {
  return (cover && get(cover)) || FALLBACK_RATIO
}

function WorkCard({
  g,
  w,
  ratio,
  onOpen,
  onRatio,
}: {
  g: Game
  w: number
  ratio: number
  onOpen: (g: Game) => void
  onRatio?: (url: string, nw: number, nh: number) => void
}) {
  const title = g.bgm?.nameCn || g.title
  const cover = g.bgm?.cover ?? null
  const score = g.bgm?.score ?? null
  const [loaded, setLoaded] = useState(false)

  return (
    <article
      className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-[12px] border border-ink-900/[0.08] bg-white
                 shadow-[0_1px_2px_rgba(24,24,27,0.04),0_6px_16px_-12px_rgba(24,24,27,0.12)]
                 transition-[transform,border-color,box-shadow] duration-200 ease-decel
                 hover:-translate-y-[3px] hover:border-ink-900/[0.16] hover:shadow-[0_14px_28px_-14px_rgba(24,24,27,0.22)]"
      tabIndex={0}
      role="button"
      aria-label={`${title}，${g.writer}，${g.studio}`}
      onClick={() => onOpen(g)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen(g)
        }
      }}
    >
      <div className="relative w-full overflow-hidden bg-ink-100" style={{ aspectRatio: `${w} / ${Math.round(w / ratio)}` }}>
        {cover ? (
          <img
            src={cover}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={(e) => {
              setLoaded(true)
              onRatio?.(cover, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)
            }}
            className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ease-decel group-hover:scale-[1.04] ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[11px] text-ink-400">暂无封面</div>
        )}

        {score !== null && score >= 8 && (
          <span className="pointer-events-none absolute right-2 top-2 rounded-md bg-ink-900/75 px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums text-white backdrop-blur-sm">
            {score.toFixed(1)}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1 px-3 pb-2.5 pt-2">
        <h3 className="truncate text-[12.5px] font-medium leading-snug text-ink-900 transition-colors group-hover:text-amber" title={title}>
          {title}
        </h3>
        <p className="mt-0.5 truncate text-[11px] text-ink-500">
          {g.writer}
          <span className="mx-1 text-ink-300">·</span>
          {g.studio}
        </p>
        <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px] tabular-nums">
          {g.shots > 0 ? (
            <span className="text-ink-500">{g.shots.toLocaleString()} 张</span>
          ) : (
            <span className="text-ink-300">无截图</span>
          )}
          {score !== null && (
            <span
              className="ml-auto font-medium"
              style={{ color: score >= 8 ? '#B8621E' : '#71717A' }}
            >
              {score.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

export default memo(WorkCard)
