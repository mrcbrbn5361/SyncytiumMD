import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const run = promisify(execFile);
const repo = fileURLToPath(new URL('..', import.meta.url));
const npmCli = process.env.npm_execpath;
assert.ok(npmCli, 'Run npm run smoke:package after building SyncytiumMD.');

async function npm(args, cwd) {
  const { stdout } = await run(process.execPath, [npmCli, ...args], {
    cwd,
    timeout: 180_000,
    windowsHide: true
  });
  return stdout;
}

async function checkMcp(project, installedPackage, manifest) {
  const client = new Client({ name: 'syncytium-package-smoke', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [path.join(installedPackage, manifest.bin['syncytium-mcp'])],
    cwd: project,
    stderr: 'inherit'
  });
  try {
    await client.connect(transport, { timeout: 15_000 });
    assert.equal(client.getServerVersion()?.version, manifest.version);
    const { tools } = await client.listTools(undefined, { timeout: 15_000 });
    assert.ok(tools.some(tool => tool.name === 'syncytium_sync'), 'MCP sync tool was not advertised');
  } finally {
    await client.close();
  }
}

const project = await mkdtemp(path.join(os.tmpdir(), 'syncytium-package-smoke-'));
try {
  const [packed] = JSON.parse(
    await npm(['pack', '--ignore-scripts', '--json', '--pack-destination', project], repo)
  );
  await writeFile(path.join(project, 'package.json'), JSON.stringify({
    name: 'syncytium-package-smoke',
    private: true,
    scripts: { cli: 'syncytium', alias: 'syncytium-md' }
  }));
  // Use npm's installer and normal bin shims so a local build or global CLI
  // cannot silently stand in for the package a user would install.
  await npm([
    'install', '--prefer-offline', '--omit=dev', '--no-save', '--ignore-scripts',
    '--no-audit', '--no-fund', '--bin-links', path.join(project, packed.filename)
  ], project);

  const installedPackage = path.join(project, 'node_modules', packed.name);
  const manifest = JSON.parse(await readFile(path.join(installedPackage, 'package.json'), 'utf8'));
  assert.equal(manifest.version, packed.version);
  const binExtension = process.platform === 'win32' ? '.cmd' : '';
  for (const bin of ['syncytium', 'syncytium-md', 'syncytium-mcp']) {
    await access(path.join(project, 'node_modules', '.bin', bin + binExtension));
  }

  const cli = (script, ...args) => npm(['run', '--silent', script, '--', ...args], project);
  assert.equal((await cli('alias', '--version')).trim(), packed.version);
  const init = JSON.parse(await cli('cli', 'init', 'Package smoke', '--template', 'generic', '--json'));
  assert.equal(init.ok, true);
  assert.equal(init.version, packed.version);
  const sync = JSON.parse(await cli('cli', 'sync', '--json'));
  assert.ok(sync.paths.includes('AGENTS.md'), 'Packaged CLI did not generate AGENTS.md');
  await access(path.join(project, 'AGENTS.md'));
  assert.equal(JSON.parse(await cli('cli', 'diff', '--check', '--json')).hasDrift, false);

  await checkMcp(project, installedPackage, manifest);
  console.log(`Verified ${packed.name}@${packed.version} from the tarball: CLI, bridge sync and MCP stdio.`);
} finally {
  await rm(project, { recursive: true, force: true, maxRetries: 3 });
}
