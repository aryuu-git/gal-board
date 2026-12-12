import { useCallback, useEffect, useState } from 'react'
import raw from './data/library.json'
import type { Library } from './types'
import { derive } from './lib/aggregate'
import EdgeNav from './components/EdgeNav'
import Overview from './pages/Overview'
import Works from './pages/Works'
import Heatmap from './pages/Heatmap'
import Network from './pages/Network'
import WorkPage from './pages/WorkPage'

const library = raw as unknown as Library

type Tab = 'works' | 'overview' | 'time' | 'people'

const NAV: { key: Tab; label: string }[] = [
  { key: 'works', label: '作品墙' },
  { key: 'overview', label: '总览' },
  { key: 'time', label: '时间' },
  { key: 'people', label: '关系' },
]

type Route = { tab: Tab } | { work: string }

/** #work/<目录名> 或 #<tab>，认不出来就回默认页 */
function parseHash(hash: string): Route {
  const h = hash.replace(/^#\/?/, '')
  if (h.startsWith('work/')) {
    const dir = decodeURIComponent(h.slice(5))
    if (dir) return { work: dir }
  }
  const tab = NAV.find((n) => n.key === h)
  return { tab: tab ? tab.key : 'works' }
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const [progress, setProgress] = useState(0)

  const data = derive(library)

  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      setProgress(max > 0 ? h.scrollTop / max : 0)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [route])

  const go = useCallback((hash: string) => {
    window.location.hash = hash
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [])

  const openWork = useCallback((dir: string) => go(`work/${encodeURIComponent(dir)}`), [go])

  const current: Tab = 'tab' in route ? route.tab : 'works'
  const activeGame = 'work' in route ? library.games.find((g) => g.dir === route.work) : undefined
  const navKey = activeGame ? 'work' : current

  const pick = (k: string) => (k === 'work' ? go('works') : go(k))

  return (
    <div className="relative z-10 min-h-screen">
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[2px]">
        <div
          className="h-full origin-left"
          style={{ transform: `scaleX(${progress})`, background: 'linear-gradient(90deg, #D08430, rgba(192,85,95,0.7))' }}
        />
      </div>

      {/* 桌面：左缘呼出 */}
      <div className="hidden lg:block">
        <EdgeNav items={NAV} current={navKey} onPick={pick} />
      </div>

      {/* 窄屏：上缘呼出 */}
      <div className="lg:hidden">
        <EdgeNav items={NAV} current={navKey} onPick={pick} mobile />
      </div>

      <main className="mx-auto max-w-[1560px] px-4 py-4 sm:px-8">
        {activeGame ? (
          <WorkPage game={activeGame} all={library.games} onBack={() => go('works')} onGo={(g) => openWork(g.dir)} />
        ) : (
          <div key={current}>
            {current === 'works' && <Works games={library.games} onOpen={(g) => openWork(g.dir)} />}
            {current === 'overview' && <Overview data={data} games={library.games} onOpen={(g) => openWork(g.dir)} />}
            {current === 'time' && <Heatmap data={data} games={library.games} onOpen={(g) => openWork(g.dir)} />}
            {current === 'people' && <Network data={data} />}
          </div>
        )}
      </main>
    </div>
  )
}
