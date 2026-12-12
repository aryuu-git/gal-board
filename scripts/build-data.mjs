// 扫描 D:\aryuu_workspace\gal，输出原子的作品表
// 用法: npm run data
//
// 只做 ETL：磁盘 → 归一化的 GameRecord[]。不产出任何图片文件。
// 卡面用 bgm.json 里的 cover URL，运行时由浏览器直接加载；
// shots/ 只用来数数，不复制、不缩放、不另存。
import fs from 'node:fs'
import path from 'node:path'

const LIB = 'D:\\aryuu_workspace\\gal'
const OUT = path.resolve('src/data/library.json')

/** 只收图片，跳过 ini、txt 之类混进来的东西 */
const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp'])

/** 校验年月日是否合法，返回 YYYY-MM-DD 或 null */
function validDate(y, m, d) {
  const yi = Number(y)
  const mi = Number(m)
  const di = Number(d)
  if (yi < 1990 || yi > 2100) return null
  if (mi < 1 || mi > 12) return null
  if (di < 1 || di > 31) return null
  return `${y}-${m}-${d}`
}

/** 从截图文件名解析日期 YYYY-MM-DD */
function shotDate(name) {
  // Snipaste_2026-03-27_23-20-37.png —— 日期后面是下划线
  let m = name.match(/(\d{4})-(\d{2})-(\d{2})_/)
  if (m) return validDate(m[1], m[2], m[3])
  // Screenshot_2025-10-11-03-33-06-679_com.akira.tyranoemu.jpg
  //   —— 日期后面接着横杠和时间，某些安卓模拟器/录屏工具是这种格式
  m = name.match(/(?:^|[^0-9])(\d{4})-(\d{2})-(\d{2})-\d{2}-\d{2}/)
  if (m) return validDate(m[1], m[2], m[3])
  // 20260411231046_1.jpg（14 位时间戳）
  m = name.match(/(?:^|\D)(\d{4})(\d{2})(\d{2})\d{6}(?:\D|$)/)
  if (m) return validDate(m[1], m[2], m[3])
  // IMG_20250922_234610.png
  m = name.match(/(\d{4})(\d{2})(\d{2})_\d{6}/)
  if (m) return validDate(m[1], m[2], m[3])
  return null
}

/** 目录名拆成 剧本家 / 会社 / 作品名，缺段时补默认值而不是丢数据 */
function parseDir(dir) {
  const parts = dir.split('_')
  return {
    writer: parts[0]?.trim() || '未知剧本家',
    studio: parts[1]?.trim() || '未知会社',
    title: parts.slice(2).join('_').trim() || dir,
  }
}

const games = []

for (const dir of fs.readdirSync(LIB)) {
  const full = path.join(LIB, dir)
  if (!fs.statSync(full).isDirectory()) continue

  const { writer, studio, title } = parseDir(dir)

  // BGM 元数据
  let meta = null
  const metaPath = path.join(full, 'meta', 'bgm.json')
  if (fs.existsSync(metaPath)) {
    try {
      meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'))
    } catch {
      meta = null
    }
  }

  // 截图：数数 + 收集文件清单（文件名本身带日期，前端能直接排时间线）
  const shotsDir = path.join(full, 'shots')
  const files = []
  const dates = {}
  let firstShot = null
  let lastShot = null
  if (fs.existsSync(shotsDir)) {
    for (const f of fs.readdirSync(shotsDir)) {
      if (!fs.statSync(path.join(shotsDir, f)).isFile()) continue
      if (!IMG_EXT.has(path.extname(f).toLowerCase())) continue
      const d = shotDate(f)
      files.push(d ? `${d}/${f}` : `undated/${f}`)
      if (!d) continue
      dates[d] = (dates[d] || 0) + 1
      if (!firstShot || d < firstShot) firstShot = d
      if (!lastShot || d > lastShot) lastShot = d
    }
    files.sort()
  }
  const shots = files.length

  games.push({
    dir,
    writer,
    studio,
    title,
    shots,
    firstShot,
    lastShot,
    files,
    dates,
    bgm: meta
      ? {
          id: meta.bgmId,
          name: meta.name,
          nameCn: meta.nameCn,
          date: meta.date,
          score: meta.score,
          rank: meta.rank,
          writer: meta.writer,
          studio: meta.studio,
          tags: meta.tags,
          summary: meta.summary,
          cover: meta.cover,
          match: meta.match,
        }
      : null,
  })
}

// 只排一次序，前端拿到就是稳定的
games.sort((a, b) => b.shots - a.shots)

const out = { generatedAt: new Date().toISOString(), games }

fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, JSON.stringify(out), 'utf8')

const totalShots = games.reduce((s, g) => s + g.shots, 0)
console.log(`✓ ${games.length} 部作品`)
console.log(`  ${totalShots} 张截图`)
console.log(`  ${new Set(games.map((g) => g.writer)).size} 位剧本家 / ${new Set(games.map((g) => g.studio)).size} 家会社`)
console.log(`  有封面 ${games.filter((g) => g.bgm?.cover).length} 部`)
console.log(`→ ${OUT}  ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`)
