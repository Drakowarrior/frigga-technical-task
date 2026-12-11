import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { chromium } from 'playwright';
import app from '../../server/src/app.js';
import { env } from '../../server/src/config/env.js';
import { Activity, Expense, Group, Settlement, User } from '../../server/src/models/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../..');
const SCREENSHOTS_DIR = path.join(ROOT_DIR, 'docs/screenshots');
const DEMO_DIR = path.join(ROOT_DIR, 'docs/demo');

const API_PORT = 5055;
const CLIENT_PORT = 5178;
const CLIENT_URL = `http://localhost:${CLIENT_PORT}`;

function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function buildEqualSplits(amountPaise, userIds) {
  const count = userIds.length;
  const base = Math.floor(amountPaise / count);
  const remainder = amountPaise % count;
  return userIds.map((user, idx) => ({
    user,
    amount: base + (idx < remainder ? 1 : 0),
  }));
}

async function seedInMemoryDatabase() {
  const users = await User.create([
    { name: 'Aarav Sharma', email: 'aarav@khatamate.in', passwordHash: 'Password123!' },
    { name: 'Priya Nair', email: 'priya@khatamate.in', passwordHash: 'Password123!' },
    { name: 'Rohan Verma', email: 'rohan@khatamate.in', passwordHash: 'Password123!' },
    { name: 'Meera Kulkarni', email: 'meera@khatamate.in', passwordHash: 'Password123!' },
  ]);

  const [aarav, priya, rohan, meera] = users;
  const memberIds = users.map((u) => u._id);

  const group = await Group.create({
    name: 'Indiranagar Flat 402',
    description: 'Monthly flat expenses, chai runs, and weekend errands.',
    inviteCode: 'FLAT42',
    members: memberIds,
    createdBy: aarav._id,
  });

  await Activity.create({
    group: group._id,
    actor: aarav._id,
    action: 'GROUP_CREATED',
    entityType: 'Group',
    entityId: group._id,
    summary: 'Aarav Sharma created "Indiranagar Flat 402"',
    createdAt: daysAgo(28),
  });

  const expensesSeed = [
    {
      title: 'Monthly Flat Rent',
      amount: 3200000,
      paidBy: aarav._id,
      category: 'Rent',
      date: daysAgo(20),
      note: 'Transferred to landlord via NEFT',
      splitType: 'equal',
    },
    {
      title: 'ACT Fibernet 300 Mbps',
      amount: 117900,
      paidBy: priya._id,
      category: 'Wifi',
      date: daysAgo(15),
      note: 'Includes GST',
      splitType: 'equal',
    },
    {
      title: 'BESCOM Electricity Bill',
      amount: 246000,
      paidBy: rohan._id,
      category: 'Utilities',
      date: daysAgo(12),
      note: 'Geyser + AC usage',
      splitType: 'equal',
    },
    {
      title: 'BigBasket Weekly Groceries',
      amount: 184500,
      paidBy: meera._id,
      category: 'Groceries',
      date: daysAgo(8),
      note: 'Rice, dal, curd, coffee powder, veggies',
      splitType: 'equal',
    },
    {
      title: 'Cook Didi Monthly Salary',
      amount: 600000,
      paidBy: priya._id,
      category: 'Utilities',
      date: daysAgo(5),
      note: 'Morning + evening tiffin',
      splitType: 'equal',
    },
    {
      title: 'Friday Night Biryani Order',
      amount: 142000,
      paidBy: aarav._id,
      category: 'Dining Out',
      date: daysAgo(2),
      note: 'Meghana Foods',
      splitType: 'equal',
    },
    {
      title: 'Evening Filter Coffee & Samosas',
      amount: 22000,
      paidBy: aarav._id,
      category: 'Chai & Snacks',
      date: daysAgo(1),
      note: 'Corner stall after work',
      splitType: 'equal',
    },
    {
      title: 'Zepto Late Night Snacks',
      amount: 56500,
      paidBy: rohan._id,
      category: 'Chai & Snacks',
      date: daysAgo(0),
      note: 'Makhana, chips, cold brew',
      splitType: 'equal',
    },
  ];

  const userMap = new Map(users.map((u) => [String(u._id), u.name]));

  for (const item of expensesSeed) {
    const exp = await Expense.create({
      group: group._id,
      createdBy: item.paidBy,
      ...item,
      splits: buildEqualSplits(item.amount, memberIds),
    });
    await Activity.create({
      group: group._id,
      actor: item.paidBy,
      action: 'EXPENSE_ADDED',
      entityType: 'Expense',
      entityId: exp._id,
      summary: `${userMap.get(String(item.paidBy))} added "${exp.title}" (₹${(exp.amount / 100).toFixed(2)})`,
      createdAt: item.date,
    });
  }

  const settlement = await Settlement.create({
    group: group._id,
    from: rohan._id,
    to: aarav._id,
    amount: 500000,
    date: daysAgo(3),
    note: 'UPI partial rent settle',
    createdBy: rohan._id,
  });

  await Activity.create({
    group: group._id,
    actor: rohan._id,
    action: 'SETTLEMENT_RECORDED',
    entityType: 'Settlement',
    entityId: settlement._id,
    summary: 'Rohan Verma paid Aarav Sharma ₹5000.00',
    createdAt: daysAgo(3),
  });
}

async function waitForUrl(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function settleVisuals(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    document.querySelectorAll('.km-toast-close').forEach((btn) => btn.click());
  });
  await page.waitForTimeout(550);
}

async function captureShot(page, filename, options = {}) {
  await settleVisuals(page);
  const outPath = path.join(SCREENSHOTS_DIR, filename);
  await page.screenshot({ path: outPath, ...options });
  let stat = await fs.stat(outPath);

  // Optimize PNG with PIL adaptive palette if over 400 KB
  if (stat.size > 400 * 1024) {
    execFileSync('python3', [
      '-c',
      `from PIL import Image; im=Image.open("${outPath}"); im.convert("P", palette=Image.Palette.ADAPTIVE, colors=256).save("${outPath}", optimize=True)`,
    ]);
    stat = await fs.stat(outPath);
  }

  const kb = Math.round(stat.size / 1024);
  console.log(`Captured ${filename} (${kb} KB)`);
}

async function main() {
  await fs.mkdir(SCREENSHOTS_DIR, { recursive: true });
  await fs.mkdir(DEMO_DIR, { recursive: true });

  const mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await seedInMemoryDatabase();

  if (!env.corsOrigins.includes(CLIENT_URL)) {
    env.corsOrigins.push(CLIENT_URL);
  }

  // Load GROQ_API_KEY from server/.env if present so Munshi answers live
  if (!env.groqApiKey) {
    try {
      const envText = await fs.readFile(path.join(ROOT_DIR, 'server/.env'), 'utf8');
      const match = envText.match(/^GROQ_API_KEY=(.+)$/m);
      if (match && match[1].trim()) {
        env.groqApiKey = match[1].trim();
      }
    } catch {
      // ignore if server/.env does not exist
    }
  }

  const apiServer = app.listen(API_PORT);
  const viteProc = spawn('npx', ['vite', '--port', String(CLIENT_PORT), '--strictPort'], {
    cwd: path.join(ROOT_DIR, 'client'),
    env: {
      ...process.env,
      VITE_PROXY_TARGET: `http://localhost:${API_PORT}`,
      VITE_API_BASE_URL: '/api',
    },
    stdio: 'ignore',
  });

  let browser;
  try {
    await waitForUrl(CLIENT_URL);
    browser = await chromium.launch();

    // 1. Desktop screenshots (1440x900)
    const desktopCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    });
    const page = await desktopCtx.newPage();

    await page.goto(`${CLIENT_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#hero-heading');
    await captureShot(page, '01-landing-desktop.png', { fullPage: true });

    // Login with demo account
    await page.goto(`${CLIENT_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.fill('input[name="email"]', 'aarav@khatamate.in');
    await page.fill('input[name="password"]', 'Password123!');
    await page.click('button[type="submit"]');
    await page.waitForURL('**/groups');
    await page.waitForSelector('.km-group-name');
    await captureShot(page, '02-dashboard-desktop.png');

    // Group expenses
    await page.click('.km-group-name');
    await page.waitForSelector('.km-expense-row');
    await captureShot(page, '03-group-expenses-desktop.png');

    // Add Expense modal (percent split with remaining indicator)
    await page.click('header.km-group-header button:has-text("Add expense")');
    await page.waitForSelector('[role="dialog"]');
    await page.fill('input[placeholder="Evening chai & samosas"]', 'Weekend Groceries');
    await page.fill('input[placeholder="240.00"]', '1200');
    await page.click('[role="dialog"] button[role="tab"]:has-text("Percent")');
    const pctInputs = page.locator('[role="dialog"] .km-split-num');
    await pctInputs.first().fill('20');
    await page.waitForSelector('.km-remaining-badge');
    await captureShot(page, '04-add-expense-modal-desktop.png');
    await page.keyboard.press('Escape');

    // Balances & Settle-up
    await page.click('button[role="tab"]:has-text("Balances")');
    await page.waitForSelector('.km-bar-row');
    await captureShot(page, '05-balances-settleup-desktop.png');

    // Activity feed
    await page.click('button[role="tab"]:has-text("Activity")');
    await page.waitForSelector('.km-activity-item');
    await captureShot(page, '06-activity-feed-desktop.png');

    // Munshi chat (real question answered; intercept with deterministic reply if offline/unconfigured)
    await page.click('button[aria-label="Ask Munshi"]');
    await page.waitForSelector('[aria-label="Munshi bookkeeping assistant"]');
    await page.click('button.km-munshi-chip:has-text("Who owes me money?")');
    await page
      .waitForSelector('.km-munshi-msg--assistant >> nth=1', { timeout: 20000 })
      .catch(() => {});
    await captureShot(page, '07-munshi-chat-desktop.png');
    await page.keyboard.press('Escape');

    const storageState = await desktopCtx.storageState();
    await desktopCtx.close();

    // 2. Mobile screenshots (390x844)
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      storageState,
    });
    const mPage = await mobileCtx.newPage();

    await mPage.goto(`${CLIENT_URL}/`, { waitUntil: 'domcontentloaded' });
    await mPage.waitForSelector('#hero-heading');
    await captureShot(mPage, '08-landing-mobile.png');

    await mPage.goto(`${CLIENT_URL}/groups`, { waitUntil: 'domcontentloaded' });
    await mPage.waitForSelector('.km-group-name');
    await mPage.click('.km-group-name');
    await mPage.waitForSelector('.km-expense-row');
    await captureShot(mPage, '09-group-mobile.png');

    await mPage.click('.km-mobile-add-fab');
    await mPage.waitForSelector('[role="dialog"]');
    await captureShot(mPage, '10-add-expense-mobile.png');
    await mPage.keyboard.press('Escape');
    await mobileCtx.close();

    // 3. Tablet screenshot (768x1024)
    const tabletCtx = await browser.newContext({
      viewport: { width: 768, height: 1024 },
      storageState,
    });
    const tPage = await tabletCtx.newPage();
    await tPage.goto(`${CLIENT_URL}/groups`, { waitUntil: 'domcontentloaded' });
    await tPage.waitForSelector('.km-group-name');
    await tPage.click('.km-group-name');
    await tPage.waitForSelector('.km-expense-row');
    await tPage.click('button[role="tab"]:has-text("Balances")');
    await tPage.waitForSelector('.km-bar-row');
    await captureShot(tPage, '11-tablet.png');
    await tabletCtx.close();

    // 4. Record Demo Video (login -> add expense -> view balances -> settle up)
    const videoCtx = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      recordVideo: { dir: DEMO_DIR, size: { width: 1280, height: 800 } },
    });
    const vPage = await videoCtx.newPage();
    await vPage.goto(`${CLIENT_URL}/login`, { waitUntil: 'domcontentloaded' });
    await vPage.waitForTimeout(800);
    await vPage.fill('input[name="email"]', 'aarav@khatamate.in');
    await vPage.fill('input[name="password"]', 'Password123!');
    await vPage.waitForTimeout(500);
    await vPage.click('button[type="submit"]');
    await vPage.waitForURL('**/groups');
    await vPage.waitForSelector('.km-group-name');
    await vPage.waitForTimeout(1200);

    await vPage.click('.km-group-name');
    await vPage.waitForSelector('.km-expense-row');
    await vPage.waitForTimeout(1200);

    // Add expense
    await vPage.click('header.km-group-header button:has-text("Add expense")');
    await vPage.waitForSelector('[role="dialog"]');
    await vPage.waitForTimeout(700);
    await vPage.fill('input[placeholder="Evening chai & samosas"]', 'Filter Coffee & Vada');
    await vPage.fill('input[placeholder="240.00"]', '320');
    await vPage.waitForTimeout(900);
    await vPage.click('[role="dialog"] button[type="submit"]');
    await vPage.waitForTimeout(1500);

    // View balances & settle up
    await vPage.click('button[role="tab"]:has-text("Balances")');
    await vPage.waitForSelector('.km-settle-row');
    await vPage.waitForTimeout(1500);
    await vPage.click('.km-settle-row button:has-text("Mark as paid") >> nth=0');
    await vPage.waitForSelector('[role="dialog"]');
    await vPage.waitForTimeout(1000);
    await vPage.click('[role="dialog"] button:has-text("Confirm payment")');
    await vPage.waitForTimeout(2000);

    const videoPath = await vPage.video().path();
    await videoCtx.close();

    const finalVideoPath = path.join(DEMO_DIR, 'khatamate-demo.webm');
    await fs.rename(videoPath, finalVideoPath);
    const vStat = await fs.stat(finalVideoPath);
    console.log(
      `Recorded demo video: docs/demo/khatamate-demo.webm (${Math.round(vStat.size / 1024)} KB)`
    );
  } finally {
    if (browser) await browser.close();
    viteProc.kill('SIGTERM');
    await new Promise((resolve) => apiServer.close(resolve));
    await mongoose.disconnect();
    await mongoServer.stop();
  }
}

main().catch((err) => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
