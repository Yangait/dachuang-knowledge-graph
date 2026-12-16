# 知络 · 六门课知识关系网

项目目录：`C:\Users\30275\Desktop\大创二\六门课关系网_v1`。

通过一张可缩放、可筛选的关系网展示离散数学、数字电子技术、计算机组成原理、C 语言、编译原理和操作系统的知识联系。支持课程 → 模块 → 知识点逐层查看，以及搜索、专题、局部关系、关系方向与条件、深浅主题和 PNG 导出。

本轮仅重构前端工程和界面连接方式，保留原有知识内容、节点 ID、关系方向、来源和层级，不增加后端、数据库或知识点讲解。

## 启动与构建

环境：Node.js 24 或更新版本，pnpm 11.25.0。依赖版本固定在 `package.json`，安装使用 `pnpm-lock.yaml`。

在 PowerShell 中执行：

```powershell
Set-Location -LiteralPath 'C:\Users\30275\Desktop\大创二\六门课关系网_v1'
pnpm install --frozen-lockfile
pnpm dev
```

浏览器访问 <http://127.0.0.1:5173/>。服务运行期间保留终端，按 `Ctrl+C` 停止。

| 命令 | 用途 |
| --- | --- |
| `pnpm dev` | 启动开发服务，修改代码后自动更新页面 |
| `pnpm typecheck` | 检查 TypeScript 和 Vue 模板类型 |
| `pnpm test` | 执行数据模型、图引擎和生命周期单元测试 |
| `pnpm build` | 先检查类型，再生成 `dist` 生产文件 |
| `pnpm preview` | 在 <http://127.0.0.1:4176/> 预览已有的 `dist` |
| `pnpm test:e2e` | 对生产预览执行浏览器交互回归 |

新版通过 HTTP 服务访问，不能双击 `index.html` 或 `dist/index.html` 使用。交付静态网站时，将 `dist` 整个目录的内容部署到静态网站服务；知识数据已随构建打包。

## 技术与目录

| 技术 | 职责 |
| --- | --- |
| Vue 3 + TypeScript | 组件、交互状态和类型 |
| Vite 8 | 开发服务和生产构建 |
| Tailwind CSS 4 | 布局、间距和响应式样式；不启用 Preflight |
| Element Plus 2 | 按需引入搜索、选择器、树目录、标签页、弹窗等控件 |
| AntV G6 5.1.1 | 网络绘制、图布局和画布交互 |

```text
data/knowledge-graph.json      唯一正式知识数据源
src/App.vue                   页面组装与用户操作
src/components/                画布、工具栏、探索面板
src/components/explorer/       搜索、层级目录、专题、关系详情
src/composables/               Vue 与图引擎连接、主题状态
src/graph/KnowledgeGraph.ts    G6 引擎封装与生命周期
src/graph/model.ts             层级、范围、筛选和关系聚合
src/graph/types.ts             数据与引擎接口类型
src/graph/theme.ts             图谱配色
src/styles/main.css            Tailwind 入口及共享主题变量
src/data.ts                    正式数据的统一导入入口
resources/关系资料明细.template.html  辅助资料页面模板
build/supporting-assets.ts     由唯一 JSON 生成资料页和下载文件
public/                       SVG、说明文档等辅助静态资源
tests/                        自动化测试
dist/                         生成的生产文件，勿直接修改
历史版本/Vue重构前_20261029/    旧网页、源码和构建方式的归档
```

图谱的选择、显示范围、层级和筛选以引擎快照为准；Vue 管理搜索词、页签及面板开合。G6 实例和布局缓存不放入深层响应式对象，画布卸载时清理实例、监听器和尺寸观察。

## 数据维护与验收基线

`data/knowledge-graph.json` 是唯一正式知识数据源，本轮保持原始内容不变。不要在组件里另建知识点列表或修改导入对象。以后更新知识内容时，统一维护该 JSON，并同时检查关系端点、父子层级和来源引用。

| 项目 | 数量 |
| --- | ---: |
| 课程 | 6 |
| 模块 | 58 |
| 知识点 | 582 |
| 原始知识关系 | 604 |
| 其中跨课程关系 | 107 |
| 全景图节点（课程 + 模块 + 知识点） | 646 |
| 全景层级线 | 640 |
| 课程视图节点 / 汇总连接 | 6 / 13 |
| 模块视图节点（课程 + 模块） | 64 |

汇总连接由原始关系计算，连接数量与知识关系数量不同。点击汇总连接可查看原始关系方向、条件及依据。链接中的 `#node=节点ID` 用于直接定位知识点，例如 `#node=cp.abi`。

## 浏览器回归

先构建，再测试：

```powershell
pnpm build
pnpm test:e2e
```

测试默认使用已安装的 Microsoft Edge，并自动启动专用的 `127.0.0.1:4175` 生产预览。测试前确保该端口可用；测试不会复用其他网站的服务。需要改用本机 Chrome 时，在同一个 PowerShell 窗口执行：

```powershell
$env:E2E_BROWSER_CHANNEL = 'chrome'
pnpm test:e2e
```

浏览器回归检查真实页面交互，包括定位、筛选、主题、导出和桌面 / 手机布局。测试结果以实际运行输出为准；更改代码后重新构建，浏览器测试才会使用最新页面。

## 旧版与新版的区别

旧版 HTML 与旧源码保存在 `历史版本/Vue重构前_20261029`，用于对照和恢复；旧 Python 拼接构建入口不再负责新版构建。新版修改 `src`，使用 `pnpm build` 生成产物。资料明细页在 `resources` 中维护模板，Vite 根据同一份知识 JSON 自动生成静态页面与数据下载；`public` 保留 SVG 和说明文档，构建后链接仍可访问。

## 专题节点布局（2026-10-29 修订）

按用户反馈恢复原来的圆点、菱形、课程节点、连线样式及操作方式。专题仅调整坐标：知识点围绕所属模块排列，模块根据专题脉络从左到右布局，课程节点排列于上方。布局顺序不是新增的因果关系，关系方向和条件仍以原始数据为准。

`src/graph/topicLayout.ts` 仅提供专题顺序元数据和节点坐标函数，不新增展示卡片或修改知识数据。全景布局保持原样。
