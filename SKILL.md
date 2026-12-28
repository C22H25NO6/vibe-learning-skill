---
name: vibe-learning
description: 把一份资料（PDF、图片、DOCX、文本或一个主题）做成 Vibe Learning 可交互学习项目：自动整理资料源、生成标题与底稿、预生成带分步图的问答，完成后自动在浏览器弹出项目页。当用户说“做一个可交互学习项目”“把这份资料/这份试卷做成学习项目”“用 Vibe Learning 学这个”“帮我做个 Vibe 项目”时使用。
---

# Vibe Learning 可交互学习项目

把资料做成一个本地网页学习项目：一问一答，每个回答配一张 AI 画的图（SVG），讲有先后的事时分页边讲边画；可以选中文字追问、加备注、做复述。

**这个 skill 自带 Vibe Learning 程序（`app/`）和 DSH profile 模板（`setup/dsh-profile-vibe/`），不用另外克隆 Vibe Learning，也不用改 DSH 本体。**

下文 `<本 skill 目录>` 就是加载 skill 时给出的 Base directory（例如 `~/.dsh/skills/vibe-learning`）；把下面命令里的占位符换成真实路径。

## 首次使用（每次更新后也跑一次）

```powershell
node "<本 skill 目录>\setup\setup.mjs"
```

它会：把 `vibe` profile 写到 `$DSH_HOME/profiles/vibe`（默认 `~/.dsh/profiles/vibe`），并检查能否找到 DSH 命令。应看到“已准备 DSH profile”“DSH 可执行”。

如果提示找不到 DSH 命令：

- 用 **DSH 桌面版**：在应用菜单里点「**管理 dsh 命令… → 安装**」，再重跑一次 `setup.mjs`（或直接用默认安装目录下的 `dsh.cmd`，`app/platform.mjs` 已自动查找）；仍不行就设环境变量 `VIBE_LEARNING_DSH` 指向 `dsh.cmd` / `dsh` 的完整路径。
- 用 **npm CLI**：`npm i -g @deepseek-ai/dsh`，确认新终端里 `dsh --version` 能跑通。

## 环境

- Windows / macOS / Linux，Node.js ≥ 18，Chrome 或 Edge（后台预生成问答用）。
- 数据目录默认 `~/.vibe-learning`（可用 `VIBE_LEARNING_HOME` 改）；服务默认 `http://127.0.0.1:4178`（可用 `VIBE_LEARNING_PORT` 改）。
- 可选：`VIBE_LEARNING_DIR` 指向别的 Vibe Learning 程序目录（不设就用本 skill 的 `app/`）。

## 流程

### 1. 整理资料源

- PDF：用渲染工具把各页转成 PNG（扫描件没有文字层，必须渲染）；扫描件最好再整理一份 `文字版.md`（题目/正文/参考答案）作为文本来源，模型读得更快更准。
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

先用 `setup.mjs` 检查过环境。Windows PowerShell：

```powershell
$env:VIBE_LEARNING_HOME = "$HOME\.vibe-learning"
$env:VIBE_LEARNING_PORT = '4178'
$env:VIBE_LEARNING_NO_OPEN = '1'
$app = if ($env:VIBE_LEARNING_DIR) { $env:VIBE_LEARNING_DIR } else { "<本 skill 目录>\app" }
node "$app\serve.mjs" run
```

验证：请求 `http://127.0.0.1:4178/__vl` 返回 `app: "vibe-learning"`。服务已在跑就不要重复起。

### 4. 预生成问答（“点开就是分步图”）

准备 `questions.txt`，每行一个问题（从 starters 里取，2–5 个即可），后台运行：

```powershell
node "<本 skill 目录>\scripts\vibe-ask-multi.mjs" "http://127.0.0.1:4178/<slug>/" "<questions.txt 绝对路径>" "<截图目录>" 300
```

- 脚本用无头 Chrome/Edge 打开项目页，逐条提交并等回答写完、截图。
- 每条通常 1.5–3 分钟（读扫描图较慢，有文字版更快），4 条可能十分钟以上；用后台任务跑并等待，不要重复启动同一批问题。
- 完成后读 `<数据目录>/<slug>/data/qa/*.json`，确认每个 `blocks` 里都有 `view`（`draw`/`steps`）。
- 可选：`node "$app\check.mjs" "<项目目录>"` 做四种视口的交互检查。

### 5. 收尾：自动弹出项目页

```powershell
$env:VIBE_LEARNING_HOME = "$HOME\.vibe-learning"
$env:VIBE_LEARNING_PORT = '4178'
$app = if ($env:VIBE_LEARNING_DIR) { $env:VIBE_LEARNING_DIR } else { "<本 skill 目录>\app" }
node "$app\serve.mjs" <slug>
```

这条会在**默认浏览器里自动打开** `http://127.0.0.1:4178/<slug>/`。如果没弹出来，用系统命令兜底：

```powershell
Start-Process "http://127.0.0.1:4178/<slug>/"     # Windows；macOS 用 open，Linux 用 xdg-open
```

然后告诉用户：项目已打开、已有哪些问答、怎么翻图/追问/复述。

### 6. 启动/关闭说明与一键脚本（首次询问一次）

每次交付都要写：**项目地址**（创建完会自动弹出）、**如何再次打开**、**如何关闭**。  
「要不要做一键脚本」只在**这台机器第一次制作项目**时问一次，用 `<数据目录>/launcher.json`（默认 `~/.vibe-learning/launcher.json`，随 `VIBE_LEARNING_HOME`）记录选择：

- 文件不存在或 `asked` 不是 `true` → 第一次：在最终回复里问一次：
  > 要不要创建一键启动/关闭脚本？双击「Vibe Learning 启动」会启动服务并打开学习主页（之后所有项目都在首页里），「Vibe Learning 停止」关服务。
  - 用户同意：运行 `node "<本 skill 目录>/scripts/make-launcher.mjs"`（Windows 在桌面创建两个 `.lnk`，macOS/Linux 创建 `.command` 文件，并写入 `launcher.json`）。
  - 用户不要：运行 `node "<本 skill 目录>/scripts/make-launcher.mjs" --decline`（记录“已询问”，以后不再问）。
  - 还没得到同意时**不要**创建脚本。
- `asked` 已是 `true` → 以后制作项目**不再询问**，也不要重复创建。交付里按记录说明：
  - `created: true`：再次打开 = 双击「Vibe Learning 启动」→ 在首页点这个项目；关闭 = 双击「Vibe Learning 停止」。
  - `created: false`（用户拒绝了）：给手动命令：
    ```powershell
    $app = if ($env:VIBE_LEARNING_DIR) { $env:VIBE_LEARNING_DIR } else { "<本 skill 目录>\app" }
    node "$app\serve.mjs" <slug>     # 启动服务并打开这个项目
    node "$app\serve.mjs"            # 只打开首页
    node "$app\serve.mjs" stop       # 关闭服务
    ```
- 用户以后主动要脚本时，随时运行 `node "<本 skill 目录>/scripts/make-launcher.mjs"` 创建（会把记录更新为 `created: true`）。
- 一键脚本是**全局**的：启动 = 启动服务并打开学习主页，不是某个项目专属；项目页创建完会自动弹出。

## 使用时的常见问题

- **框选文字没有出现「问 DeepSeek」**：只有选中**回答正文**（已有问答）才会出现小工具条；没有回答时先去输入框提问。标签是「问 DeepSeek」。
- **输入框提问回「找不到 dsh 命令」**：说明服务没找到 DSH 可执行文件。按上面「首次使用」检查：桌面版点「管理 dsh 命令… → 安装」，或设 `VIBE_LEARNING_DSH`，然后重启服务。
- **斜杠菜单里看不到 `/vibe-learning`**：刷新一次页面（F5）或新开会话即可；也可以直接自然语言说“用 vibe-learning 技能……”。

## 说明

- 提示词、回答格式、页面样式都在 `app/` 里；本 skill 负责流程。
- 生成期间页面每 2 秒自动刷新，开着页面也能看到新问答出现。
- 交互：`steps` 图点「下一步」翻页；选中文字可「问 DeepSeek」加备注；回答右上角图标是「复述」。
