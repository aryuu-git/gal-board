import { useEffect, useRef, useState } from 'react'

/* ---------------------------------------------------------------
   靠近呼出式导航。
   默认不可见，鼠标移到屏幕左缘一条窄感应带里才滑出；移开就收回。

   桌面：侧栏从左侧滑出，收起时只留 24px 感应带。
   窄屏：同样的逻辑，但改成顶部滑下，因为手指更容易够到上方。
   --------------------------------------------------------------- */

const EDGE = 24
const HOLD = 450

export default function EdgeNav({
  items,
  current,
  onPick,
  mobile,
}: {
  items: { key: string; label: string }[]
  current: string
  onPick: (key: string) => void
  mobile?: boolean
}) {
  const [shown, setShown] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const timer = useRef<number | undefined>(undefined)

  const open = () => {
    window.clearTimeout(timer.current)
    setShown(true)
  }
  const close = () => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setShown(false), HOLD)
  }

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (mobile) return
      if (e.clientX <= EDGE) open()
      else if (!panel.current?.contains(e.target as Node)) close()
    }
    window.addEventListener('mousemove', onMove, { passive: true })
    return () => window.removeEventListener('mousemove', onMove)
  }, [mobile])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <>
      {/* 感应带：鼠标扫到这里就呼出 */}
      <div
        className={mobile ? 'fixed inset-x-0 top-0 z-40 h-3' : 'fixed inset-y-0 left-0 z-40 hidden w-[24px] lg:block'}
        onMouseEnter={open}
        onTouchStart={open}
      />

      <nav
        ref={panel}
        onMouseEnter={open}
        onMouseLeave={close}
        className={
          mobile
            ? 'glass-thin fixed inset-x-3 top-2 z-50 flex items-center gap-1 overflow-x-auto rounded-full px-1.5 py-1.5 transition-[transform,opacity] duration-300 ease-decel'
            : 'glass fixed left-3 top-1/2 z-50 hidden w-[164px] -translate-y-1/2 flex-col rounded-[18px] p-2 transition-[transform,opacity] duration-300 ease-decel lg:flex'
        }
        style={
          mobile
            ? { transform: shown ? 'translateY(0)' : 'translateY(-140%)', opacity: shown ? 1 : 0 }
            : {
                transform: shown ? 'translateY(-50%) translateX(0)' : 'translateY(-50%) translateX(-125%)',
                opacity: shown ? 1 : 0,
                pointerEvents: shown ? 'auto' : 'none',
              }
        }
      >
        {items.map((i) => (
          <button
            key={i.key}
            onClick={() => {
              onPick(i.key)
              setShown(false)
            }}
            className={
              mobile
                ? `whitespace-nowrap rounded-full px-3 py-1 text-[12.5px] transition-colors ${
                    i.key === current ? 'bg-white text-ink-900' : 'text-ink-500'
                  }`
                : `w-full rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors duration-150 ${
                    i.key === current
                      ? 'bg-ink-900/[0.07] text-ink-900'
                      : 'text-ink-600 hover:bg-ink-900/[0.04] hover:text-ink-900'
                  }`
            }
          >
            {i.label}
          </button>
        ))}
      </nav>
    </>
  )
}
