#!/usr/bin/env node
// 创建 Vibe Learning 一键启动/关闭脚本：
//   启动 = 启动服务（没跑时）+ 打开学习主页 http://127.0.0.1:<port>/
//   关闭 = 停止服务
// 用法：
//   node "<skill目录>/scripts/make-launcher.mjs"            创建（Windows 在桌面放 .lnk）
//   node "<skill目录>/scripts/make-launcher.mjs" --decline  只记录“问过了，用户不要”
//   node "<skill目录>/scripts/make-launcher.mjs" --status   查看记录
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const skillDir = path.dirname(scriptsDir);
const appDir = process.env.VIBE_LEARNING_DIR || path.join(skillDir, 'app');
const dataHome = process.env.VIBE_LEARNING_HOME || path.join(os.homedir(), '.vibe-learning');
const port = process.env.VIBE_LEARNING_PORT || '4178';
const stateFile = path.join(dataHome, 'launcher.json');
const flags = new Set(process.argv.slice(2));

const readState = () => { try { return JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { return {}; } };
const writeState = (o) => { fs.mkdirSync(dataHome, { recursive: true }); fs.writeFileSync(stateFile, JSON.stringify(o, null, 2) + '\n'); };

if (flags.has('--status')) { console.log(JSON.stringify(readState(), null, 2)); process.exit(0); }
if (flags.has('--decline')) {
  writeState({ ...readState(), asked: true, created: false, declined: true, askedAt: new Date().toISOString() });
  console.log('已记录：询问过，不要一键脚本。' + stateFile);
  process.exit(0);
}

const serve = path.join(appDir, 'serve.mjs');
if (!fs.existsSync(serve)) { console.error('找不到 Vibe Learning 程序：' + serve); process.exit(1); }
const node = process.execPath;
const url = `http://127.0.0.1:${port}/`;
const state = readState();
const files = {};

function makeLnk(link, argsLine, desc) {
  const q = (s) => String(s).replace(/'/g, "''");
  const ps = [
    "$ErrorActionPreference='Stop'",
    "$w = New-Object -ComObject WScript.Shell",
    `$s = $w.CreateShortcut('${q(link)}')`,
    `$s.TargetPath = '${q(node)}'`,
    `$s.Arguments = '${q(argsLine)}'`,
    `$s.WorkingDirectory = '${q(skillDir)}'`,
    `$s.IconLocation = '${q(node)},0'`,
    `$s.Description = '${q(desc)}'`,
    '$s.Save()',
  ].join('; ');
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')], { windowsHide: true, stdio: 'ignore' });
}

function writeUnixScript(file, stop) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const line = `exec ${JSON.stringify(node)} ${JSON.stringify(serve)}${stop ? ' stop' : ''}\n`;
  fs.writeFileSync(file, '#!/bin/sh\n' + line);
  fs.chmodSync(file, 0o755);
}

if (process.platform === 'win32') {
  let desktop = process.env.VIBE_LEARNING_LAUNCHER_DIR || path.join(os.homedir(), 'Desktop');
  if (!process.env.VIBE_LEARNING_LAUNCHER_DIR) {
    try { desktop = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "[Environment]::GetFolderPath('Desktop')"], { encoding: 'utf8', windowsHide: true }).trim() || desktop; } catch { /* 用默认 */ }
  }
  try {
    fs.mkdirSync(desktop, { recursive: true });
    const start = path.join(desktop, 'Vibe Learning 启动.lnk');
    const stop = path.join(desktop, 'Vibe Learning 停止.lnk');
    makeLnk(start, `"${serve}"`, 'Vibe Learning：启动服务并打开学习主页');
    makeLnk(stop, `"${serve}" stop`, 'Vibe Learning：停止服务');
    files.start = start; files.stop = stop;
  } catch (e) {
    // 没有 PowerShell / COM 时退回到 .cmd（放数据目录）
    const dir = path.join(dataHome, 'launchers');
    fs.mkdirSync(dir, { recursive: true });
    const bat = (name, tail) => {
      const p = path.join(dir, name);
      fs.writeFileSync(p, `@echo off\r\nchcp 65001 >nul\r\n"${node}" "${serve}"${tail}\r\n`);
      return p;
    };
    files.start = bat('vibe-learning-start.cmd', '');
    files.stop = bat('vibe-learning-stop.cmd', ' stop');
    console.log('桌面快捷方式创建失败，已改放到数据目录：' + dir + '（' + e.message + '）');
  }
} else {
  const desktop = path.join(os.homedir(), 'Desktop');
  const dir = process.env.VIBE_LEARNING_LAUNCHER_DIR || (fs.existsSync(desktop) ? desktop : path.join(dataHome, 'launchers'));
  const start = path.join(dir, 'Vibe Learning 启动.command');
  const stop = path.join(dir, 'Vibe Learning 停止.command');
  writeUnixScript(start, false);
  writeUnixScript(stop, true);
  files.start = start; files.stop = stop;
}

writeState({ ...state, asked: true, created: true, declined: false, createdAt: new Date().toISOString(), platform: process.platform, node, appDir, url, files });
console.log('已创建一键脚本：');
console.log('  启动：' + files.start);
console.log('  停止：' + files.stop);
console.log('  启动后打开：' + url);
console.log('  记录：' + stateFile);
