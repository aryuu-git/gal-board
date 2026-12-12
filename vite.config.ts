import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** 截图库在项目外面，浏览器访问不到，这里挂一个只读的静态前缀 */
const GAL = 'D:\\aryuu_workspace\\gal'
const GAL_ROOT = path.resolve(GAL) + path.sep
const PREFIX = '/gal/'

const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
}

/** 把 /gal/<作品目录>/shots/<文件名> 映射到磁盘，只允许读 shots 下的图片 */
function galStatic(): Plugin {
  return {
    name: 'gal-static',
    configureServer(server) {
      server.middlewares.use(PREFIX, (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          return next()
        }

        let rel = ''
        try {
          rel = decodeURIComponent((req.url ?? '').split('?')[0].replace(/^\/+/, ''))
        } catch {
          res.statusCode = 400
          return res.end('bad request')
        }

        // 空路径和带 .. 的路径直接拒绝，不要落进 SPA 回退
        if (!rel || rel.includes('..')) {
          res.statusCode = 404
          return res.end('not found')
        }

        const abs = path.resolve(GAL, rel)
        // 防目录穿越：解析后必须还在库内，且落在某个 shots 目录里
        if (!abs.startsWith(GAL_ROOT) || !abs.includes(`${path.sep}shots${path.sep}`)) {
          res.statusCode = 403
          return res.end('forbidden')
        }
        const ext = path.extname(abs).toLowerCase()
        if (!MIME[ext]) {
          res.statusCode = 415
          return res.end('unsupported')
        }
        fs.stat(abs, (err, st) => {
          if (err || !st.isFile()) {
            res.statusCode = 404
            return res.end('not found')
          }
          res.setHeader('Content-Type', MIME[ext])
          res.setHeader('Content-Length', st.size)
          res.setHeader('Cache-Control', 'public, max-age=86400')
          if (req.method === 'HEAD') return res.end()
          const stream = fs.createReadStream(abs)
          stream.on('error', () => {
            if (!res.headersSent) res.statusCode = 500
            res.end()
          })
          stream.pipe(res)
        })
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), galStatic()],
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          echarts: ['echarts', 'echarts-for-react'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
})
