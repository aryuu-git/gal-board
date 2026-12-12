# gal-board

本地 galgame 库看板。扫描磁盘上的作品目录，生成瀑布流看板、时间分布、会社/剧本家关系与作品详情页。

## 数据来源

作品数据直接读 `D:\aryuu_workspace\gal`，不在仓库里复制任何图片。

```
D:\aryuu_workspace\gal\
└── <剧本家>_<会社>_<作品名>\
    ├── <YYYY-MM-DD>\<截图>.jpg
    ├── undated\<截图>.jpg
    └── ...
```

- 目录名按 `_` 切分：剧本家 / 会社 / 作品名
- 截图按子目录名归档日期，`undated` 表示无日期
- 封面取该作品最新一张截图

## 命令

```bash
npm install
npm run data     # 扫描 gal 目录，产出 src/data/library.json
npm run dev      # http://localhost:5173
npm run build    # tsc -b && vite build
```

`library.json` 是构建产物，提交进仓库是为了免装素材也能直接跑起来。

## 截图服务

`vite.config.ts` 里的 `galStatic()` 把 `/gal/` 映射到 `D:\aryuu_workspace\gal`，只放行 `shots` 下的图片，并校验路径不越界。截图不经过 `public/`，也不生成任何缩略图缓存。

## 结构

```
src/
├── App.tsx              hash 路由 #works | #overview | #time | #people | #work/<dir>
├── lib/
│   ├── aggregate.ts     从 library.json 派生统计
│   └── masonry.ts       瀑布流列数计算与布局
├── components/
│   ├── EdgeNav.tsx      贴边悬停呼出的侧栏
│   ├── WorkCard.tsx     作品卡（封面 + 截图数 + 评分）
│   ├── ShotGallery.tsx  详情页截图瀑布流 + 灯箱
│   └── ShotTimeline.tsx 详情页侧边时间线
└── pages/               Works / Overview / Heatmap / Network / WorkPage
```

毛玻璃只在 sticky/fixed 元素上用 `backdrop-filter`，且不嵌套。
