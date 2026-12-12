/* ---------------------------------------------------------------
   截图瀑布流：按「最矮列」投放，格子大一些，图片保持原始比例不裁。
   原图可能几 MB，所以只加载当前视口附近的，超出的先占位。

   全屏看大图是独立覆盖层，左右键翻页。
   --------------------------------------------------------------- */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { GAP, layout, shotColsFor, useWidth } from '../lib/masonry'

const PAGE = 40
/** 缩略图之外的图片按这个比例占位，加载完拿到真实尺寸再重排 */
const GUESS = 16 / 9

/** /gal/<作品目录>/shots/<文件名> */
const srcOf = (dir: string, file: string) =>
  `/gal/${encodeURIComponent(dir)}/shots/${encodeURI(file.split('/').pop()!)}`

const nameOf = (f: string) => f.split('/').pop()!

const RATIOS = new Map<string, number>()

export default function ShotGallery({ dir, files }: { dir: string; files: string[] }) {
  const [shown, setShown] = useState(PAGE)
  const [box, setBox] = useState<number | null>(null)
  const [, bump] = useState(0)

  // 最近的在前
  const ordered = useMemo(() => files.slice().reverse(), [files])
  const visible = ordered.slice(0, shown)

  const { ref, width } = useWidth()
  const cols = shotColsFor(width)
  const colW = width > 0 ? (width - GAP * (cols - 1)) / cols : 0

  const { slots, height } = useMemo(() => {
    if (colW <= 0) return { slots: [], height: 0 }
    const hs = visible.map((f) => Math.round(colW / (RATIOS.get(f) ?? GUESS)))
    return layout(hs, cols, GAP)
  }, [visible, colW, cols])

  // 滚到底自动加载下一批
  const sentinel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = sentinel.current
    if (!el || shown >= ordered.length) return
    const io = new IntersectionObserver((es) => es[0].isIntersecting && setShown((n) => n + PAGE), {
      rootMargin: '800px 0px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [shown, ordered.length])

  if (!ordered.length) return null

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="sticky top-0 z-10 mb-3 flex items-baseline justify-between bg-paper/80 py-2 backdrop-blur-sm">
        <h2 className="text-[12px] text-ink-400">截图 · {files.length.toLocaleString()}</h2>
        <span className="text-[11px] tabular-nums text-ink-400">
          {shown < ordered.length ? `${shown} / ${ordered.length}` : '全部'}
        </span>
      </div>

      <div ref={ref} className="relative" style={{ height: height || undefined }}>
        {colW > 0 &&
          visible.map((f, i) => {
            const s = slots[i]
            if (!s) return null
            return (
              <div
                key={f}
                className="absolute transition-[transform] duration-300"
                style={{
                  width: colW,
                  height: Math.round(colW / (RATIOS.get(f) ?? GUESS)),
                  transform: `translate3d(${s.col * (colW + GAP)}px, ${s.top}px, 0)`,
                }}
              >
                <button
                  onClick={() => setBox(i)}
                  className="group block h-full w-full overflow-hidden rounded-md bg-ink-100"
                  title={nameOf(f)}
                >
                  <img
                    src={srcOf(dir, f)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onLoad={(e) => {
                      const r = e.currentTarget.naturalWidth / e.currentTarget.naturalHeight
                      if (RATIOS.get(f) !== r) {
                        RATIOS.set(f, r)
                        bump((t) => t + 1)
                      }
                    }}
                    className="h-full w-full object-cover transition-transform duration-500 ease-decel group-hover:scale-[1.03]"
                  />
                </button>
              </div>
            )
          })}
      </div>

      <div ref={sentinel} className="h-px" />

      {box !== null && (
        <Lightbox dir={dir} files={ordered} index={box} onClose={() => setBox(null)} onNav={setBox} />
      )}
    </div>
  )
}

function Lightbox({
  dir,
  files,
  index,
  onClose,
  onNav,
}: {
  dir: string
  files: string[]
  index: number
  onClose: () => void
  onNav: (i: number) => void
}) {
  const file = files[index]

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onNav((index - 1 + files.length) % files.length)
      if (e.key === 'ArrowRight') onNav((index + 1) % files.length)
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [index, files.length, onClose, onNav])

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center p-4"
      style={{ background: 'rgba(14,15,22,0.88)', backdropFilter: 'blur(10px)' }}
      onClick={onClose}
    >
      <img
        src={srcOf(dir, file)}
        alt=""
        className="max-h-[85vh] max-w-full rounded object-contain"
        onClick={(e) => e.stopPropagation()}
      />
      <div className="mt-3 flex items-center gap-4 text-[12px] tabular-nums text-white/70" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={() => onNav((index - 1 + files.length) % files.length)}
          className="rounded px-2 py-1 hover:bg-white/10"
        >
          ←
        </button>
        <span>
          {index + 1} / {files.length}
        </span>
        <button
          onClick={() => onNav((index + 1) % files.length)}
          className="rounded px-2 py-1 hover:bg-white/10"
        >
          →
        </button>
        <span className="max-w-[36ch] truncate text-white/35">{nameOf(file)}</span>
      </div>
    </div>
  )
}
