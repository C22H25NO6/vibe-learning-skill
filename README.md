# vibe-learning-skill（DSH skill）

把一份资料（PDF、图片、DOCX、文本或一个主题）做成 **Vibe Learning** 可交互学习项目：一问一答、每答配一张 AI 画的 SVG 图、有先后的事分页边讲边画，可选中文字追问、加备注、做复述。完成后自动在浏览器弹出项目页。

本仓库是给 **DSH（DeepSeek Harness）** 用的 skill 包，**已自带 Vibe Learning 程序**和让页面走 DSH 后端（`dsh --profile vibe --json`）的配置，不依赖 Claude Code，也不改 DSH 本体。自带程序基于原作 [Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning) 及其 Windows 适配分支 [chimestone/vibe-learning](https://github.com/chimestone/vibe-learning)（均 MIT）修改；与上游的对比记录见 [UPSTREAM.md](UPSTREAM.md)。

## 仓库内容

| 路径 | 用途 |
|---|---|
| `SKILL.md` | DSH skill 正文（安装到 `$DSH_HOME/skills/vibe-learning/`） |
| `app/` | 自带的 Vibe Learning 程序（已改成 DSH 后端；含 `vendor/` 前端库，无需再从 CDN 下载） |
| `scripts/vibe-ask-multi.mjs` | 无头浏览器逐条提问并等回答写完、截图的脚本 |
| `setup/setup.mjs` | 首次使用运行一次：准备 DSH 的 `vibe` profile 并检查 DSH 命令 |
| `setup/dsh-profile-vibe/` | `vibe` profile 模板（headless 模板 + 恢复已保存登录凭据 + 学习 tutor 人设 + 关掉 shell/子 agent 等工具） |

## 前置要求

- Node.js ≥ 18
- 已安装并登录 DSH（**桌面版、Web 版或 npm CLI 都可以**）
- Chrome 或 Edge（后台生成问答、页面检查用；可用环境变量 `CHROME` 指定）

不需要另装 Vibe Learning，也不需要 `npm install`。

## 安装

1. 把本仓库整个复制到 DSH 的 skill 目录：

   ```powershell
   # Windows
   git clone --depth 1 https://github.com/C22H25NO6/vibe-learning-skill.git "$HOME\.dsh\skills\vibe-learning"
   # macOS / Linux（DSH_HOME 默认 ~/.dsh）
   git clone --depth 1 https://github.com/C22H25NO6/vibe-learning-skill.git "$HOME/.dsh/skills/vibe-learning"
   ```

   （也可以直接下载 zip 解压到 `~/.dsh/skills/vibe-learning/`。）

2. 运行一次 setup，准备 `vibe` profile 并检查 DSH 命令：

   ```powershell
   node "$HOME\.dsh\skills\vibe-learning\setup\setup.mjs"
   ```

   看到“已准备 DSH profile”“DSH 可执行”即可。若提示找不到 DSH 命令：

   - **DSH 桌面版**：在应用菜单里点「**管理 dsh 命令… → 安装**」，再重跑一次 setup；也可以不点，`app/platform.mjs` 会自动去找桌面版默认位置下的 `dsh.cmd`（`%LOCALAPPDATA%\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd` 等）。
   - **npm CLI**：`npm i -g @deepseek-ai/dsh`。
   - 都不行时设环境变量 `VIBE_LEARNING_DSH` 指向 `dsh.cmd` / `dsh` 的完整路径。

3. 刷新一次当前页面或新开会话，再在 DSH 里输入：

   ```
   /vibe-learning 把 C:\path\to\资料.pdf 做成可交互学习项目
   ```

   （斜杠菜单是按会话缓存的，磁盘上新装的 skill 不会自动出现在已打开的会话里；刷新页面即可。）

## 使用

skill 会自动：整理资料源 → 建项目、写底稿和起步问题 → 预生成带分步图的问答 → **用默认浏览器自动弹出项目页**。交付时会附上项目地址和再次打开/关闭的方法；**首次制作项目时询问一次**是否创建桌面一键脚本（`scripts/make-launcher.mjs`，启动=打开学习主页、停止=关服务，记录在数据目录的 `launcher.json`），之后再制作不再重复询问。手动启动/打开：

```powershell
$app = "$HOME\.dsh\skills\vibe-learning\app"
node "$app\serve.mjs"          # 打开首页
node "$app\serve.mjs" <slug>   # 打开某个项目（自动弹浏览器）
node "$app\serve.mjs" stop     # 关掉服务
```

环境变量（都可不设）：`VIBE_LEARNING_HOME`（数据目录，默认 `~/.vibe-learning`）、`VIBE_LEARNING_PORT`（默认 `4178`）、`VIBE_LEARNING_DIR`（用别处的 Vibe Learning 程序代替自带 `app/`）、`VIBE_LEARNING_DSH`（指定 DSH 可执行文件）。

页面上的交互：

- 回答里的 `steps` 图点「下一步」翻页；
- 选中**回答正文**会出现小工具条「问 DeepSeek」，可加备注/追问；
- 回答右上角图标是「复述」。

## 数据与隐私

- 学习项目保存在本机数据目录（默认 `~/.vibe-learning/<slug>/`），包含 `topic.json`、`data/qa/*.json`（问答与 SVG）、`files/`；不会上传。
- 模型调用使用你本机 DSH 的登录与额度；每个页面提问是一个独立的 headless 会话，与本 skill 所在会话的上下文无关。
- 服务只监听 `127.0.0.1`。

## 已知限制

- `dsh --json` 只在整条 assistant 消息提交后输出 `text`，没有 token 级增量，页面是“整段到齐后一次出图”，不是逐字流式。
- DSH 沙箱是工作区可写（workspace-write），AI 可写项目目录内任意位置，而不是只写 `files/`。
- 每次生成约 1.5–3 分钟（读扫描图片更慢）；建议给一份文字版资料源。
- 若只装 DSH 桌面版且未注册 `dsh` 命令，首次仍可能需要用应用菜单「管理 dsh 命令… → 安装」或设置 `VIBE_LEARNING_DSH`；其余安装步骤已自带。

## 更新日志

见 [CHANGELOG.md](CHANGELOG.md)。

## 许可

MIT。本项目沿用原作 [Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning) 的 MIT License（见 `LICENSE`，Copyright (c) 2026 Tasihi89）。`app/` 中的程序基于原作及 Windows 适配分支 [chimestone/vibe-learning](https://github.com/chimestone/vibe-learning)（MIT）修改（DSH 后端适配 + 页面文案），版权归原作者；其余为本仓库新增内容，同样以 MIT 许可发布。
