// blender/props.py 를 창 없이 실행해 public/models/props.glb 를 만든다
import { spawnSync } from 'node:child_process'; import path from 'node:path';
const r = spawnSync(process.env.BLENDER_PATH ?? 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe', ['--background', '--factory-startup', '--python-exit-code', '1', '--python', process.argv[2] ?? 'blender/props.py'], { cwd: path.resolve(import.meta.dirname, '..'), stdio: 'inherit' }); process.exitCode = r.status ?? 1;
