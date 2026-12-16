# 计算机知识关系 · 二十六门课

用交互式知识图谱展示数学基础、硬件系统和软件系统中 26 门课程的知识联系。

- [网站工程与启动说明](六门课关系网_v1/README.md)
- [图谱正式数据](六门课关系网_v1/data/knowledge-graph.json)
- [知识数据清单](知识数据清单.md)与[专题明细](专题明细.md)
- [教学视频样片](video_samples/)和[课程 SVG 导图](知识导图svg/)

克隆前请安装 Git LFS。若克隆后只看到大文件的指针，在仓库内运行 `git lfs pull` 获取原文件。

网站需使用 Node.js 24 或更新版本以及 pnpm 11.25.0。

```powershell
Set-Location -LiteralPath './六门课关系网_v1'
pnpm install --frozen-lockfile
pnpm dev
```

在浏览器打开 [本地图谱](http://127.0.0.1:5173/)。独立问答的配置见网站工程说明。
