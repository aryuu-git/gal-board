export interface Bgm {
  id: number
  name: string
  nameCn: string
  date: string | null
  score: number | null
  rank: number | null
  writer: string
  studio: string
  tags: string[]
  summary: string
  /** 远端封面 URL，运行时由浏览器直接加载，本地不留副本 */
  cover: string | null
  match: string
}

export interface Game {
  dir: string
  writer: string
  studio: string
  title: string
  shots: number
  firstShot: string | null
  lastShot: string | null
  /** 截图文件名（带 YYYY-MM-DD/ 或 undated/ 前缀），已按日期排好序 */
  files: string[]
  /** 逐日截图数，原子事实，不要再拆 */
  dates: Record<string, number>
  bgm: Bgm | null
}

/** 构建产物：只有原子表，没有任何预聚合，也不含本地图片路径 */
export interface Library {
  generatedAt: string
  games: Game[]
}
