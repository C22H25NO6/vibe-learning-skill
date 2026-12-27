// 系统差异集中在这里；提示词始终走 stdin，不拼进 shell 命令。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, execFileSync, spawn } from 'node:child_process';

export function claudeCommand(env = process.env) {
  const win = process.platform === 'win32';
  const override = env.VIBE_LEARNING_CLAUDE;
  const dirs = (env.PATH || env.Path || '').split(path.delimiter);
  const candidates = override ? [override] : dirs.flatMap(d => win
    ? [path.join(d, 'claude.exe'), path.join(d, 'claude.cmd')]
    : [path.join(d, 'claude')]);
  if (!override && win) candidates.push(path.join(os.homedir(), '.local', 'bin', 'claude.exe'));
  for (const file of candidates) {
    try { if (!fs.statSync(file).isFile()) continue; } catch { continue; }
    if (win && /\.(cmd|bat)$/i.test(file)) {
      // npm 的 Windows shim 不能直接 execFile，也不把带引号的参数交给 cmd.exe。
      const cli = path.join(path.dirname(file), 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js');
      if (fs.existsSync(cli)) return { file: process.execPath, args: [cli] };
      continue;
    }
    return { file, args: [] };
  }
  const e = new Error('找不到可运行的 Claude Code。请安装原生版，或用 VIBE_LEARNING_CLAUDE 指定 claude.exe 的完整路径。');
  e.code = 'ENOENT';
  throw e;
}

export function spawnClaude(args, options = {}) {
  const command = claudeCommand(options.env);
  return spawn(command.file, [...command.args, ...args], { ...options, windowsHide: true });
}

export function dshCommand(env = process.env) {
  const win = process.platform === 'win32';
  const override = env.VIBE_LEARNING_DSH;
  const candidates = [];
  if (override) candidates.push(override);
  const dirs = (env.PATH || env.Path || '').split(path.delimiter).filter(Boolean);
  if (win) {
    for (const d of dirs) candidates.push(path.join(d, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'));
    candidates.push(path.join(env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'npm', 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'));
  } else {
    for (const d of dirs) {
      candidates.push(path.join(d, 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'));
      candidates.push(path.resolve(d, '..', 'lib', 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'));
    }
    candidates.push('/usr/local/lib/node_modules/@deepseek-ai/dsh/lib/bin.js');
    candidates.push(path.join(os.homedir(), '.npm-global', 'lib', 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js'));
  }
  for (const f of candidates) {
    try { if (!f || !fs.statSync(f).isFile()) continue; } catch { continue; }
    if (/\.js$/i.test(f)) return { file: process.execPath, args: [f] };
    if (win && /\.(cmd|bat)$/i.test(f)) {
      const cli = path.join(path.dirname(f), 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js');
      if (fs.existsSync(cli)) return { file: process.execPath, args: [cli] };
      continue;
    }
    if (!win) return { file: f, args: [] };
  }
  const e = new Error('找不到可运行的 DSH。请安装 @deepseek-ai/dsh，或用 VIBE_LEARNING_DSH 指定 dsh 的 bin.js。');
  e.code = 'ENOENT';
  throw e;
}

export function spawnDsh(args, options = {}) {
  const command = dshCommand(options.env);
  return spawn(command.file, [...command.args, ...args], { ...options, windowsHide: true });
}

// 从 DSH 会话里启动时，别让子进程以为自己在嵌套会话里
export function dshEnvironment(base = process.env) {
  const env = { ...base };
  for (const k of ['DSH_PROFILE', 'DSH_PROFILE_DIR', 'DSH_SESSION_ID', 'DSH_WEB_URL', 'DSH_NODE_EXECUTABLE', 'DSH_INSTALL_DIR', 'DSH_SHELL']) delete env[k];
  return env;
}

export function claudeSync(args, options = {}) {
  const command = claudeCommand(options.env);
  return execFileSync(command.file, [...command.args, ...args], { windowsHide: true, ...options });
}

const isolationCache = new Map();
export function claudeEnvironment(base = process.env) {
  const env = { ...base };
  // 隔离个人指令的同时保留原有连接配置；凭据只留在内存，不写入项目或启动入口。
  const dir = base.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  let configured;
  try { configured = JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8').replace(/^\uFEFF/, '')).env; } catch { return env; }
  const connectionKeys = ['ANTHROPIC_API_KEY', 'ANTHROPIC_AUTH_TOKEN', 'ANTHROPIC_BASE_URL', 'ANTHROPIC_MODEL', 'ANTHROPIC_DEFAULT_HAIKU_MODEL', 'ANTHROPIC_DEFAULT_OPUS_MODEL', 'ANTHROPIC_DEFAULT_SONNET_MODEL', 'CLAUDE_CODE_OAUTH_TOKEN', 'CLAUDE_CODE_GIT_BASH_PATH', 'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'NO_PROXY'];
  for (const key of connectionKeys) {
    if (env[key] === undefined && typeof configured?.[key] === 'string') env[key] = configured[key];
  }
  return env;
}

export function claudeIsolationArgs(env = process.env) {
  const command = claudeCommand(env);
  const key = JSON.stringify(command);
  if (isolationCache.has(key)) return isolationCache.get(key);
  const help = claudeSync(['--help'], { env, encoding:'utf8', timeout:15000 });
  let args;
  if (help.includes('--safe-mode')) args = ['--safe-mode'];
  else {
    for (const flag of ['--setting-sources', '--disable-slash-commands', '--settings']) {
      if (!help.includes(flag)) throw new Error('Claude Code 版本过旧，请更新后重试（缺少 ' + flag + '）。');
    }
    args = ['--setting-sources', '', '--disable-slash-commands', '--settings', JSON.stringify({disableAllHooks:true, autoMemoryEnabled:false, claudeMdExcludes:['**']})];
  }
  isolationCache.set(key, args);
  return args;
}

export function openBrowser(url) {
  if (process.env.VIBE_LEARNING_NO_OPEN) return;
  if (process.platform === 'win32') {
    // 只接受本机学习页；用 EncodedCommand 传入，避开 cmd 的 &、% 等展开规则。
    const u = new URL(url);
    if (u.protocol !== 'http:' || u.hostname !== '127.0.0.1') throw new Error('只打开本机学习页');
    const command = 'Start-Process -FilePath ' + "'" + url.replaceAll("'", "''") + "'";
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', Buffer.from(command, 'utf16le').toString('base64')], { windowsHide: true }, e => { if (e) console.error('请手动打开：' + url); });
  } else {
    execFile(process.platform === 'darwin' ? 'open' : 'xdg-open', [url], e => { if (e) console.error('请手动打开：' + url); });
  }
}

export function findBrowser() {
  return [process.env.CHROME,
    ...[process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).flatMap(d => [path.join(d, 'Google', 'Chrome', 'Application', 'chrome.exe'), path.join(d, 'Microsoft', 'Edge', 'Application', 'msedge.exe')]),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/usr/bin/google-chrome', '/usr/bin/chromium',
  ].filter(Boolean).find(f => fs.existsSync(f));
}
