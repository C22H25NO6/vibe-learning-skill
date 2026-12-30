# 更新日志

按日期记录对外的改动；对应提交见每条末尾的短哈希。

## 2026-12-30

### 文档

- `UPSTREAM.md` 增补「与原作的功能差异与优化」对照表（后端、依赖、平台、工具权限、会话、预生成、一键脚本、文案等）及仍存在的限制。
## 2026-12-28

### 新增

- 首次制作项目时询问一次是否创建桌面一键启动/关闭脚本；在数据目录记录选择（`launcher.json`），之后不再重复询问；新增 `scripts/make-launcher.mjs`（`--decline` / `--status`）。启动脚本 = 启动服务并打开学习主页，停止脚本 = 关闭服务。`7d34c8f`
- 关闭 `vibe` profile 的会话落盘（`session-persistence-jsonl`、`session-query-sqlite`、`session-projection-cache`），避免每次页面提问在 DSH 里多出“未分组”对话。`306cb35`

### 变更

- skill 交付要求：每次附上项目地址与启动/关闭方法；一键脚本只在首次询问，不再每个项目都问。`9d97355`
- 新增本 `CHANGELOG.md`。

## 2026-12-27

### 新增

- skill 自带完整 Vibe Learning 程序（`app/`，含 `vendor/` 前端库）和 DSH `vibe` profile 模板；`setup/setup.mjs` 一步准备 profile 并检查 DSH 命令，不再需要单独克隆 Vibe Learning。`0f1d833`
- 支持只装了 DSH 桌面版的机器：自动查找 `%LOCALAPPDATA%\Programs\DeepSeek Harness\resources\runtime\cli\bin\dsh.cmd` 等桌面版路径，支持 `DSH_INSTALL_DIR` / `DSH_NODE_EXECUTABLE` 环境提示，`.cmd` shim 解析与 `cmd.exe` 兜底。`0f1d833`
- 打开浏览器增加 `cmd start` / `explorer` 兜底。`0f1d833`
- 新增 `UPSTREAM.md`（与原作和 Windows 分支的对比记录）、`app/docs/design.md`、`app/docs/learning-science.md`；README 归属改为原作 + Windows 适配分支。`42f9ef4`

### 变更

- `serve.mjs`、`platform.mjs` 加入 DSH 后端（默认 `dsh --profile vibe --json`，`VIBE_LEARNING_AGENT=claude` 可退回原后端），页面文案与错误提示从 Claude 改为 DeepSeek/DSH。`0f5b851`、`2a07528`
- 初始 skill 发布：`SKILL.md`、预生成问答脚本、`README.md`、MIT 许可（沿用原作版权声明）。`0f5b851`
