const { spawnSync } = require('node:child_process');
const { dirname, join } = require('node:path');

// Run npx via Node so arguments are passed directly on Windows as well.
const npx = join(dirname(process.env.npm_execpath), 'npx-cli.js');
const args = ['eas-cli@latest', 'build', '--platform', 'android', '--profile', 'production'];
const result = spawnSync(process.execPath, [npx, ...args, ...process.argv.slice(2)], { stdio: 'inherit' });

if (result.error) console.error(result.error.message);
process.exitCode = result.status ?? 1;
