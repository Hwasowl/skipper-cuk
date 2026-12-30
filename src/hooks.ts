import { chromium, type Browser } from 'playwright';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

// 수강 로직이 터미널(CLI)과 앱 창 양쪽에서 돌 수 있게, 둘이 다른 부분만 모은다.
export interface Hooks {
  launch(): Promise<Browser>;
  waitForManualLogin(): Promise<void>;
  stopRequested(): boolean;
}

export interface Status {
  course?: string;
  title?: string;
  time?: string;
  percent?: number;
  lectures?: { title: string; done: boolean }[];
}

let listener: (status: Status) => void = () => {};
export const onStatus = (fn: (status: Status) => void): void => {
  listener = fn;
};
export const report = (status: Status): void => listener(status);

// 강의 소리가 나지 않도록 매크로 브라우저 전체를 음소거한다 (재생·출석에는 영향 없음).
export const MUTE_ARGS = ['--mute-audio'];

export function cliHooks(): Hooks {
  let rl: readline.Interface | undefined;
  let stop = false;
  return {
    launch: () => chromium.launch({ headless: false, args: MUTE_ARGS, chromiumSandbox: true }),
    async waitForManualLogin() {
      rl ??= readline.createInterface({ input, output });
      await rl.question('로그인 완료 후 Enter... ');
    },
    stopRequested() {
      // 첫 확인 때부터 q + Enter를 듣는다.
      if (!rl) rl = readline.createInterface({ input, output });
      if (rl.listenerCount('line') === 0) {
        rl.on('line', (line) => {
          if (line.trim().toLowerCase() === 'q') {
            stop = true;
            console.log('종료 요청됨 — 현재 강의를 마치는 대로 종료합니다.');
          }
        });
      }
      return stop;
    },
  };
}
