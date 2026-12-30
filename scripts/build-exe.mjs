// src/app.ts → dist/skipper-cuk.exe (Node SEA). Windows에서 `npm run build:exe`.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import * as ResEdit from 'resedit';

fs.mkdirSync('dist', { recursive: true });

// playwright-core는 package.json·browsers.json을 실행 중에 디스크에서 읽는데 exe에는 그 파일이 없다.
// 두 줄만 정적 require로 바꿔 함께 묶는다. playwright 버전이 바뀌어 문구가 달라지면 빌드가 실패한다.
const inlinePlaywrightJson = {
  name: 'inline-playwright-json',
  setup(b) {
    b.onLoad({ filter: /playwright-core[\\/]lib[\\/]coreBundle\.js$/ }, ({ path }) => {
      let contents = fs.readFileSync(path, 'utf8');
      for (const file of ['package.json', 'browsers.json']) {
        const pattern = new RegExp(`require\\(import_path\\d+\\.default\\.join\\(packageRoot, "${file.replace('.', '\\.')}"\\)\\)`, 'g');
        if (!pattern.test(contents)) throw new Error(`playwright-core에서 ${file} 읽는 코드를 찾지 못했습니다`);
        contents = contents.replace(pattern, `require("../${file}")`);
      }
      return { contents, loader: 'js' };
    });
  },
};

await build({
  entryPoints: ['src/app.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: 'dist/app.cjs',
  // playwright-core 안의 선택 의존성. 쓰지 않는 경로라 묶지 않는다.
  external: ['chromium-bidi/*'],
  plugins: [inlinePlaywrightJson],
  logLevel: 'warning',
});

fs.writeFileSync(
  'dist/sea.json',
  JSON.stringify({ main: 'dist/app.cjs', output: 'dist/sea.blob', disableExperimentalSEAWarning: true }),
);
execFileSync(process.execPath, ['--experimental-sea-config', 'dist/sea.json'], { stdio: 'inherit' });

const exe = 'dist/skipper-cuk.exe';
fs.copyFileSync(process.execPath, exe);

// node.exe의 아이콘과 실행 방식을 바꾼다. 리소스 수정은 blob 주입 전에 해야 한다.
const binary = ResEdit.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
const resources = ResEdit.NtExecutableResource.from(binary);
const icons = ResEdit.Data.IconFile.from(fs.readFileSync('assets/icon.ico')).icons.map((i) => i.data);
for (const group of ResEdit.Resource.IconGroupEntry.fromEntries(resources.entries)) {
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(resources.entries, group.id, group.lang, icons);
}
resources.outputResource(binary);
binary.newHeader.optionalHeader.subsystem = 2; // Windows GUI: 더블클릭해도 콘솔창이 뜨지 않는다.
fs.writeFileSync(exe, Buffer.from(binary.generate()));
execFileSync(
  process.execPath,
  [
    'node_modules/postject/dist/cli.js',
    exe,
    'NODE_SEA_BLOB',
    'dist/sea.blob',
    '--sentinel-fuse',
    'NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2',
  ],
  { stdio: 'inherit' },
);
console.log(`완성: ${exe} (${Math.round(fs.statSync(exe).size / 1e6)}MB)`);
