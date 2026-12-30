import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { prepareDataDir } from './data-dir.ts';

describe('prepareDataDir', () => {
  it('예전 파일은 옮기고, 새 폴더에 이미 있는 파일은 덮어쓰지 않는다', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'skipper-'));
    const oldDir = path.join(root, 'old');
    const dataDir = path.join(root, 'data');
    fs.mkdirSync(oldDir);
    fs.mkdirSync(dataDir);
    fs.writeFileSync(path.join(oldDir, 'login.txt'), 'old');
    fs.writeFileSync(path.join(oldDir, '.auth-state.json'), 'session');
    fs.writeFileSync(path.join(dataDir, 'login.txt'), 'new');

    prepareDataDir(dataDir, oldDir);

    expect(fs.readFileSync(path.join(dataDir, 'login.txt'), 'utf8')).toBe('new');
    expect(fs.existsSync(path.join(oldDir, 'login.txt'))).toBe(true);
    expect(fs.readFileSync(path.join(dataDir, '.auth-state.json'), 'utf8')).toBe('session');
    expect(fs.existsSync(path.join(oldDir, '.auth-state.json'))).toBe(false);
    fs.rmSync(root, { recursive: true, force: true });
  });
});
