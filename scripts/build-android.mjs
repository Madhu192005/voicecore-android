import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const win = process.platform === 'win32';
function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell: win });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run(win ? 'npm.cmd' : 'npm', ['run', 'android:sync'], root);
run(win ? 'gradlew.bat' : './gradlew', ['assembleDebug'], join(root, 'android'));
console.log(join(root, 'android/app/build/outputs/apk/debug/app-debug.apk'));
