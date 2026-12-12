import { META_H, useRatios } from '../lib/masonry'
import type { Game } from '../types'

const FALLBACK_RATIO = 3 / 4

/** 卡片总高：卡片宽度 / 封面比例 + 文字区固定高 */
export function cardHeight(cover: string | null, w: number, ratio: number) {
  return Math.round(w / ratio) + META_H
}

export function ratioOf(get: (u: string | null) => number | undefined, cover: string | null) {
  return (cover && get(cover)) || FALLBACK_RATIO
}

export default function WorkCard({
  g,
  w,
  ratio,
  onOpen,
}: {
  g: Game
  w: number
  ratio: number
  onOpen: (g: Game) => void
}) {
  const title = g.bgm?.nameCn || g.title
  const cover = g.bgm?.cover ?? null
  const score = g.bgm?.score ?? null
  const ratios = useRatios()

  return (
    <article
      className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-[13px]
                 transition-[transform,box-shadow] duration-300 ease-decel hover:-translate-y-[2px]"
      style={{
        background: 'rgba(255,255,255,0.88)',
        border: '1px solid rgba(255,255,255,0.7)',
        boxShadow:
          'inset 0 1px 0 rgba(255,255,255,0.9), 0 1px 2px rgba(18,20,34,0.05), 0 10px 24px -18px rgba(18,20,34,0.3)',
      }}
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
            onLoad={(e) => ratios.learn(cover, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-decel group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[11px] text-ink-400">无封面</div>
        )}
      </div>

      <div className="min-w-0 flex-1 px-2.5 pb-2 pt-2">
        <h3 className="truncate text-[12.5px] font-medium leading-snug text-ink-900" title={title}>
          {title}
        </h3>
        <p className="mt-0.5 truncate text-[10.5px] text-ink-400">
          {g.writer}
          <span className="mx-1 text-ink-300">/</span>
          {g.studio}
        </p>
        <div className="mt-1.5 flex items-center gap-1 text-[10.5px]">
          <span className="tabular-nums text-ink-500">{g.shots.toLocaleString()}</span>
          <span className="text-ink-300">张</span>
          {score !== null && (
            <span className="ml-auto tabular-nums" style={{ color: score >= 8 ? '#B87324' : '#8A8A99' }}>
              {score.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
