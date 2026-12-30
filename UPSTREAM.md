# 上游对比记录

对比时间：2026-12-27。拉取的两个上游仓库：

| 仓库 | 对比时的 HEAD | 说明 |
|---|---|---|
| 原作 [Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning) | `a3c73c5`（2026-11-18） | 原版，只支持 macOS |
| Windows 适配分支 [chimestone/vibe-learning](https://github.com/chimestone/vibe-learning) | `d5a950c`（2026-12-02） | Windows 适配 + 下载包；本 skill 的 `app/` 以此为基础 |

## 对比结论

- 原版与 Windows 分支的差异集中在：`serve.mjs`、`platform.mjs`（新增）、`check.mjs`、`e2e.mjs`、`setup.mjs`、`package.json`、`README.md`、`SKILL.md`、`docs/design.md`、`.gitignore`，均为 Windows 适配（CLI 寻址、浏览器查找、后台启动隐藏控制台、`/__vl/stop` 停止接口等）。原版没有 Windows 分支缺少的文件。
- 本 skill 的 `app/` 与 Windows 分支的差异只有 3 个文件：`serve.mjs`（增加 DSH 后端）、`platform.mjs`（DSH 查找 / 启动 / 环境变量）、`template.html`（页面文案 Claude → DeepSeek、报错提示）。其余运行文件与 Windows 分支一致。
- 未放进 `app/` 的都是非运行文件：`README.md`、`AGENTS.md`、`CLAUDE.md`、`SKILL.md`、`install.sh`、`install.ps1`、`setup.mjs`、`windows/`、`mac/`、`dist/`、`test/`、`e2e.mjs`、`docs/images/`。它们不影响 skill 运行（本仓库有自己的 `SKILL.md`、`README.md`、`setup/setup.mjs`）。
- `docs/design.md`、`docs/learning-science.md` 已收进 `app/docs/` 供参考。

## 以后要同步上游时

上游更新后，重点 diff 这些运行文件（按是否与 DSH 适配有关取舍）：

- 直接覆盖：`render.mjs`、`home.html`、`answer-spec.md`、`topic-spec.md`、`schema.md`、`vendor/`、`check.mjs`、`package.json`。
- 需要手工合并（含 DSH 适配）：`serve.mjs`、`platform.mjs`、`template.html`——参考本仓库 `app/` 里这三处的改动，保留 DSH 后端、桌面版 DSH 查找、DeepSeek 文案。
- Windows 分支的 `platform.mjs` 已包含 `findBrowser` / `openBrowser` 等，合并时别丢 `dshCommand`、`spawnDsh`、`dshEnvironment`、`readCmdShim`、`dshWinPaths` 和 `openBrowser` 的 `cmd start`/`explorer` 兜底。

## 与原作的功能差异与优化（本题库自身）

| 方面 | 原作 Tasihi89/vibe-learning | 本项目 vibe-learning-skill |
|---|---|---|
| 模型后端 | 硬编码 `claude -p`（Claude Code + Opus） | 默认 `dsh --profile vibe --json`（模型按本机 DSH 配置）；设 `VIBE_LEARNING_AGENT=claude` 可退回原后端 |
| 依赖与安装 | 需安装/登录 Claude Code，克隆或运行 `install.sh` 安装 Vibe Learning | 把本仓库放进 DSH skills 目录，跑一次 `setup/setup.mjs`；程序和 DSH profile 都自带 |
| 平台 | 仅 macOS | Windows / macOS / Linux；支持只装 DSH 桌面版（自动找桌面安装目录里的 `dsh.cmd`，或用应用菜单「管理 dsh 命令…」） |
| 使用形态 | Mac 桌面图标 + 浏览器 | 浏览器 `http://127.0.0.1:4178/`；可选桌面「Vibe Learning 启动 / 停止」一键脚本 |
| 工具与权限 | Claude headless 白名单，只能写 `files/`、不能运行命令 | DSH `vibe` profile：保留读/搜/联网/写项目，关掉 shell、子 agent、工作流、技能等；写范围为项目目录（workspace-write），比原版宽一档 |
| 会话记录 | 每次问答不落本机聊天记录 | DSH headless 原本会把每次页面提问存成会话；本项目已关闭 `vibe` profile 的会话持久化，不再在 DSH 里堆“未分组”对话 |
| 预生成问答 | 无 | `scripts/vibe-ask-multi.mjs`：无头 Chrome/Edge 逐条提问、等回答、截图，项目打开即有分步图 |
| 启动/关闭 | Mac 应用图标 | `scripts/make-launcher.mjs`：首次制作时询问一次，创建全局启动（打开学习主页）/停止快捷方式并记在 `launcher.json` |
| 自动打开 | macOS `open` | `openBrowser` 依次尝试 PowerShell `Start-Process` → `cmd start` → `explorer`；制作完成自动弹出项目页 |
| 页面文案 / 提示 | Claude / Claude Code | DeepSeek / DSH；找不到 DSH 时提示桌面版「管理 dsh 命令…」或 `VIBE_LEARNING_DSH` |
| 自带内容 | 需克隆仓库 | `app/` 自带完整 Vibe Learning（含 `vendor/` 前端库、`docs/`）；非运行的安装器/Mac 应用/测试未打包 |

沿用自 Windows 适配分支 `chimestone/vibe-learning`：Windows 支持、`platform.mjs` 平台适配、后台启动隐藏控制台、`/__vl/stop` 停止接口、浏览器查找等。

仍存在的限制：

- DSH headless 的 `--json` 只在整条 assistant 消息提交后输出 `text`，没有 token 级增量，页面是“整段到齐后出图”，不是逐字流式。
- 写范围是项目目录（workspace-write），不是只写 `files/`。
- 提问需要本机 DSH 已登录/凭据可用；模型由 DSH 默认配置决定（本机为 deepseek-flash）。
- 关闭会话持久化后，`dsh --session-id` 恢复 Vibe 页面会话不可用；Vibe 本身每次都是新会话，用不到。