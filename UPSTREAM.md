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
