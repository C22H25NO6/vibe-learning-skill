# vibe-learning-skill（DSH skill）

把一份资料（PDF、图片、DOCX、文本或一个主题）做成 **Vibe Learning** 可交互学习项目：一问一答、每答配一张 AI 画的 SVG 图、有先后的事分页边讲边画，可选中文字追问、加备注、做复述。完成后自动在浏览器弹出项目页。

本仓库是 DSH（DeepSeek Harness）用的 skill 包 + 让 Vibe Learning 走 DSH 后端（`dsh --profile vibe --json`）所需的最小配置。不依赖 Claude Code，也不改 DSH 本体。

## 仓库内容

| 路径 | 用途 |
|---|---|
| `SKILL.md` | DSH skill 正文（安装到 `$DSH_HOME/skills/vibe-learning/`） |
| `scripts/vibe-ask-multi.mjs` | 无头浏览器逐条提问并等回答写完、截图的脚本（预生成带图问答用） |
| `setup/vibe-learning/serve.mjs` | Vibe Learning 服务端（增加了 DSH 后端：默认走 `dsh --profile vibe --json`，`VIBE_LEARNING_AGENT=claude` 可退回原后端） |
| `setup/vibe-learning/platform.mjs` | 平台适配（DSH CLI 查找、`dshEnvironment` 等） |
| `setup/vibe-learning/template.html` | 学习页模板（页面文案改成 DeepSeek/DSH、错误提示更新） |
| `setup/dsh-profile-vibe/` | DSH 的 `vibe` profile（headless 模板 + 凭据恢复 + 学习 tutor 人设 + 工具裁剪） |

## 前置要求

- Node.js ≥ 18
- DSH 已安装并登录（`dsh --version` 可用）
- Chrome 或 Edge（后台生成问答、页面检查用；可用环境变量 `CHROME` 指定）
- Vibe Learning 源码（用于 `serve.mjs`/`platform.mjs` 所属的程序）

## 安装

1. **准备 Vibe Learning**：克隆上游到任意目录（下称 `$VIBE_DIR`）：

   ```powershell
   git clone --depth 1 https://github.com/Tasihi89/vibe-learning.git "$HOME\vibe-learning"
   Copy-Item ".\setup\vibe-learning\serve.mjs"   "$HOME\vibe-learning\serve.mjs" -Force
   Copy-Item ".\setup\vibe-learning\platform.mjs" "$HOME\vibe-learning\platform.mjs" -Force
   ```

2. **建 DSH 的 `vibe` profile**：把 `setup/dsh-profile-vibe/` 复制到 `$DSH_HOME/profiles/vibe/`（Windows 默认 `%USERPROFILE%\.dsh\profiles\vibe`）。

   ```powershell
   New-Item -ItemType Directory -Force "$HOME\.dsh\profiles\vibe" | Out-Null
   Copy-Item ".\setup\dsh-profile-vibe\*" "$HOME\.dsh\profiles\vibe\" -Force
   ```

   冒烟测试（应输出 `"text":"OK"` 一类的事件）：

   ```powershell
   dsh --profile vibe --json "只回复：OK"
   ```

   该 profile 会恢复 DSH 已保存的登录凭据（headless 默认关闭），并关掉 shell、子 agent、工作流等工具，只保留读文件/搜文件/联网与写项目文件。

3. **安装 skill**：把 `SKILL.md` 和 `scripts/` 复制到 `$DSH_HOME/skills/vibe-learning/`：

   ```powershell
   New-Item -ItemType Directory -Force "$HOME\.dsh\skills\vibe-learning" | Out-Null
   Copy-Item ".\SKILL.md" "$HOME\.dsh\skills\vibe-learning\" -Force
   Copy-Item ".\scripts" "$HOME\.dsh\skills\vibe-learning\scripts" -Recurse -Force
   ```

4. **设置环境变量**（可选；不设时默认按 `~/.claude/skills/vibe-learning` 或 `~/vibe-learning` 找程序）：

   ```powershell
   $env:VIBE_LEARNING_DIR = "$HOME\vibe-learning"
   ```

   数据目录默认 `~/.vibe-learning`（`VIBE_LEARNING_HOME` 可改），端口默认 `4178`（`VIBE_LEARNING_PORT` 可改）。

## 使用

在 DSH 输入：

```
/vibe-learning 把 C:\path\to\资料.pdf 做成可交互学习项目
```

或自然语言（“把这份资料做成可交互学习项目”）由模型自动加载。

完成后 skill 会自动执行 `node $VIBE_DIR/serve.mjs <slug>`，在默认浏览器打开 `http://127.0.0.1:4178/<slug>/`。

手动启动/打开：

```powershell
node "$env:VIBE_LEARNING_DIR\serve.mjs"          # 打开首页
node "$env:VIBE_LEARNING_DIR\serve.mjs" <slug>   # 打开某个项目
node "$env:VIBE_LEARNING_DIR\serve.mjs" stop     # 关掉服务
```

## 数据与隐私

- 学习项目保存在本机数据目录（默认 `~/.vibe-learning/<slug>/`），包含 `topic.json`、`data/qa/*.json`（问答与 SVG）、`files/`。不会上传到本仓库。
- 题目里的模型调用使用你自己 DSH 的登录与额度；每个页面提问是一个独立的 headless 会话，与本 skill 所在的会话上下文无关。
- 页面通过 `answer-spec.md` 约定的 JSON 行输出；`serve.mjs` 解析 `dsh --json` 的 `text` / `tool_call` / `final` / `error` 事件。

## 已知限制

- `dsh --json` 只在整条 assistant 消息提交后输出 `text`，没有 token 级增量，所以页面是“整段到齐后一次出图”，不是逐字流式。
- DSH 的沙箱是工作区可写（workspace-write），AI 可写项目目录内任意位置，而不是只写 `files/`。
- 每次生成约 1.5–3 分钟（读扫描图片更慢）；建议在项目里给一份文字版资料源。

## 许可

本项目沿用原作 [Tasihi89/vibe-learning](https://github.com/Tasihi89/vibe-learning) 的 MIT License（见 `LICENSE`，Copyright (c) 2026 Tasihi89）。`setup/vibe-learning/` 中的 `serve.mjs`、`platform.mjs` 是原作的修改版（DSH 后端适配），版权归原作者；其余为本仓库新增内容，同样以 MIT 许可发布。
