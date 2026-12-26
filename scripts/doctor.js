#!/usr/bin/env node
import net from 'node:net';
import { execFileSync } from 'node:child_process';

function checkCommand(cmd, args) {
  try {
    const out = execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    return { ok: true, out: out.split('\n')[0] };
  } catch (err) {
    return { ok: false, out: err.message };
  }
}

function checkPortFree(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const s = net.createServer();
    s.once('error', (err) => resolve({ port, free: false, code: err.code }));
    s.once('listening', () => s.close(() => resolve({ port, free: true })));
    s.listen(port, host);
  });
}

async function main() {
  console.log('=== NULLLAB Doctor ===\n');
  const major = parseInt(process.versions.node.split('.')[0], 10);
  console.log(`[Node] ${process.version} (${major >= 20 ? 'OK' : 'NEEDS >=20'})`);

  const docker = checkCommand('docker', ['--version']);
  console.log(`[Docker] ${docker.ok ? docker.out : 'NOT FOUND (required only for Docker mode)'}`);

  const compose = checkCommand('docker', ['compose', 'version']);
  console.log(`[Compose] ${compose.ok ? compose.out : 'NOT FOUND'}`);

  console.log('\n[Ports on 127.0.0.1]');
  for (const port of [4000, 5173, 5100]) {
    const res = await checkPortFree(port);
    console.log(res.free ? `  ✓ ${port} — free` : `  ! ${port} — in use (${res.code})`);
  }
  console.log('\nRun "npm run dev" for local mode or "docker compose up --build" for Docker mode.');
}

main().catch((err) => {
  console.error('[doctor] error:', err.message);
  process.exit(1);
});
