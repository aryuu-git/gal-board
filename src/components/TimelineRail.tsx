import { useCallback, useRef } from 'react'

export interface TimelineEntry {
  key: string
  label: string
  group: string
  count: number
  subCount?: number
}

export default function TimelineRail({
  title,
  entries,
  activeKey,
  onJump,
}: {
  title: string
  entries: TimelineEntry[]
  activeKey: string | null
  onJump: (key: string) => void
}) {
  const draggingRef = useRef(false)
  const lastKeyRef = useRef<string | null>(null)

  const maxCount = Math.max(1, ...entries.map((e) => e.count))

  const triggerAt = useCallback(
    (clientX: number, clientY: number) => {
      const el = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-tl-key]')
      const key = el?.dataset.tlKey
      if (key && key !== lastKeyRef.current) {
        lastKeyRef.current = key
        onJump(key)
      }
    },
    [onJump]
  )

  if (!entries.length) return null

  const groups: { group: string; items: TimelineEntry[] }[] = []
  for (const e of entries) {
    const last = groups[groups.length - 1]
    if (!last || last.group !== e.group) groups.push({ group: e.group, items: [e] })
    else last.items.push(e)
  }

  return (
    <aside className="hidden w-[184px] shrink-0 lg:block">
      <div className="panel scrollbar-thin sticky top-[72px] max-h-[calc(100vh-5.5rem)] overflow-y-auto p-3.5 select-none">
        <div className="mb-3 flex items-baseline justify-between border-b border-ink-900/[0.06] pb-2">
          <span className="font-serif text-[12.5px] font-semibold text-ink-900">{title}</span>
          <span className="text-[10.5px] tabular-nums text-ink-400">{entries.length} 段</span>
        </div>

        <div
          className="flex flex-col gap-2.5"
          onPointerDown={(e) => {
            draggingRef.current = true
            lastKeyRef.current = null
            e.currentTarget.setPointerCapture(e.pointerId)
            triggerAt(e.clientX, e.clientY)
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return
            triggerAt(e.clientX, e.clientY)
          }}
          onPointerUp={() => {
            draggingRef.current = false
            lastKeyRef.current = null
          }}
          onPointerCancel={() => {
            draggingRef.current = false
            lastKeyRef.current = null
          }}
        >
          {groups.map((g) => (
            <div key={g.group}>
              {g.group && (
                <div className="mb-1 flex items-center gap-1.5 px-1">
                  <span className="font-serif text-[11px] font-semibold tabular-nums text-ink-500">{g.group}</span>
                  <span className="h-px flex-1 bg-ink-900/[0.06]" />
                </div>
              )}
              <div className="flex flex-col gap-[2px]">
                {g.items.map((item) => {
                  const active = item.key === activeKey
                  const pct = Math.max(12, Math.round((item.count / maxCount) * 100))
                  return (
                    <button
                      key={item.key}
                      type="button"
                      data-tl-key={item.key}
                      title={
                        item.subCount !== undefined
                          ? `${item.key}：${item.count} 部 · ${item.subCount.toLocaleString()} 张截图`
                          : `${item.key}：${item.count} 部`
                      }
                      className={`group flex items-center gap-2 rounded-md border-l-2 px-2 py-1 text-left transition-all ${
                        active
                          ? 'border-amber bg-amber-soft/70 text-ink-900'
                          : 'border-transparent text-ink-500 hover:bg-ink-900/[0.04] hover:text-ink-900'
                      }`}
                    >
                      <span className={`w-[40px] shrink-0 text-[11px] tabular-nums ${active ? 'font-semibold text-ink-900' : ''}`}>
                        {item.label}
                      </span>
                      <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-ink-900/[0.06]">
                        <span
                          className={`block h-full rounded-full transition-colors ${active ? 'bg-amber' : 'bg-ink-400/50 group-hover:bg-ink-500/70'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="w-5 shrink-0 text-right text-[10.5px] tabular-nums text-ink-400">{item.count}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}
