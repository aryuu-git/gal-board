# gal-board

本地 galgame 库看板。扫描磁盘上的作品目录，生成瀑布流看板、时间分布、会社/剧本家关系与作品详情页。

可以当网页跑，也可以打成 Windows 桌面程序。

## 数据来源

作品数据直接读 `D:\aryuu_workspace\gal`，不在仓库里复制任何图片。

```
D:\aryuu_workspace\gal\
└── <剧本家>_<会社>_<作品名>\
    ├── shots\<截图>.jpg
    └── meta\
```

- 目录名按 `_` 切分：剧本家 / 会社 / 作品名
- 截图平铺在 `shots\` 下，日期从文件名解析，解析不出归为 `undated`
- 封面用 BGM 的封面图，取不到才回落到本地截图

## 命令

```bash
npm install
npm run data      # 扫描 gal 目录，产出 src/data/library.json
npm run dev       # 网页开发模式，http://localhost:5173
npm run build     # tsc -b && vite build
npm run desktop   # 桌面程序（需先 build）
npm run dist      # 打 Windows 安装包，产物在 release/
```

`library.json` 是构建产物，提交进仓库是为了免装素材也能直接跑起来。

## 截图服务

浏览器和桌面壳走两套实现，接口都是 `/gal/<作品目录>/shots/<文件名>`：

- **网页**：`vite.config.ts` 的 `galStatic()` 中间件
- **桌面**：`electron/main.cjs` 的 `app://` 协议处理器

两边都只放行 `shots` 下的图片，且校验解析后的绝对路径仍在库内。

## 桌面程序

`app://local/index.html` 装载 `dist/`，同一协议顺带接管 `/gal/`，所以渲染进程里
所有图片路径和网页版一模一样，前端代码不需要判断自己跑在哪。

主进程用 `.cjs`：根 `package.json` 是 `"type": "module"`，而 Electron 内置模块
在 ESM 下没有具名导出，只能走 CommonJS。

截图库路径写死在 `electron/main.cjs` 的 `GAL` 常量里，换盘要改这里重新打包。

## 结构

```
src/
├── App.tsx              hash 路由 #works | #time | #people | #work/<dir>
├── lib/
│   ├── aggregate.ts     从 library.json 派生统计
│   └── masonry.ts       瀑布流列数计算与布局
├── components/
│   ├── TopNav.tsx       顶部导航
│   ├── WorkCard.tsx     作品卡（封面 + 截图数 + 评分）
│   ├── ShotGallery.tsx  详情页截图瀑布流 + 灯箱
│   ├── ShotTimeline.tsx 详情页侧边时间线
│   ├── TimelineRail.tsx 详情页右侧时间轴
│   └── RandomShotModal.tsx  随机截图
└── pages/               Works / Heatmap / Network / WorkPage

electron/
└── main.cjs             主进程：app:// 协议 + /gal/ 图片服务
```

毛玻璃只在 sticky/fixed 元素上用 `backdrop-filter`，且不嵌套。
