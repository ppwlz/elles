const { spawn } = require('child_process');
const path = require('path');

const root = path.resolve(__dirname);
const client = path.join(root, 'client');

function start(name, cmd, args, cwd) {
  const p = spawn(cmd, args, {
    cwd,
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  p.unref();
  p.stdout.on('data', d => console.log(`[${name}] ${d.toString().trim()}`));
  p.stderr.on('data', d => console.log(`[${name}] ${d.toString().trim()}`));
  return p;
}

console.log('Starting ELLES servers...\n');

start('backend', 'node', [path.join(root, 'server-v2.js')], root);
setTimeout(() => {
  start('client', 'npx', ['vite', '--host'], client);
  console.log('\n✅ Servers starting...');
  console.log('   Client: http://localhost:5173');
  console.log('   Close this window to stop.\n');
}, 2000);

process.stdin.resume();
