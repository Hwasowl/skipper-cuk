import fs from 'node:fs';
import path from 'node:path';

const DATA_FILES = ['login.txt', '.auth-state.json', '.auth-state-cu12.json'];

// 계정·세션 파일을 둘 폴더를 만든다. 예전 버전이 exe 옆에 만든 파일은 옮겨 온다(이미 있으면 덮어쓰지 않는다).
export function prepareDataDir(dataDir: string, oldDir: string): void {
  fs.mkdirSync(dataDir, { recursive: true });
  for (const name of DATA_FILES) {
    const from = path.join(oldDir, name);
    const to = path.join(dataDir, name);
    if (!fs.existsSync(from) || fs.existsSync(to)) continue;
    // 다른 드라이브면 rename이 안 되므로 복사 후 삭제한다.
    fs.copyFileSync(from, to);
    fs.unlinkSync(from);
  }
}
