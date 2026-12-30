// exe 진입점: Edge 앱 창으로 화면을 띄우고, 버튼에 따라 수강 로직을 돌린다.
import { chromium, type Browser, type Page } from 'playwright';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { format } from 'node:util';
import { LOGIN_FILE, LOGIN_TEMPLATE, SITE_KEYS, parseLoginFile, updateLoginText, type Site } from './config.ts';
import { prepareDataDir } from './data-dir.ts';
import { checkGmailLogin } from './gmail-auth-code.ts';
import { MUTE_ARGS, onStatus, type Hooks } from './hooks.ts';
import { runEcyber } from './main.ts';
import { runCu12 } from './main-cu12.ts';
import { UI_HTML } from './ui-html.ts';

// 화면에서 열 수 있는 주소는 여기 적힌 것뿐이다.
const LINKS: Record<string, string> = {
  security: 'https://myaccount.google.com/security',
  apppasswords: 'https://myaccount.google.com/apppasswords',
  repo: 'https://github.com/Hwasowl/skipper-cuk',
};

// Windows에 기본 설치된 Edge를 먼저 쓰고, 없으면 Chrome을 쓴다. 둘 다 실패하면 Edge 쪽 오류를 보여준다.
async function withInstalledBrowser<T>(open: (channel: 'msedge' | 'chrome') => Promise<T>): Promise<T> {
  try {
    return await open('msedge');
  } catch (edgeError) {
    return await open('chrome').catch(() => {
      throw edgeError;
    });
  }
}

const launchMacroBrowser = (headless = false): Promise<Browser> =>
  withInstalledBrowser((channel) => chromium.launch({ channel, headless, args: MUTE_ARGS, chromiumSandbox: true }));

const readLogin = (): Record<string, string | undefined> =>
  fs.existsSync(LOGIN_FILE) ? parseLoginFile(fs.readFileSync(LOGIN_FILE, 'utf8')) : {};

function writeLogin(values: Record<string, string>): void {
  const text = fs.existsSync(LOGIN_FILE) ? fs.readFileSync(LOGIN_FILE, 'utf8') : LOGIN_TEMPLATE;
  fs.writeFileSync(LOGIN_FILE, updateLoginText(text, values));
}

// 화면이 닫히는 중이면 보낼 곳이 없으니 무시한다.
const send = (page: Page, fn: string, arg?: unknown): void => {
  page
    .evaluate(([name, value]) => (globalThis as any)[name as string]?.(value), [fn, arg])
    .catch(() => {});
};

async function openWindow(headless: boolean) {
  const context = await withInstalledBrowser((channel) =>
    chromium.launchPersistentContext('', {
      channel,
      headless,
      viewport: null,
      chromiumSandbox: true,
      args: ['--app=data:text/html,', '--window-size=580,820'],
      ignoreDefaultArgs: ['--enable-automation'],
    }),
  );
  const page = context.pages()[0] ?? (await context.newPage());

  let running = false;
  let stop = false;
  let continueLogin: (() => void) | undefined;

  const api = {
    state: () => {
      const file = readLogin();
      const saved = (site: Site) => (file[SITE_KEYS[site].pw] ? (file[SITE_KEYS[site].id] ?? '') : '');
      // 비밀번호는 화면으로 보내지 않는다.
      return { ecyber: saved('ecyber'), cu12: saved('cu12'), gmail: file['구글앱비밀번호'] ? (file['구글계정'] ?? '') : '' };
    },
    saveLogin: (site: Site, id: string, pw: string): string => {
      const keys = SITE_KEYS[site];
      const file = readLogin();
      const password = pw.trim() || (id.trim() === file[keys.id] ? (file[keys.pw] ?? '') : '');
      if (!id.trim() || !password) return '아이디와 비밀번호를 모두 입력해 주세요.';
      writeLogin({ [keys.id]: id, [keys.pw]: password });
      return '';
    },
    saveMail: async (user: string, pw: string): Promise<string> => {
      const file = readLogin();
      const password = pw.trim() || (user.trim() === file['구글계정'] ? (file['구글앱비밀번호'] ?? '') : '');
      if (!user.trim() || !password) return 'Gmail 주소와 앱 비밀번호를 모두 입력해 주세요.';
      try {
        await checkGmailLogin(user.trim(), password);
      } catch {
        return 'Gmail에 연결하지 못했어요. 주소와 앱 비밀번호, 인터넷 연결을 확인해 주세요.';
      }
      writeLogin({ 구글계정: user, 구글앱비밀번호: password });
      return '';
    },
    open: (key: string) => {
      if (LINKS[key]) spawn('explorer.exe', [LINKS[key]], { detached: true }).unref();
    },
    openDataDir: () => {
      spawn('explorer.exe', [process.cwd()], { detached: true }).unref();
    },
    start: async (site: Site, manual: boolean) => {
      if (running) return;
      running = true;
      stop = false;
      // LOGIN_FILE이 있어야 config가 저장된 계정으로 자동 로그인한다.
      if (manual) delete process.env.LOGIN_FILE;
      else process.env.LOGIN_FILE = LOGIN_FILE;

      let browser: Browser | undefined;
      const hooks: Hooks = {
        launch: async () => (browser = await launchMacroBrowser()),
        waitForManualLogin: () =>
          new Promise<void>((resolve) => {
            continueLogin = resolve;
            send(page, 'onNeedLogin');
          }),
        stopRequested: () => stop,
      };

      let message = '';
      try {
        await (site === 'cu12' ? runCu12 : runEcyber)(hooks);
      } catch (error) {
        console.error('오류:', error);
        message = error instanceof Error ? error.message.split('\n')[0] : String(error);
      } finally {
        await browser?.close().catch(() => {});
        running = false;
        send(page, 'onDone', message);
      }
    },
    loggedIn: () => continueLogin?.(),
    stop: () => {
      stop = true;
    },
  };

  for (const [name, fn] of Object.entries(api)) await page.exposeFunction(`api_${name}`, fn);
  await page.addInitScript(
    (names) => {
      (globalThis as any).api = Object.fromEntries(names.map((n) => [n, (...a: unknown[]) => (globalThis as any)[`api_${n}`](...a)]));
    },
    Object.keys(api),
  );
  await page.goto(`data:text/html;charset=utf-8,${encodeURIComponent(UI_HTML)}`);

  return { context, page };
}

async function main(): Promise<void> {
  // exe로 실행하면 login.txt와 로그인 세션을 %LOCALAPPDATA%\skipper-cuk 한 곳에 둔다.
  if (!/node(\.exe)?$/i.test(process.execPath) && process.env.LOCALAPPDATA) {
    const dataDir = path.join(process.env.LOCALAPPDATA, 'skipper-cuk');
    prepareDataDir(dataDir, path.dirname(process.execPath));
    process.chdir(dataDir);
  }

  const selftest = process.env.SKIPPER_SELFTEST === '1';
  const { context, page } = await openWindow(selftest);

  if (selftest) {
    await page.locator('#home').waitFor({ state: 'visible', timeout: 10_000 });
    await page.getByRole('button', { name: '사이버캠퍼스 계정 설정' }).click();
    await page.locator('#uid').waitFor({ state: 'visible', timeout: 5_000 });
    await (await launchMacroBrowser(true)).close();
    await context.close();
    console.log('selftest ok');
    process.exit(0);
  }

  for (const method of ['log', 'error'] as const) {
    const original = console[method].bind(console);
    console[method] = (...args: unknown[]) => {
      original(...args);
      send(page, 'onLog', format(...args));
    };
  }
  onStatus((status) => send(page, 'onStatus', status));
  // 앱 창을 닫으면 매크로도 함께 끝낸다.
  page.on('close', () => process.exit(0));
  context.on('close', () => process.exit(0));
}

main().catch((error) => {
  console.error('앱을 시작하지 못했습니다.', error);
  // 콘솔창이 없어서 메시지 상자로 알린다. 오류 문구는 명령문에 섞지 않고 환경 변수로 넘긴다.
  if (process.env.SKIPPER_SELFTEST !== '1') {
    spawnSync(
      'powershell.exe',
      ['-NoProfile', '-Command', "Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.MessageBox]::Show($env:SKIPPER_ERROR, 'skipper-cuk')"],
      {
        windowsHide: true,
        env: { ...process.env, SKIPPER_ERROR: `앱을 시작하지 못했습니다. Microsoft Edge 또는 Chrome이 설치되어 있는지 확인하세요.\n\n${String(error).slice(0, 500)}` },
      },
    );
  }
  process.exit(1);
});
