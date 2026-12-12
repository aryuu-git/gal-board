export default function TopNav({
  items,
  current,
  onPick,
}: {
  items: { key: string; label: string }[]
  current: string
  onPick: (key: string) => void
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-ink-900/[0.07] bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1560px] items-center justify-between px-4 sm:px-8">
        <button
          onClick={() => onPick('works')}
          className="group flex items-baseline gap-3 text-left transition-opacity hover:opacity-80"
        >
          <span className="font-serif text-[19px] font-semibold tracking-tight text-ink-900">旮旯轨迹</span>
        </button>

        <nav aria-label="主导航" className="rail">
          {items.map((item) => {
            const active = item.key === current
            return (
              <button
                key={item.key}
                aria-current={active ? 'page' : undefined}
                onClick={() => onPick(item.key)}
                className={`rail-btn ${active ? 'rail-btn-on' : ''}`}
              >
                {item.label}
              </button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
