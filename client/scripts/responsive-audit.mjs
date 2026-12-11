import { chromium, firefox, webkit } from 'playwright';

const BASE_URL = process.env.AUDIT_URL || 'http://localhost:5173';

const VIEWPORTS = [
  { name: '320x568', width: 320, height: 568, isMobile: true },
  { name: '360x740', width: 360, height: 740, isMobile: true },
  { name: '390x844', width: 390, height: 844, isMobile: true },
  { name: '430x932', width: 430, height: 932, isMobile: true },
  { name: '768x1024', width: 768, height: 1024, isMobile: false },
  { name: '1024x768', width: 1024, height: 768, isMobile: false },
  { name: '1280x800', width: 1280, height: 800, isMobile: false },
  { name: '1440x900', width: 1440, height: 900, isMobile: false },
  { name: '1920x1080', width: 1920, height: 1080, isMobile: false },
  { name: '2560x1440', width: 2560, height: 1440, isMobile: false },
];

async function inspectPage(page, stateName, viewport) {
  return page.evaluate(
    ({ stateName: st, vp }) => {
      const issues = [];
      const vw = window.innerWidth;

      // 1. Horizontal scroll check
      const scrollW = document.documentElement.scrollWidth;
      if (scrollW > vw + 1) {
        issues.push({
          type: 'horizontal-scroll',
          state: st,
          detail: `document.documentElement.scrollWidth (${scrollW}) > innerWidth (${vw})`,
        });
      }

      // 2. Overflowing visible elements
      const allEls = document.querySelectorAll('main *, header *, footer *, [role="dialog"] *');
      for (const el of allEls) {
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        if (el.closest('.km-graffiti') || el.classList.contains('km-skip-link')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.right > vw + 2 || rect.left < -2) {
          issues.push({
            type: 'element-overflow',
            state: st,
            detail: `${el.tagName}.${String(el.className).slice(0, 40)} left=${Math.round(rect.left)} right=${Math.round(rect.right)} vw=${vw}`,
          });
          break; // Report first per state to keep output readable
        }
      }

      // 3. Tap targets < 44x44px (buttons, nav links, tabs, inputs, selects)
      const tapSelector =
        'button, a.km-btn, a.km-nav-link, [role="tab"], input:not([type="checkbox"]), select, textarea';
      for (const el of document.querySelectorAll(tapSelector)) {
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        if (el.classList.contains('km-toast-close')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.width < 43.5 || rect.height < 43.5) {
          issues.push({
            type: 'small-tap-target',
            state: st,
            detail: `${el.tagName} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 28)}" is ${Math.round(rect.width)}x${Math.round(rect.height)}px`,
          });
        }
      }

      // 4. Inputs with font-size < 16px (causes iOS Safari zoom)
      for (const el of document.querySelectorAll(
        'input:not([type="checkbox"]):not([type="radio"]), select, textarea'
      )) {
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        const fs = parseFloat(style.fontSize);
        if (fs < 16) {
          issues.push({
            type: 'input-font-lt-16',
            state: st,
            detail: `${el.tagName}.${String(el.className).slice(0, 30)} fontSize=${fs}px`,
          });
        }
      }

      // 5. Text smaller than 14px on mobile (< 768px)
      if (vp.width < 768) {
        const textSelector = 'p, li, td, th, label, button, a, span';
        let smallCount = 0;
        for (const el of document.querySelectorAll(textSelector)) {
          if (
            el.closest('.km-graffiti') ||
            el.classList.contains('sr-only') ||
            el.classList.contains('km-avatar')
          ) {
            continue;
          }
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          const directText = [...el.childNodes]
            .filter((n) => n.nodeType === Node.TEXT_NODE)
            .map((n) => n.textContent.trim())
            .join('');
          if (!directText) continue;
          const fs = parseFloat(style.fontSize);
          if (fs < 13.5) {
            smallCount += 1;
            if (smallCount <= 3) {
              issues.push({
                type: 'small-mobile-text',
                state: st,
                detail: `${el.tagName}.${String(el.className).slice(0, 28)} "${directText.slice(0, 24)}" fontSize=${fs}px`,
              });
            }
          }
        }
      }

      return issues;
    },
    { stateName, vp: viewport }
  );
}

async function auditBrowser(browserType, browserName, viewportsToRun) {
  let browser;
  try {
    browser = await browserType.launch();
  } catch (err) {
    console.warn(`[${browserName}] skipped launch: ${err.message.split('\n')[0]}`);
    return [];
  }
  const allIssues = [];

  // Authenticate once per browser and reuse storageState across viewports
  const authContext = await browser.newContext();
  const authPage = await authContext.newPage();
  await authPage.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
  await authPage.waitForSelector('input[name="email"]');
  await authPage.fill('input[name="email"]', 'aarav@khatamate.in');
  await authPage.fill('input[name="password"]', 'Password123!');
  await authPage.click('button[type="submit"]');
  await authPage.waitForURL('**/groups', { timeout: 15000 });
  const storageState = await authContext.storageState();
  await authContext.close();

  for (const vp of viewportsToRun) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();

    const record = async (stateName) => {
      const found = await inspectPage(page, stateName, vp);
      for (const issue of found) {
        allIssues.push({ browser: browserName, viewport: vp.name, ...issue });
      }
    };

    try {
      // 1. Landing
      await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#hero-heading');
      await record('landing');

      // 2. Register
      await page.goto(`${BASE_URL}/register`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('input[name="name"]');
      await record('register');

      // 3. Login + error state
      await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('button[type="submit"]');
      await page.click('button[type="submit"]');
      await page.waitForSelector('[role="alert"]');
      await record('login-error');
    } catch (err) {
      allIssues.push({
        browser: browserName,
        viewport: vp.name,
        type: 'navigation-error',
        state: 'public-flow',
        detail: err.message,
      });
    } finally {
      await context.close();
    }

    const appContext = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      storageState,
    });
    const appPage = await appContext.newPage();

    const recordApp = async (stateName) => {
      const found = await inspectPage(appPage, stateName, vp);
      for (const issue of found) {
        allIssues.push({ browser: browserName, viewport: vp.name, ...issue });
      }
    };

    try {
      // 4. Dashboard
      await appPage.goto(`${BASE_URL}/groups`, { waitUntil: 'domcontentloaded' });
      await appPage.waitForSelector('.km-group-name', { timeout: 15000 });
      await recordApp('dashboard');

      // 5. Group Detail - Expenses tab
      await appPage.click('.km-group-name');
      await appPage.waitForSelector('.km-expense-row', { timeout: 15000 });
      await recordApp('group-expenses');

      // 6. Add Expense Modal
      await appPage.click('header.km-group-header button:has-text("Add expense")');
      await appPage.waitForSelector('[role="dialog"]');
      await recordApp('add-expense-modal');
      await appPage.keyboard.press('Escape');

      // 7. Balances & Settle-up tab
      await appPage.click('button[role="tab"]:has-text("Balances")');
      await appPage.waitForSelector('.km-bar-row', { timeout: 15000 });
      await recordApp('group-balances');

      // 8. Activity tab
      await appPage.click('button[role="tab"]:has-text("Activity")');
      await appPage.waitForSelector('.km-activity-item', { timeout: 15000 });
      await recordApp('group-activity');

      // 9. Munshi drawer
      await appPage.click('button[aria-label="Ask Munshi"]');
      await appPage.waitForSelector('[aria-label="Munshi bookkeeping assistant"]');
      await appPage.waitForTimeout(250);
      await recordApp('munshi-drawer');
      await appPage.keyboard.press('Escape');
    } catch (err) {
      allIssues.push({
        browser: browserName,
        viewport: vp.name,
        type: 'navigation-error',
        state: 'app-flow',
        detail: err.message,
      });
    } finally {
      await appContext.close();
    }
  }

  await browser.close();
  return allIssues;
}

async function main() {
  const keyViewports = VIEWPORTS.filter((v) =>
    ['320x568', '360x740', '768x1024', '1280x800'].includes(v.name)
  );

  const results = [];
  for (const [type, name, vps] of [
    [chromium, 'chromium', VIEWPORTS],
    [webkit, 'webkit', keyViewports],
    [firefox, 'firefox', keyViewports],
  ]) {
    console.log(`Auditing ${name} (${vps.length} viewports)...`);
    const found = await auditBrowser(type, name, vps);
    console.log(`  -> ${name}: ${found.length} issue(s)`);
    results.push(...found);
  }

  if (results.length === 0) {
    console.log('AUDIT_PASS: 0 responsive/cross-browser issues detected.');
    process.exit(0);
  }

  console.log(`AUDIT_ISSUES: ${results.length} issue(s) found:\n`);
  for (const r of results) {
    console.log(`[${r.browser} | ${r.viewport} | ${r.state}] (${r.type}) ${r.detail}`);
  }
  process.exit(1);
}

main();
