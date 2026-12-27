#!/usr/bin/env node
// 首次使用（或更新后）运行一次：准备 DSH 的 vibe profile，并检查能否找到 DSH 命令。
// 用法：node "<skill目录>/setup/setup.mjs"
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dshCommand } from '../app/platform.mjs';

const setupDir = path.dirname(fileURLToPath(import.meta.url));
const skillDir = path.dirname(setupDir);
const dshHome = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
const src = path.join(setupDir, 'dsh-profile-vibe');
const dst = path.join(dshHome, 'profiles', 'vibe');

fs.mkdirSync(dst, { recursive: true });
for (const name of fs.readdirSync(src)) {
  fs.copyFileSync(path.join(src, name), path.join(dst, name));
}
console.log('已准备 DSH profile：' + dst);

try {
  const c = dshCommand(process.env);
  console.log('DSH 可执行：' + (c.file + ' ' + c.args.join(' ')).trim());
} catch (e) {
  console.log('⚠ ' + e.message);
}

const app = path.join(skillDir, 'app', 'serve.mjs');
if (!fs.existsSync(app)) console.log('⚠ 缺少 app/serve.mjs：' + app);
else console.log('Vibe Learning 程序：' + app);
