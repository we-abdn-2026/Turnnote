import assert from 'node:assert/strict';
import test from 'node:test';
import {
  english,
  translate,
  message,
  errorMessages,
  createMockApi,
} from '../out/tests/runtime.mjs';

const tokens = (text) => [...new Set(text.match(/\{[a-zA-Z][a-zA-Z0-9]*\}/g) ?? [])].sort();

test('English catalog is complete for safe errors and preserves interpolation parameters', () => {
  for (const [key, value] of Object.entries(english)) {
    assert.ok(value.trim(), key);
    assert.doesNotMatch(value, /\p{Script=Han}/u, key);
    assert.deepEqual(tokens(value), tokens(key), key);
  }
  for (const source of Object.values(errorMessages)) {
    assert.ok(Object.hasOwn(english, source), source);
    assert.notEqual(translate('en', source), source);
  }
});

test('messages switch language at render time and treat interpolated user content literally', () => {
  const title = '设置 <script>$& {p1}</script>';
  const notice = message('已保存 {p0}。', { p0: title });
  assert.equal(translate('zh', notice), `已保存 ${title}。`);
  assert.equal(translate('en', notice), `Saved ${title}.`);
  assert.equal(translate('en', 'Unknown message'), 'Unknown message');
  assert.equal(translate('zh', '设置'), '设置');
});

test('mock validates interface language independently from transcription settings', async () => {
  const api = createMockApi();
  const before = (await api.settings.get()).value;
  assert.equal(before.uiLanguage, 'zh');
  assert.equal((await api.settings.update({ uiLanguage: 'en' })).value.uiLanguage, 'en');
  assert.equal(
    (await api.settings.get()).value.transcriptionLanguage,
    before.transcriptionLanguage,
  );
  const saved = (await api.settings.get()).value;
  for (const uiLanguage of ['auto', 'fr', null, undefined, 1, 'en-US']) {
    const result = await api.settings.update({ uiLanguage, includeSystemAudio: false });
    assert.equal(result.error.code, 'INVALID_INPUT');
    assert.deepEqual((await api.settings.get()).value, saved);
  }
});
