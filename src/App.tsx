import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import raw from './data/library.json'
import type { Game, Library } from './types'
import { derive } from './lib/aggregate'
import TopNav from './components/TopNav'
import Works, { type WorksFilter } from './pages/Works'

const Heatmap = lazy(() => import('./pages/Heatmap'))
const Network = lazy(() => import('./pages/Network'))
const WorkPage = lazy(() => import('./pages/WorkPage'))

const library = raw as unknown as Library

type Tab = 'works' | 'time' | 'people'

const NAV: { key: Tab; label: string }[] = [
  { key: 'works', label: '作品墙' },
  { key: 'time', label: '足迹' },
  { key: 'people', label: '偏好' },
]

type Route = { tab: Tab; filter?: WorksFilter } | { work: string }

/** #work/<目录名> 或 #<tab>?...，认不出来就回默认页 */
function parseHash(hash: string): Route {
  const rawHash = hash.replace(/^#\/?/, '')
  const [path, query = ''] = rawHash.split('?')

  if (path.startsWith('work/')) {
    const dir = decodeURIComponent(path.slice(5))
    if (dir) return { work: dir }
  }

  if (path === 'overview') return { tab: 'people' }

  const tab = NAV.find((n) => n.key === path)
  if (tab && tab.key !== 'works') {
    return { tab: tab.key }
  }

  const sp = new URLSearchParams(query)
  const filter: WorksFilter = {
    q: sp.get('q') ?? '',
    tag: sp.get('tag') ?? '',
    year: sp.get('year') ?? '',
  }
  return { tab: 'works', filter }
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const data = useMemo(() => derive(library), [])

  useEffect(() => {
    const onHash = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = useCallback((hash: string) => {
    window.location.hash = hash
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [])

  const openWork = useCallback((dir: string) => go(`work/${encodeURIComponent(dir)}`), [go])
  const openGame = useCallback((g: Game) => openWork(g.dir), [openWork])
  const goWorks = useCallback(() => go('works'), [go])

  const openWorksWith = useCallback(
    (f: Partial<WorksFilter>) => {
      const sp = new URLSearchParams()
      if (f.q) sp.set('q', f.q)
      if (f.tag) sp.set('tag', f.tag)
      if (f.year) sp.set('year', f.year)
      const qs = sp.toString()
      go(qs ? `works?${qs}` : 'works')
    },
    [go]
  )

  const current: Tab = 'tab' in route ? route.tab : 'works'
  const activeGame = 'work' in route ? library.games.find((g) => g.dir === route.work) : undefined
  const navKey = activeGame ? 'works' : current

  const pick = useCallback((k: string) => go(k), [go])

  return (
    <div className="min-h-screen">
      <TopNav items={NAV} current={navKey} totalGames={library.games.length} onPick={pick} />

      <main className="mx-auto max-w-[1560px] px-4 py-5 sm:px-8">
        <Suspense fallback={<div className="py-24 text-center text-[12px] text-ink-400">加载中…</div>}>
          {activeGame ? (
            <WorkPage
              key={activeGame.dir}
              game={activeGame}
              all={library.games}
              onBack={goWorks}
              onGo={openGame}
              onFilter={openWorksWith}
            />
          ) : (
            <div key={current}>
              {current === 'works' && (
                <Works
                  games={library.games}
                  tags={data.tags}
                  routeFilter={'tab' in route ? route.filter : undefined}
                  onOpen={openGame}
                />
              )}
              {current === 'time' && <Heatmap data={data} games={library.games} onOpen={openGame} />}
              {current === 'people' && <Network data={data} games={library.games} onOpen={openGame} onFilter={openWorksWith} />}
            </div>
          )}
        </Suspense>
      </main>
    </div>
  )
}
