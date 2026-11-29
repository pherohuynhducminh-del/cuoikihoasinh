const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { chromium, webkit, devices } = require('playwright');

let server, site;
let online = true;
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.png':'image/png', '.webmanifest':'application/manifest+json' };
before(async () => {
  server = createServer(async (req, res) => {
    if (!online) return req.socket.destroy();
    const match = req.url.match(/^\/cuoikihoasinh\/([a-z0-9.-]*)$/);
    if (!match) return res.writeHead(404).end();
    const file = match[1] || 'index.html';
    try {
      const contents = await readFile(path.join(__dirname, '..', file));
      res.writeHead(200, { 'Content-Type': mime[path.extname(file)] }).end(contents);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  site = 'http://127.0.0.1:' + server.address().port + '/cuoikihoasinh/';
});
after(() => new Promise(done => server.close(done)));

const progress = page => page.evaluate(() => JSON.parse(localStorage.getItem('cuoikihoasinh:v2:progress')));
const action = (page, name, scope) => page.locator(`[data-learning-action="${name}"][data-scope="${scope}"]`).first();
const select = (page, key) => page.locator('#options .opt').nth('ABCD'.indexOf(key));
const initialState = '{"current":296,"answers":{"1":"A"}}';
for (const [name, engine, profiles] of [
  ['Chromium', chromium, [['máy tính', {}]]],
  ['WebKit', webkit, [['iPhone', devices['iPhone 15']], ['iPad', devices['iPad Pro 11']]]]
]) {
  test(name, { timeout: 120000 }, async t => {
    const browser = await engine.launch({
      executablePath: engine === chromium ? process.env.CHROMIUM_EXECUTABLE : undefined
    });
    try {
      for (const [profile, options] of profiles) {
        await t.test(profile, async () => {
          const context = await browser.newContext(options);
          try {
            const page = await context.newPage();
            page.setDefaultTimeout(15000);
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            page.on('dialog', dialog => dialog.accept());
            await page.addInitScript(value => {
              if (!localStorage.getItem('mcqhs2_v5')) localStorage.setItem('mcqhs2_v5', value);
            }, initialState);
            await page.goto(site);
            assert.equal(await page.locator('[data-chapter]').count(), 14);
            assert.deepEqual((await page.locator('[data-chapter] h3').allTextContents())
              .map(name => +name.match(/^Bài (\d+)/)[1]), [...Array(14)].map((_, i) => i + 1));
            assert.match(await page.locator('#studyTotal').innerText(), /0\/980/);
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
            const { lesson, topic, key, explanation, tip } = await page.evaluate(() => ({
              lesson: QUESTIONS[0].lesson, topic: topicFor(QUESTIONS[0]), key: getKey(QUESTIONS[0]),
              explanation: M1_BANK[0].original.explanation, tip: M1_BANK[0].original.tip
            }));
            const goBack = () => page.locator('#studyBackBtn').click();
            await action(page, 'all', lesson).click();
            assert.equal((await progress(page)).learning.ids.length, 70);
            const wrong = select(page, key === 'A' ? 'B' : 'A');
            if (options.hasTouch) await wrong.tap(); else await wrong.click();
            assert.match(await page.locator('#feedback').innerText(), /Chưa đúng/);
            await page.locator('#focusExplainBtn').click();
            const explained = await page.locator('#explanationPanel').innerText();
            assert.ok(explained.includes(explanation));
            assert.ok(explained.includes(tip));
            await page.locator('#markBtn').click();
            await page.locator('#nextBtn').click();
            await goBack();
            await page.reload();
            await page.locator('[data-learning-resume]').click();
            assert.equal((await progress(page)).learning.current, 2);
            await goBack();
            await page.locator('[data-mode="review"]').click();
            await action(page, 'wrong', 'all').click();
            assert.deepEqual((await progress(page)).learning.ids, [1]);
            await goBack();
            await action(page, 'wrong', lesson).click();
            assert.deepEqual((await progress(page)).learning.ids, [1]);
            await goBack();
            const topicButton = action(page, 'wrong', topic);
            await topicButton.locator('xpath=ancestor::details[1]').locator('summary').click();
            await topicButton.click();
            await select(page, key).click();
            assert.deepEqual((await progress(page)).wrong, []);
            assert.equal((await progress(page)).wrongHistory[1].corrected, 1);
            await goBack();
            await page.locator('[data-mode="study"]').click();
            await action(page, 'random', 'all').click();
            const ids = (await progress(page)).learning.ids;
            assert.equal(new Set(ids).size, 980);
            await goBack();
            await page.locator('[data-mode="stats"]').click();
            assert.match(await page.locator('#statsContent').innerText(), /1 lượt sai.*1 câu từng được khắc phục/);
            await page.locator('[data-mode="flashcards"]').click();
            await page.locator('#flashFlip').click();
            assert.equal(await page.locator('#flashBack').isVisible(), true);
            await page.locator('[data-mode="answers"]').click();
            assert.match(await page.locator('#answerCount').innerText(), /980.*980.*0/);
            await page.locator('#answerSearch').fill('980');
            assert.equal(await page.locator('#answerList article').count(), 1);
            await page.locator('[data-mode="exam"]').click();
            await page.locator('#examCount').selectOption('10');
            await page.locator('#examTopic').selectOption(lesson);
            await page.locator('#examAction').click();
            const exam = await progress(page);
            assert.equal(exam.examIds.length, 10);
            assert.ok(exam.examIds.every(id => id >= 1 && id <= 70));
            const answer = await page.evaluate(() => getKey(qBy(S.current)));
            await select(page, answer).click();
            await page.locator('#examAction').click();
            assert.match(await page.locator('.result-score').innerText(), /1\/10/);
            await page.locator('[data-mode="settings"]').click();
            await page.locator('#themeBtn').click();
            assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
            await page.locator('#settingsArea summary').click();
            const downloadEvent = page.waitForEvent('download');
            await page.locator('#exportProgress').click();
            const exported = await (await downloadEvent).path();
            const backup = JSON.parse(await readFile(exported));
            assert.equal(backup.bank, 'cuoikihoasinh-m1-980');
            await page.locator('#resetBtn').click();
            assert.deepEqual((await progress(page)).answers, {});
            await page.locator('#backupFile').setInputFiles(exported);
            await page.waitForFunction(() =>
              JSON.parse(localStorage.getItem('cuoikihoasinh:v2:progress')).answers['1'] != null);
            assert.equal((await progress(page)).answers['1'], key);
            await page.locator('#backupFile').setInputFiles({
              name: 'hs2.json', mimeType:'application/json', buffer: Buffer.from(JSON.stringify({
                ...backup, bank: 'hoa-sinh-2-296', answers: {}
              }))
            });
            await page.waitForFunction(() => document.querySelector('#backupFile').value === '');
            assert.equal((await progress(page)).answers['1'], key);
            await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
            assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope), site);
            online = false;
            await page.reload();
            assert.equal(await page.locator('#settingsArea').isVisible(), true);
            assert.equal(await page.evaluate(() => localStorage.getItem('mcqhs2_v5')), initialState);
            assert.deepEqual(errors, []);
          } finally {
            online = true;
            await context.close();
          }
        });
      }
    } finally { await browser.close(); }
  });
}
