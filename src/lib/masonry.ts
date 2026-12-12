import { useCallback, useEffect, useRef, useState } from 'react'

/* ---------------------------------------------------------------
   真瀑布流。卡片高度 = 封面按容器宽度的等比高度 + 文字区固定高。
   封面是远端图，加载前不知道比例，所以先用 3:4 估计排一次，
   每张图 onLoad 后把真实比例回填，按帧合并触发重排。

   重排只发生在图片加载或容器尺寸变化时，滚动与静止时零开销。
   --------------------------------------------------------------- */

export const GAP = 12

/** 文字区固定高度：标题 + 剧本家/会社 + 数据条 */
export const META_H = 72

export function colsFor(width: number) {
  if (width >= 1280) return 6
  if (width >= 1080) return 5
  if (width >= 860) return 4
  if (width >= 620) return 3
  return 2
}

/** 截图墙：格子大一些，列数少一些 */
export function shotColsFor(width: number) {
  if (width >= 1100) return 4
  if (width >= 780) return 3
  if (width >= 480) return 2
  return 1
}

export interface Slot {
  col: number
  top: number
}

/** 逐张投放到当前最矮的一列 */
export function layout(heights: number[], cols: number, gap = GAP) {
  const acc = new Array(cols).fill(0)
  const slots: Slot[] = []
  for (const h of heights) {
    let best = 0
    for (let i = 1; i < cols; i++) if (acc[i] < acc[best]) best = i
    slots.push({ col: best, top: acc[best] })
    acc[best] += h + gap
  }
  return { slots, height: Math.round(Math.max(0, ...acc) - gap) }
}

/** 用 ResizeObserver 监听容器宽度，避免空转轮询与无谓回流 */
export function useWidth() {
  const ref = useRef<HTMLDivElement | null>(null)
  const [w, setW] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const update = (next?: number) => {
      const cw = next ?? el.clientWidth
      if (cw > 0) setW((prev) => (Math.abs(prev - cw) > 0.5 ? cw : prev))
    }

    update()

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0]
        update(entry ? entry.contentRect.width : el.clientWidth)
      })
      ro.observe(el)
      return () => ro.disconnect()
    }

    const onResize = () => update()
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  return { ref, width: w }
}

/** 封面宽高比缓存，按 URL 存，切页不重算 */
const RATIOS = new Map<string, number>()

export function useRatios() {
  const [version, bump] = useState(0)
  const rafRef = useRef<number>(0)

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  const ratio = useCallback((url: string | null | undefined) => {
    return url ? RATIOS.get(url) : undefined
  }, [])

  // 同一帧内多张图片加载完成时合并为一次重排
  const learn = useCallback((url: string | null | undefined, w: number, h: number) => {
    if (!url || !w || !h) return
    const r = w / h
    if (RATIOS.get(url) === r) return
    RATIOS.set(url, r)
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0
        bump((t) => t + 1)
      })
    }
  }, [])

  return { ratio, learn, version }
}
