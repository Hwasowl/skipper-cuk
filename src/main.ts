import type { BrowserContext, Page } from 'playwright';
import fs from 'node:fs';
import { loadConfig, type Config } from './config.ts';
import { collectLectures } from './lecture-list.ts';
import { runLecture } from './lecture-runner.ts';
import { collectTodos, openTodoLectureList } from './todo-list.ts';
import { Logger, type RunResult } from './logger.ts';
import { cliHooks, report, type Hooks } from './hooks.ts';

// 로그인 세션(쿠키)을 저장해 재실행 시 재로그인을 피하는 파일
// LMS 인증은 만료일 없는 '세션 쿠키'라, persistent profile은 닫으면 소멸한다.
// storageState는 세션 쿠키까지 보존하므로 이 방식만 재로그인을 막을 수 있다.
const STATE_FILE = './.auth-state.json';

export async function runEcyber(hooks: Hooks): Promise<void> {
  const config = loadConfig();
  const logger = new Logger();

  const browser = await hooks.launch();
  const context = await browser.newContext(
    fs.existsSync(STATE_FILE) ? { storageState: STATE_FILE } : undefined,
  );
  const page = await context.newPage();

  if (config.startUrl !== 'about:blank') {
    await page.goto(config.startUrl);
  }

  // 헤더에 "로그인" 버튼이 없으면 저장된 세션으로 이미 로그인된 상태
  const loginLink = page.locator('li.header_login');
  if ((await loginLink.count()) === 0) {
    console.log('이미 로그인되어 있습니다.');
  } else if (config.loginId && config.loginPw) {
    console.log('────────────────────────────────────');
    console.log('login.txt 계정 정보로 자동 로그인합니다.');
    console.log('────────────────────────────────────');
    await loginLink.click(); // 로그인 폼 페이지로 이동
    await page.locator('#usr_id').waitFor({ state: 'visible', timeout: 10_000 });
    await page.fill('#usr_id', config.loginId);
    await page.fill('#usr_pwd', config.loginPw);
    await page.click('#login_btn');
    await page.waitForTimeout(3_000);
  } else {
    console.log('────────────────────────────────────');
    console.log('login.txt에 아이디/비밀번호를 적어두면 다음부터 자동 로그인됩니다.');
    console.log('1) 브라우저에서 직접 로그인하세요 (한 번 로그인하면 다음 실행부터는 유지됩니다)');
    console.log('2) 로그인이 끝나면 "로그인 완료했어요" 버튼(터미널에서는 Enter)을 누르세요');
    console.log('────────────────────────────────────');
    await hooks.waitForManualLogin();
  }
  await context.storageState({ path: STATE_FILE });

  // 이후로는 Enter 없이 계속 진행한다. 중간에 멈추고 싶으면 q + Enter — 다음 항목으로
  // 넘어가기 전에 확인하는 지점에서 멈춘다(현재 처리 중인 강의는 끝까지 마친다).
  hooks.stopRequested(); // CLI는 여기서부터 q 입력을 듣는다

  console.log('────────────────────────────────────');
  console.log('Todo 목록을 자동으로 순회합니다. 중간에 멈추려면 "이 강의까지만 듣기" 버튼(터미널에서는 q + Enter)을 누르세요.');
  console.log('────────────────────────────────────');

  // 반복 루프: Todo의 첫 번째 온라인강의 → 해당 주차 목록 페이지 시청 → 자동으로 다음 항목.
  // Enter 대기가 없으므로, 같은 항목이 계속 실패하면 폭주하지 않도록 재시도 횟수를 제한한다.
  let lastFailedKey: string | null = null;
  let consecutiveFailures = 0;

  while (true) {
    if (hooks.stopRequested()) break;

    // 직전 시청으로 갱신된 세션 쿠키 저장
    await context.storageState({ path: STATE_FILE });

    const todos = await collectTodos(page);
    if (todos.length === 0) {
      console.log('Todo에 남은 온라인강의가 없습니다.');
      break;
    }

    const todo = todos[0];
    const todoKey = `${todo.kj}|${todo.seq}`;
    console.log('────────────────────────────────────');
    console.log(`Todo 첫 항목: ${todo.title} — ${todo.subject} (${todo.dday})`);
    report({ course: todo.subject });

    const fail = async (reason: string): Promise<boolean> => {
      console.error(reason);
      consecutiveFailures = todoKey === lastFailedKey ? consecutiveFailures + 1 : 1;
      lastFailedKey = todoKey;
      if (consecutiveFailures >= 3) {
        console.error('같은 항목이 3회 연속 실패해 자동 진행을 중단합니다.');
        return true; // stop
      }
      await page.waitForTimeout(3_000);
      return false;
    };

    try {
      await openTodoLectureList(page, todo);
    } catch (error) {
      if (await fail(`이동 실패: ${error instanceof Error ? error.message : String(error)}`)) break;
      continue;
    }

    if (!page.url().includes('online_list_form')) {
      if (await fail(`예상과 다른 페이지입니다: ${page.url()}`)) break;
      continue;
    }

    lastFailedKey = null;
    consecutiveFailures = 0;

    const result: RunResult = { total: 0, completed: 0, skipped: 0, failed: 0, elapsedMs: 0 };
    const startedAt = Date.now();
    await watchListPage(context, page, config, logger, result, hooks);
    result.elapsedMs = Date.now() - startedAt;
    logger.summary(result);

    await context.storageState({ path: STATE_FILE });
  }

  // 종료 전 최신 세션 저장
  await context.storageState({ path: STATE_FILE });
  await browser.close();
  console.log('종료했습니다. 로그인 정보는 .auth-state.json에 저장되어 다음 실행 때 재사용됩니다.');
}

// 현재 page가 온라인강의 목록 페이지라는 전제하에, 미완료 강의를 순차 시청하고 결과를 acc에 누적한다.
async function watchListPage(
  context: BrowserContext,
  page: Page,
  config: Config,
  logger: Logger,
  acc: RunResult,
  hooks: Hooks,
): Promise<void> {
  const lectures = await collectLectures(page);
  const targets = lectures.filter((l) => l.status !== 'completed');
  const completedCount = lectures.length - targets.length;

  console.log(
    `강의 ${lectures.length}건 발견 — 시청 대상 ${targets.length}건, 이미 완료 ${completedCount}건`,
  );

  acc.total += lectures.length;
  acc.skipped += completedCount;

  const rows = lectures.map((l) => ({ title: l.title, done: l.status === 'completed' }));
  report({ lectures: rows });

  for (const lecture of targets) {
    if (hooks.stopRequested()) break;
    try {
      await runLecture(context, page, lecture, targets.length, config, logger);
      acc.completed += 1;
      rows[lecture.index - 1].done = true;
      report({ lectures: rows });
    } catch (error) {
      logger.failed(lecture.index, targets.length, lecture.title, error);
      acc.failed += 1;
    }
  }
}

// exe(app.ts)에 묶였을 때는 실행되지 않고, `tsx src/main.ts`일 때만 실행된다.
if (process.argv[1]?.endsWith('main.ts')) {
  runEcyber(cliHooks())
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('치명적 오류:', error);
      process.exit(1);
    });
}
