import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { startBrowser } from './browser.mjs';

let browser;
before(async () => {
  browser = await startBrowser();
});
after(async () => {
  await browser?.close();
});

async function openSettings(page) {
  await page.eval(`document.querySelector('.topbar-tail button:last-child').click()`);
  await page.waitFor(`!!document.querySelector('.language-switch button:not(:disabled)')`);
}
async function chooseLanguage(page, language) {
  await page.eval(
    `document.querySelector('.language-switch button[lang="${language === 'en' ? 'en' : 'zh-CN'}"]').click()`,
  );
  await page.waitFor(
    `document.documentElement.lang === '${language === 'en' ? 'en-US' : 'zh-CN'}' && !document.querySelector('.language-switch button:disabled')`,
  );
}
async function closeSettings(page) {
  await page.eval(`document.querySelector('.settings-sheet .dialog-close').click()`);
  await page.waitFor(`!document.querySelector('.settings-sheet')`);
}
async function createMeeting(page, title) {
  await page.eval(`__ui.type('#meeting-title', ${JSON.stringify(title)}); __ui.click('新建会议')`);
  await page.waitFor(`!!document.querySelector('.dock [class*="key-record"]')`);
}
async function transcribe(page) {
  await page.eval(`__ui.click('开始录音')`);
  await page.eval(`__ui.click('已告知，开始录音')`);
  await page.waitFor(`__ui.status() === '录音中'`);
  await page.eval(`__ui.click('停止录音')`);
  await page.waitFor(`__ui.status() === '转写完成'`);
  await page.waitFor(`__ui.text().includes('暂无纪要内容')`);
}
async function screenshot(page, name) {
  const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`/private/tmp/turnnote-language-${name}.png`, Buffer.from(data, 'base64'));
}

test('switches all settings labels and accessibility text, preserving the existing glass controls', async () => {
  const page = await browser.open();
  await openSettings(page);
  await screenshot(page, 'zh-desktop');
  const before = await page.eval(`__ui.api.settings.get().then(r => r.value)`);
  await chooseLanguage(page, 'en');
  assert.deepEqual(await page.eval(`__ui.api.settings.get().then(r => r.value)`), {
    ...before,
    uiLanguage: 'en',
  });
  assert.equal(
    await page.eval(`document.querySelector('#settings-title').textContent`),
    'Settings',
  );
  assert.equal(
    await page.eval(
      `document.querySelector('.topbar-tail button:last-child').getAttribute('aria-label')`,
    ),
    'Settings',
  );
  assert.equal(
    await page.eval(
      `document.querySelector('.language-switch [lang=en]').getAttribute('aria-pressed')`,
    ),
    'true',
  );
  assert.equal(
    await page.eval(
      `document.querySelector('.language-switch [lang="zh-CN"]').getAttribute('aria-pressed')`,
    ),
    'false',
  );
  const copy = await page.eval(
    `document.querySelector('.settings-sheet').innerText.replace('中文', '')`,
  );
  assert.doesNotMatch(copy, /\p{Script=Han}/u);
  assert.match(copy, /Interface language/);
  assert.match(copy, /Transcription language/);
  await screenshot(page, 'en-desktop');

  for (const width of [380, 640]) {
    await page.send('Emulation.setDeviceMetricsOverride', {
      width,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await page.waitFor(`window.innerWidth === ${width}`);
    const layout = await page.eval(`(() => {
      const sheet = document.querySelector('.settings-sheet');
      const toggle = document.querySelector('.language-switch');
      return {
        fits: sheet.scrollWidth <= sheet.clientWidth,
        buttonsFit: [...toggle.children].every(b => b.getBoundingClientRect().right <= sheet.getBoundingClientRect().right),
        glass: getComputedStyle(sheet).backdropFilter,
      };
    })()`);
    assert.equal(layout.fits, true, `settings overflow at ${width}px`);
    assert.equal(layout.buttonsFit, true);
    assert.notEqual(layout.glass, 'none');
    await screenshot(page, `en-${width}`);
  }
  await chooseLanguage(page, 'zh');
  assert.equal(await page.eval(`document.querySelector('#settings-title').textContent`), '设置');
  assert.deepEqual(page.errors, []);
});

test('switching during recording keeps the session, timer and meeting title intact', async () => {
  const page = await browser.open();
  await createMeeting(page, '设置');
  await page.eval(`__ui.click('开始录音')`);
  await page.eval(`__ui.click('已告知，开始录音')`);
  await page.waitFor(`__ui.status() === '录音中'`);
  await page.eval(`void (window.savedDock = document.querySelector('.dock'))`);
  await openSettings(page);
  await chooseLanguage(page, 'en');
  await closeSettings(page);
  assert.equal(await page.eval(`savedDock === document.querySelector('.dock')`), true);
  assert.equal(await page.eval(`document.querySelector('h2').textContent`), '设置');
  assert.equal(
    await page.eval(`document.querySelector('.meeting-status').textContent`),
    'Recording',
  );
  await page.waitFor(`document.querySelector('.dock-time').textContent !== '00:00:00'`, {
    timeout: 3000,
  });
  await page.eval(`__ui.click('Stop recording')`);
  await page.waitFor(
    `document.querySelector('.meeting-status').textContent === 'Transcription complete'`,
  );
  assert.equal(await page.eval(`__ui.calls['recording.start']`), 1);
  assert.equal(await page.eval(`__ui.calls['recording.stop']`), 1);
  assert.deepEqual(page.errors, []);
});

test('keeps unsaved note and keyword drafts and never translates meeting content', async () => {
  const page = await browser.open();
  await createMeeting(page, '中英双语 review');
  await transcribe(page);
  await page.eval(`__ui.type('#meeting-keyword', '保存'); __ui.click('添加关键词')`);
  await page.eval(`__ui.click('手动撰写纪要')`);
  const content = '设置：本周发布。 Keep this draft <b>原文</b>.';
  await page.eval(`(() => {
    const input = document.querySelector('#edit-summary');
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(input, ${JSON.stringify(content)});
    input.dispatchEvent(new Event('input', { bubbles: true }));
    window.savedEditor = document.querySelector('.note-editor');
  })()`);
  await openSettings(page);
  await chooseLanguage(page, 'en');
  await closeSettings(page);
  assert.equal(await page.eval(`savedEditor === document.querySelector('.note-editor')`), true);
  assert.equal(await page.eval(`document.querySelector('#edit-summary').value`), content);
  assert.equal(await page.eval(`document.querySelector('.keyword-chip span').textContent`), '保存');
  assert.equal(
    await page.eval(`document.querySelector('.keyword-message').textContent`),
    'Added “保存”. Save to apply.',
  );
  assert.equal(
    await page.eval(`document.querySelector('.note-editor').getAttribute('aria-label')`),
    'Edit notes',
  );
  await page.eval(`__ui.click('Save notes')`);
  await page.waitFor(`!!document.querySelector('.note-content')`);
  assert.match(
    await page.eval(`document.querySelector('.note-summary').innerText`),
    /设置：本周发布/,
  );
  assert.deepEqual(
    await page.eval(
      `[...document.querySelectorAll('.note-content h4')].map(h => h.textContent.trim())`,
    ),
    ['Summary', 'Key topics', 'Decisions', 'Open questions', 'Action items'],
  );
  await page.send('Emulation.setDeviceMetricsOverride', {
    width: 380,
    height: 800,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await page.waitFor(`window.innerWidth === 380`);
  await screenshot(page, 'en-workspace-380');
  assert.equal(
    await page.eval(
      `(() => { const canvas = document.querySelector('.canvas'); return canvas.scrollWidth <= canvas.clientWidth; })()`,
    ),
    true,
    'English meeting controls fit a narrow window',
  );
  assert.equal(
    await page.eval(`getComputedStyle(document.querySelector('.switch-state'), '::after').content`),
    '"Off"',
  );
  await screenshot(page, 'en-workspace-380');
  assert.deepEqual(page.errors, []);
});

test('a failed save keeps the original language and supports retry', async () => {
  const page = await browser.open();
  await openSettings(page);
  await page.eval(
    `__ui.faults['settings.update'] = { type: 'reject' }; document.querySelector('.language-switch [lang=en]').click()`,
  );
  await page.waitFor(`!!document.querySelector('.settings-sheet [role=alert]')`);
  assert.equal(await page.eval(`document.documentElement.lang`), 'zh-CN');
  assert.equal(await page.eval(`__ui.api.settings.get().then(r => r.value.uiLanguage)`), 'zh');
  assert.equal(
    await page.eval(
      `document.querySelector('.language-switch [lang="zh-CN"]').getAttribute('aria-pressed')`,
    ),
    'true',
  );
  await page.eval(`delete __ui.faults['settings.update']`);
  await chooseLanguage(page, 'en');
  assert.equal(await page.eval(`document.querySelector('.settings-sheet [role=alert]')`), null);
  assert.deepEqual(page.errors, []);
});

test('a pending API-key save cannot restore an older interface language', async () => {
  const page = await browser.open();
  await openSettings(page);
  await page.eval(`
    __ui.faults['settings.setApiKey'] = { type: 'hold' };
    __ui.type('#api-key', 'test-only-key');
    document.querySelector('#api-key').form.requestSubmit();
  `);
  await page.waitFor(`!!__ui.held['settings.setApiKey']?.length`);
  await chooseLanguage(page, 'en');
  await page.eval(`delete __ui.faults['settings.setApiKey']; __ui.release('settings.setApiKey')`);
  await page.waitFor(
    `document.querySelector('.key-status')?.textContent.includes('saved securely')`,
  );
  assert.equal(await page.eval(`document.documentElement.lang`), 'en-US');
  assert.equal(await page.eval(`__ui.api.settings.get().then(r => r.value.uiLanguage)`), 'en');
  assert.deepEqual(page.errors, []);
});
