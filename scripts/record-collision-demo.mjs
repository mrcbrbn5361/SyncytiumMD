#!/usr/bin/env node
/**
 * "Collision demo" — records the failure mode the feature tour hides: two
 * agents reaching for the same workspace at the same time.
 *
 * Every terminal line comes from the real CLI, and every step asserts its exit
 * code, so a regression in the lease turns into a thrown error instead of a
 * quietly nicer-looking GIF. The italic `#` captions are the only authored
 * text. Same rendering path as record-demo.mjs (real ANSI stream replayed
 * through a terminal-styled page, screenshotted by headless Chromium).
 *
 * Usage:  node scripts/record-collision-demo.mjs [--out docs/assets]
 * Deps:   playwright-core + ansi_up (devDependencies), ffmpeg on PATH
 *         (or FFMPEG=/abs/path). Chromium is located in PLAYWRIGHT_BROWSERS_PATH.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import fssync from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { AnsiUp } from 'ansi_up';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const CLI = path.join(ROOT, 'dist', 'cli', 'index.js');
const outIdx = process.argv.indexOf('--out');
const OUT = path.resolve(ROOT, outIdx > -1 ? process.argv[outIdx + 1] : 'docs/assets');
const PROMPT = 'acme-dashboard $';

function isFile(p) { try { return fssync.statSync(p).isFile(); } catch { return false; } }

function findChromium() {
  const roots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    path.join(os.homedir(), '.cache', 'ms-playwright'),
    'D:\\xdg\\cache\\ms-playwright'
  ].filter(Boolean);
  for (const root of roots) {
    if (!fssync.existsSync(root)) continue;
    const versions = fssync.readdirSync(root).filter(d => /^chromium-\d+$/.test(d)).sort().reverse();
    for (const v of versions) {
      for (const rel of ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe', 'chrome-linux/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']) {
        const p = path.join(root, v, rel);
        if (isFile(p)) return p;
      }
    }
  }
  throw new Error('Chromium not found. Set PLAYWRIGHT_BROWSERS_PATH.');
}

function which(cmd) { return process.env.FFMPEG || cmd; }

async function runCli(args, cwd) {
  return new Promise(resolve => {
    const child = spawn(process.execPath, [CLI, ...args], {
      cwd,
      env: { ...process.env, FORCE_COLOR: '1', NO_COLOR: '' },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let out = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { out += d; });
    child.on('close', code => resolve({ out, code }));
  });
}

const ANSI_RE = /\u001b\[[0-9;]*m/g;

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  const workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'syncytium-collide-'));
  await fs.writeFile(path.join(workspace, 'package.json'), JSON.stringify({ name: 'acme-dashboard', version: '1.0.0', type: 'module' }));
  await fs.mkdir(path.join(workspace, 'src'));
  await fs.writeFile(path.join(workspace, 'src', 'auth.ts'), 'export const login = () => {};\n');

  const steps = [];
  const record = async (args, expectCode = 0, result) => {
    const { out, code } = result ?? await runCli(args, workspace);
    if (code !== expectCode) {
      throw new Error(`step "syncytium ${args.join(' ')}" exited ${code}, expected ${expectCode}\n${out.replace(ANSI_RE, '')}`);
    }
    const command = args.map(arg => /\s/.test(arg) ? JSON.stringify(arg) : arg).join(' ');
    steps.push({ kind: 'cmd', cmd: `syncytium ${command}`, ansi: out, code });
  };
  const caption = (text) => steps.push({ kind: 'cap', text });

  const init = await runCli(['init', 'acme-dashboard', '--template', 'typescript'], workspace);
  if (init.code !== 0) throw new Error(init.out.replace(ANSI_RE, ''));
  const configPath = path.join(workspace, '.syncytium', 'syncytium.config.json');
  const config = JSON.parse(await fs.readFile(configPath, 'utf8'));
  config.options.enforceLock = true;
  await fs.writeFile(configPath, JSON.stringify(config, null, 2) + '\n');

  const agents = ['Codex', 'Claude Code'];
  const claims = agents.map(agent => ['lock', 'acquire', '--agent', agent, '--goal', 'Update login form']);
  const claimsResult = await Promise.all(claims.map(args => runCli(args, workspace)));
  const winnerIndex = claimsResult.findIndex(result => result.code === 0);
  if (winnerIndex === -1 || claimsResult.filter(result => result.code === 0).length !== 1) {
    throw new Error('Exactly one concurrent lock request must succeed.');
  }
  const otherIndex = 1 - winnerIndex;
  const winner = agents[winnerIndex];
  const next = agents[otherIndex];

  caption('two agents request one workspace lease at the same time');
  await record(claims[winnerIndex], 0, claimsResult[winnerIndex]);
  await record(claims[otherIndex], 1, claimsResult[otherIndex]);
  caption('the lease owner passes the baton with enforceLock enabled');
  await record(['handoff', '--from', winner, '--to', next, '-s', 'ready_for_review',
    '-g', 'Review login form', '-d', 'Keyboard navigation wired', '-t', 'Review form validation']);
  const bridge = await fs.readFile(path.join(workspace, 'AGENTS.md'), 'utf8');
  if (!bridge.includes('Review login form') || !bridge.includes(next)) {
    throw new Error('The handoff must reach the generated AGENTS.md.');
  }
  await record(['lock', 'release', '--agent', winner]);
  caption('the next agent takes the lease and receives the current goal');
  await record(['lock', 'acquire', '--agent', next, '--goal', 'Review form validation']);

  const browser = await chromium.launch({
    executablePath: findChromium(),
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 980, height: 560 }, deviceScaleFactor: 2 });
  const ansiUp = new AnsiUp();
  ansiUp.url_allowlist = [];
  const frameDir = await fs.mkdtemp(path.join(os.tmpdir(), 'syncytium-cframes-'));

  const terminalHtml = (body) => `<!doctype html><meta charset="utf-8"><style>
    html,body{margin:0;background:#0d1117}
    .win{margin:20px;width:940px;border-radius:10px;overflow:hidden;box-shadow:0 16px 48px rgba(0,0,0,.55);
      font:14px/1.5 "Cascadia Code","SF Mono",Consolas,monospace;background:#0b0f14;color:#e6edf3}
    .bar{display:flex;gap:7px;align-items:center;padding:10px 14px;background:#161b22}
    .dot{width:12px;height:12px;border-radius:50%}
    .title{margin-left:8px;color:#8b949e;font-size:12px}
    pre{margin:0;padding:16px 18px;height:452px;overflow:hidden;white-space:pre-wrap;word-break:break-word;
      display:flex;flex-direction:column;justify-content:flex-end}
    .ps{color:#3fb950}.cmd{color:#e6edf3;font-weight:600}
    .cap{color:#d29922;font-style:italic}.dim{color:#8b949e}
    .cur{background:#e6edf3;color:#0b0f14}
  </style><div class="win"><div class="bar">
    <div class="dot" style="background:#ff5f57"></div><div class="dot" style="background:#febc2e"></div>
    <div class="dot" style="background:#28c840"></div><div class="title">syncytium — acme-dashboard</div>
  </div><pre>${body}</pre></div>`;

  let frameIndex = 0;
  const held = [];
  const shot = async (body) => {
    const f = path.join(frameDir, `f${String(frameIndex++).padStart(3, '0')}.png`);
    await page.setContent(terminalHtml(body), { waitUntil: 'load' });
    await page.screenshot({ path: f });
  };
  const push = async (extra = '') => { await shot(held.join('') + extra); };

  for (const step of steps) {
    if (step.kind === 'cap') {
      const line = `<span class="cap"># ${step.text}</span>\n`;
      await push(line + '<span class="cur">█</span>');
      await push(line);
      held.push(line + '\n');
      continue;
    }
    const cmdLine = `<span class="ps">${PROMPT}</span> <span class="cmd">${step.cmd}</span>\n`;
    const shown = ansiUp.ansi_to_html(step.ansi);
    const lines = shown.split('\n');
    await push(cmdLine + '<span class="cur">█</span>');
    await push(cmdLine);
    for (let i = 0; i < lines.length; i += 3) {
      const partial = lines.slice(0, i + 3).join('\n');
      const tail = i + 3 < lines.length ? '<span class="cur">█</span>' : '';
      await push(cmdLine + partial + tail);
    }
    const exitNote = step.code !== 0 ? `<span class="dim">exit ${step.code}</span>\n\n` : '\n';
    held.push(cmdLine + shown.replace(/\n$/, '') + '\n' + exitNote);
    for (let i = 0; i < 3; i++) await push();
  }
  for (let i = 0; i < 7; i++) await push();
  await browser.close();

  const ffmpeg = which('ffmpeg');
  if (spawnSync(ffmpeg, ['-hide_banner', '-version']).status !== 0) {
    throw new Error('ffmpeg not found on PATH (or set FFMPEG=/abs/path).');
  }
  const run = (args) => {
    const r = spawnSync(ffmpeg, args, { encoding: 'utf-8' });
    if (r.status !== 0) throw new Error(`ffmpeg failed: ${args.join(' ')}\n${(r.stderr || r.stdout || '').split(/\r?\n/).slice(-12).join('\n')}`);
  };
  const palette = path.join(frameDir, 'p.png');
  run(['-y', '-framerate', '5', '-i', path.join(frameDir, 'f%03d.png'), '-vf', 'palettegen=max_colors=160:stats_mode=diff', '-frames:v', '1', '-update', '1', palette]);
  run(['-y', '-framerate', '5', '-i', path.join(frameDir, 'f%03d.png'), '-i', palette,
    '-filter_complex', '[0:v]scale=620:-1:flags=lanczos[s];[s][1:v]paletteuse=dither=bayer:bayer_scale=4',
    '-loop', '0', path.join(OUT, 'collision.gif')]);

  const hero = path.join(OUT, 'collision-hero.png');
  const b3 = await chromium.launch({ executablePath: findChromium() });
  const p3 = await b3.newPage({ viewport: { width: 980, height: 560 }, deviceScaleFactor: 2 });
  await p3.setContent(terminalHtml(held.join('')), { waitUntil: 'load' });
  await p3.screenshot({ path: hero });
  await b3.close();

  await fs.rm(workspace, { recursive: true, force: true });
  await fs.rm(frameDir, { recursive: true, force: true });
  console.log('wrote:', path.join(OUT, 'collision.gif'), '+', hero);
}

main().catch(err => { console.error(err); process.exit(1); });
