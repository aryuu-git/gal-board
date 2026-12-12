/* ---------------------------------------------------------------
   截图瀑布流：按「最矮列」投放，保持原始比例不裁。
   支持与侧边 ShotTimeline 双向联动（滚动同步高亮 + 点击/拖拽跳转），
   灯箱支持日期解析、前后预加载与 1:1 放大拖拽查看台词细节。
   --------------------------------------------------------------- */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { GAP, layout, shotColsFor, useWidth } from '../lib/masonry'

const PAGE = 40
const GUESS = 16 / 9

const srcOf = (dir: string, file: string) =>
  `/gal/${encodeURIComponent(dir)}/shots/${encodeURI(file.split('/').pop()!)}`

const nameOf = (f: string) => f.split('/').pop()!

const keyOf = (f: string) => {
  const prefix = f.split('/')[0]
  return prefix === 'undated' ? 'undated' : prefix.slice(0, 7)
}

const dateOf = (f: string) => {
  const prefix = f.split('/')[0]
  return prefix === 'undated' ? '无日期' : prefix
}

const RATIOS = new Map<string, number>()

export interface JumpTarget {
  month: string
  seq: number
}

export default function ShotGallery({
  dir,
  files,
  jumpTo,
  onActiveMonth,
}: {
  dir: string
  files: string[]
  jumpTo?: JumpTarget | null
  onActiveMonth?: (key: string) => void
}) {
  const [shown, setShown] = useState(PAGE)
  const [box, setBox] = useState<number | null>(null)
  const [version, bump] = useState(0)
  const [highlight, setHighlight] = useState<string | null>(null)

  const rafRef = useRef(0)
  const itemRefs = useRef(new Map<string, HTMLDivElement>())
  const pendingJumpRef = useRef<string | null>(null)
  const activeMonthRef = useRef<string | null>(null)

  useEffect(() => {
    setShown(PAGE)
    setBox(null)
    setHighlight(null)
    pendingJumpRef.current = null
    activeMonthRef.current = null
  }, [dir])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const learnRatio = useCallback((f: string, nw: number, nh: number) => {
    if (!nw || !nh) return
    const r = nw / nh
    if (RATIOS.get(f) === r) return
    RATIOS.set(f, r)
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0
        bump((t) => t + 1)
      })
    }
  }, [])

  const ordered = useMemo(() => files.slice().reverse(), [files])
  const visible = useMemo(() => ordered.slice(0, shown), [ordered, shown])

  const { ref, width } = useWidth()
  const cols = shotColsFor(width)
  const colW = width > 0 ? (width - GAP * (cols - 1)) / cols : 0

  const { slots, height } = useMemo(() => {
    if (colW <= 0) return { slots: [], height: 0 }
    const hs = visible.map((f) => Math.round(colW / (RATIOS.get(f) ?? GUESS)))
    return layout(hs, cols, GAP)
  }, [visible, colW, cols, version])

  // 滚动同步当前可视区域的月份到侧边时间线
  useEffect(() => {
    if (!onActiveMonth || !slots.length) return
    let raf = 0
    const sync = () => {
      raf = 0
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const viewY = 120 - rect.top
      let bestIdx = 0
      let bestDist = Infinity
      for (let i = 0; i < slots.length; i++) {
        const d = Math.abs(slots[i].top - viewY)
        if (d < bestDist) {
          bestDist = d
          bestIdx = i
        }
        if (slots[i].top > viewY + 400) break
      }
      const nextKey = keyOf(visible[bestIdx])
      if (nextKey !== activeMonthRef.current) {
        activeMonthRef.current = nextKey
        onActiveMonth(nextKey)
      }
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(sync)
    }
    sync()
    window.addEventListener('scroll', schedule, { passive: true })
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
    }
  }, [slots, visible, onActiveMonth, ref])

  // 响应时间线跳转
  useEffect(() => {
    if (!jumpTo) return
    const idx = ordered.findIndex((f) =>
      jumpTo.month === 'undated' ? f.startsWith('undated/') : f.startsWith(`${jumpTo.month}-`) || f.startsWith(`${jumpTo.month}/`)
    )
    if (idx === -1) return
    const targetFile = ordered[idx]
    pendingJumpRef.current = targetFile
    if (idx >= shown) {
      setShown(Math.min(ordered.length, idx + PAGE))
    }
  }, [jumpTo, ordered, shown])

  useEffect(() => {
    const target = pendingJumpRef.current
    if (!target) return
    const el = itemRefs.current.get(target)
    if (!el) return
    pendingJumpRef.current = null
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    setHighlight(target)
    const timer = window.setTimeout(() => setHighlight((cur) => (cur === target ? null : cur)), 1500)
    return () => window.clearTimeout(timer)
  }, [visible, slots, jumpTo])

  const sentinel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = sentinel.current
    if (!el || shown >= ordered.length) return
    const io = new IntersectionObserver(
      (es) => es[0].isIntersecting && setShown((n) => Math.min(ordered.length, n + PAGE)),
      { rootMargin: '800px 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [shown, ordered.length])

  if (!ordered.length) return null

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="sticky top-14 z-10 mb-3 flex items-baseline justify-between border-b border-ink-900/[0.06] bg-paper/90 py-2 backdrop-blur-sm">
        <h2 className="font-serif text-[15px] font-semibold text-ink-900">截图档案 · {files.length.toLocaleString()}</h2>
        <span className="text-[11.5px] tabular-nums text-ink-400">
          {shown < ordered.length ? `已展开 ${shown} / ${ordered.length}` : '全部'}
        </span>
      </div>

      <div ref={ref} className="relative" style={{ height: height || undefined }}>
        {colW > 0 &&
          visible.map((f, i) => {
            const s = slots[i]
            if (!s) return null
            const isHighlighted = highlight === f
            return (
              <div
                key={f}
                ref={(node) => {
                  if (node) itemRefs.current.set(f, node)
                  else itemRefs.current.delete(f)
                }}
                className="absolute transition-[transform] duration-300"
                style={{
                  width: colW,
                  height: Math.round(colW / (RATIOS.get(f) ?? GUESS)),
                  transform: `translate3d(${s.col * (colW + GAP)}px, ${s.top}px, 0)`,
                }}
              >
                <button
                  onClick={() => setBox(i)}
                  className={`group block h-full w-full overflow-hidden rounded-md border border-ink-900/[0.06] bg-ink-100 transition-shadow duration-300 ${
                    isHighlighted ? 'ring-2 ring-amber ring-offset-2 ring-offset-paper' : ''
                  }`}
                  title={`${dateOf(f)} · ${nameOf(f)}`}
                >
                  <img
                    src={srcOf(dir, f)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onLoad={(e) => learnRatio(f, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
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
  const [zoomed, setZoomed] = useState(false)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const dragRef = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null)

  useEffect(() => {
    setZoomed(false)
    setPan({ x: 0, y: 0 })
  }, [index])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        if (zoomed) {
          setZoomed(false)
          setPan({ x: 0, y: 0 })
        } else {
          onClose()
        }
      }
      if (e.key === 'ArrowLeft') onNav((index - 1 + files.length) % files.length)
      if (e.key === 'ArrowRight') onNav((index + 1) % files.length)
      if (e.key.toLowerCase() === 'z') {
        setZoomed((z) => {
          if (z) setPan({ x: 0, y: 0 })
          return !z
        })
      }
    }
    window.addEventListener('keydown', onKey, true)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prev
    }
  }, [index, files.length, zoomed, onClose, onNav])

  useEffect(() => {
    if (files.length <= 1) return
    const prevImg = new Image()
    prevImg.src = srcOf(dir, files[(index - 1 + files.length) % files.length])
    const nextImg = new Image()
    nextImg.src = srcOf(dir, files[(index + 1) % files.length])
  }, [dir, files, index])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="截图预览"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center p-4"
      style={{ background: 'rgba(14,15,20,0.92)' }}
      onClick={onClose}
    >
      <div className="absolute right-4 top-4 z-10 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={() => {
            setZoomed((z) => {
              if (z) setPan({ x: 0, y: 0 })
              return !z
            })
          }}
          className={`rounded-full px-3 py-1.5 text-[12px] transition-colors ${
            zoomed ? 'bg-amber text-white' : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
          }`}
          title="切换放大 (Z)"
        >
          {zoomed ? '还原 (Z)' : '放大细节 (Z)'}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭预览"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-lg text-white/80 transition-colors hover:bg-white/20 hover:text-white"
        >
          ×
        </button>
      </div>

      <div
        className="flex min-h-0 w-full flex-1 items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={srcOf(dir, file)}
          alt={nameOf(file)}
          draggable={false}
          onPointerDown={(e) => {
            if (!zoomed) return
            dragRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (!zoomed || !dragRef.current) return
            const dx = e.clientX - dragRef.current.x
            const dy = e.clientY - dragRef.current.y
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragRef.current.moved = true
            setPan({ x: dragRef.current.px + dx, y: dragRef.current.py + dy })
          }}
          onPointerUp={() => {
            if (!zoomed) {
              setZoomed(true)
            } else if (dragRef.current && !dragRef.current.moved) {
              setZoomed(false)
              setPan({ x: 0, y: 0 })
            }
            dragRef.current = null
          }}
          style={{
            // 原点固定在中心，放大才不会往右下漂
            transformOrigin: 'center center',
            transform: zoomed ? `translate3d(${pan.x}px, ${pan.y}px, 0) scale(2)` : undefined,
            cursor: zoomed ? 'grab' : 'zoom-in',
            // 由容器实际尺寸约束，不写死 vh，避免和底部页码栏抢高度
            maxHeight: '100%',
            maxWidth: '100%',
          }}
          className="block rounded object-contain transition-transform duration-150 ease-out select-none"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-[12px] tabular-nums text-white/75" onClick={(e) => e.stopPropagation()}>
        <button
          onClick={() => onNav((index - 1 + files.length) % files.length)}
          className="rounded px-2 py-1 hover:bg-white/10"
          aria-label="上一张"
        >
          ←
        </button>
        <span>
          {index + 1} / {files.length}
        </span>
        <button
          onClick={() => onNav((index + 1) % files.length)}
          className="rounded px-2 py-1 hover:bg-white/10"
          aria-label="下一张"
        >
          →
        </button>
        <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] text-white/85">{dateOf(file)}</span>
        <span className="max-w-[32ch] truncate font-mono text-[11px] text-white/40">{nameOf(file)}</span>
      </div>
    </div>
  )
}
