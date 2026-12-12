/* ---------------------------------------------------------------
   桌面主进程：把 dist/ 装进 app:// 协议，同时把 /gal/ 前缀
   映射到磁盘上的截图库。渲染进程里所有 /gal/... 的请求都由这里接管，
   前端代码不需要知道自己在浏览器里还是在桌面壳里。

   用 .cjs：项目根 package.json 是 "type": "module"，
   Electron 的内置模块在 ESM 下没有具名导出，只能走 CommonJS。
   --------------------------------------------------------------- */

const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { app, BrowserWindow, protocol, net, shell } = require('electron')

const DIST = path.join(__dirname, '..', 'dist')

/** 截图库固定在这个路径，不跟随安装位置 */
const GAL = 'D:\\aryuu_workspace\\gal'
const GAL_ROOT = path.resolve(GAL) + path.sep

const MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

/** 必须在使用 protocol API 之前注册特权，否则拿不到流式响应 */
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true },
  },
])

/** 把 /gal/<作品>/shots/<文件> 解析成磁盘路径；不合法就返回 null */
function resolveShot(urlPath) {
  let rel = ''
  try {
    rel = decodeURIComponent(urlPath.replace(/^\/+/, ''))
  } catch {
    return null
  }
  if (!rel || rel.includes('..')) return null

  const abs = path.resolve(GAL, rel)
  if (!abs.startsWith(GAL_ROOT) || !abs.includes(`${path.sep}shots${path.sep}`)) return null
  if (!MIME[path.extname(abs).toLowerCase()]) return null
  return abs
}

function text(status, body) {
  return new Response(body, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  })
}

function serveShot(urlPath) {
  const abs = resolveShot(urlPath)
  if (!abs) return text(403, 'forbidden')

  let stat
  try {
    stat = fs.statSync(abs)
  } catch {
    return text(404, 'not found')
  }
  if (!stat.isFile()) return text(404, 'not found')

  // net.fetch 走 file:// 时会自己处理 Range 和流式读取，比手写 ReadStream 稳
  return net.fetch(pathToFileURL(abs).toString())
}

function serveApp(urlPath) {
  const rel = decodeURIComponent(urlPath === '/' ? '/index.html' : urlPath)
  const abs = path.join(DIST, rel)

  // 静态资源直出，其余一律回落到 index.html 交给前端 hash 路由
  if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
    return net.fetch(pathToFileURL(abs).toString())
  }
  return net.fetch(pathToFileURL(path.join(DIST, 'index.html')).toString())
}

function registerProtocol() {
  protocol.handle('app', (req) => {
    // 不能用 new URL(req.url).pathname 判断前缀：它会把 .. 提前消解掉，
    // 于是 /gal/../.. 这类请求会绕过截图分支落进 SPA 回退。
    // 这里按原始 URL 判断，越界交给 resolveShot 自己拒绝。
    const raw = req.url
    const start = raw.indexOf('://')
    const afterScheme = raw.slice(start + 3)
    const slash = afterScheme.indexOf('/')
    const rawPath = slash === -1 ? '/' : afterScheme.slice(slash)

    if (rawPath.startsWith('/gal/') || rawPath === '/gal') {
      return serveShot(rawPath.slice('/gal/'.length))
    }
    return serveApp(new URL(raw).pathname)
  })
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1560,
    height: 1000,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#F6F5F1',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      // 渲染进程不需要 Node，也不需要 preload：所有能力都在协议层
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  })

  win.once('ready-to-show', () => win.show())

  // 外部链接交给系统浏览器，不在应用内开新窗口
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) shell.openExternal(url)
    return { action: 'deny' }
  })

  win.loadURL('app://local/index.html')
}

app.whenReady().then(() => {
  registerProtocol()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
