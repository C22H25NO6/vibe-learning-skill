---
name: vibe-learning
description: 把一份资料（PDF、图片、DOCX、文本或一个主题）做成 Vibe Learning 可交互学习项目：自动整理资料源、生成标题与底稿、预生成带分步图的问答，完成后自动在浏览器弹出项目页。当用户说“做一个可交互学习项目”“把这份资料/这份试卷做成学习项目”“用 Vibe Learning 学这个”“帮我做个 Vibe 项目”时使用。
---

# Vibe Learning 可交互学习项目

把资料做成一个本地网页学习项目：一问一答，每个回答配一张 AI 画的图（SVG），讲有先后的事时分页边讲边画；可以选中文字追问、加备注、做复述。

## 前置条件

- DSH 已安装并登录（提供 `dsh` 命令）。DSH 侧只需一个 `vibe` profile（见 `setup/`）。
- Vibe Learning 已接好 DSH 后端（见 `setup/README.md`）。设置环境变量 `VIBE_LEARNING_DIR` 指向它的目录；若已按上游默认装好，也可在 `~/.claude/skills/vibe-learning`。
- Node.js 18+；Chrome 或 Edge（后台预生成问答、页面检查用）。
- 数据目录默认 `~/.vibe-learning`（可用 `VIBE_LEARNING_HOME` 改）；服务默认 `http://127.0.0.1:4178`（可用 `VIBE_LEARNING_PORT` 改）。
- **不要修改 DSH 本体**；所有适配都在 Vibe Learning 目录和 `vibe` profile 里。

下文用 `$VIBE_DIR` 表示 Vibe Learning 目录，`<本 skill 目录>` 表示这个 SKILL.md 所在目录。

## 固定路径

- 服务入口：`$VIBE_DIR/serve.mjs`
- 学习项目数据：`<数据目录>/<slug>/`（`topic.json`、`data/qa/*.json`、`files/`）
- 预生成问答脚本：`<本 skill 目录>/scripts/vibe-ask-multi.mjs`
- 页面检查：`$VIBE_DIR/check.mjs`
- 建议的资料源目录：`~/<slug>-src/`（项目 `sources` 用绝对路径引用它）

## 流程

### 1. 整理资料源

- PDF：用渲染工具把各页转成 PNG（扫描件没有文字层，必须渲染）；扫描件最好再整理一份 `文字版.md`（题目/正文/参考答案）作为文本来源，模型读起来更快更准。
- DOCX：转成文本后整理成 Markdown。
- 文本/主题：直接写 Markdown。
- `topic.json` 的 `sources` 每项写成 `{ "path": "绝对路径", "note": "一句话说明" }`。

### 2. 建项目

创建 `<数据目录>/<slug>/files` 和 `<数据目录>/<slug>/data/qa`，写 `topic.json`（无 BOM 的 UTF-8）：

```json
{
  "schema": 2,
  "slug": "example-topic",
  "title": "项目名（6-16 字）",
  "scope": "一句话说这次想弄懂什么",
  "learner": "学习者画像：喜欢怎么学、要讲多细",
  "sources": [{ "path": "/absolute/path/page1.png", "note": "第 1 页" }],
  "brief": "资料结构 + 核心知识点 + 每页讲什么（每次提问都会带给模型，要写得密）",
  "starters": ["4 个可以从这里问起的问题"],
  "createdAt": "2026-01-01T00:00:00.000Z"
}
```

同 slug 已存在时不要覆盖，换一个 slug 或先问用户。

### 3. 启动服务（后台）

Windows PowerShell：

```powershell
$env:VIBE_LEARNING_HOME = "$HOME\.vibe-learning"
$env:VIBE_LEARNING_PORT = '4178'
$env:VIBE_LEARNING_NO_OPEN = '1'
node "$env:VIBE_LEARNING_DIR\serve.mjs" run
```

macOS/Linux 同理（`export VIBE_LEARNING_...`）。验证：请求 `http://127.0.0.1:4178/__vl` 返回 `app: "vibe-learning"`。服务已在跑就不要重复起。

### 4. 预生成问答（“点开就是分步图”）

准备 `questions.txt`，每行一个问题（从 starters 里取，2–5 个即可），后台运行：

```powershell
node "<本 skill 目录>\scripts\vibe-ask-multi.mjs" "http://127.0.0.1:4178/<slug>/" "<questions.txt 绝对路径>" "<截图目录>" 300
```

- 脚本用无头 Chrome/Edge 打开项目页，逐条提交并等回答写完、截图。
- 每条通常 1.5–3 分钟（读扫描图较慢，有文字版更快），4 条可能十分钟以上；用后台任务跑并等待，不要重复启动同一批问题。
- 完成后读 `<数据目录>/<slug>/data/qa/*.json`，确认每个 `blocks` 里都有 `view`（`draw`/`steps`）。
- 可选：`node "$env:VIBE_LEARNING_DIR\check.mjs" "<项目目录>"` 做四种视口的交互检查（缺 starters/brief 只会警告）。

### 5. 收尾：自动弹出项目页

```powershell
$env:VIBE_LEARNING_HOME = "$HOME\.vibe-learning"
$env:VIBE_LEARNING_PORT = '4178'
node "$env:VIBE_LEARNING_DIR\serve.mjs" <slug>
```

这条会在**默认浏览器里自动打开** `http://127.0.0.1:4178/<slug>/`。然后告诉用户：项目已打开、已有哪些问答、怎么翻图/追问/复述。

关闭服务（可选）：同一组环境变量下运行 `node "$env:VIBE_LEARNING_DIR\serve.mjs" stop`。

## 说明

- 提示词、回答格式、页面样式都在 Vibe Learning 目录里；本 skill 只负责流程。
- 生成期间页面每 2 秒自动刷新，开着页面也能看到新问答出现。
- 交互：`steps` 图点「下一步」翻页；选中文字可「问 AI」加备注；回答右上角图标是「复述」。
