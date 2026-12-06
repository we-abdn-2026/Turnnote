import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const { window } = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost/',
});
for (const key of ['window', 'document', 'navigator'])
  Object.defineProperty(globalThis, key, { value: window[key], configurable: true });
const { document } = window;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const { act, createElement, StrictMode } = await import('react');
const { createRoot } = await import('react-dom/client');
const { App, createMockApi, createMockRecording } = await import('../out/tests/runtime.mjs');

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}
async function until(predicate) {
  for (let i = 0; i < 100; i++) {
    if (predicate()) return;
    await settle();
  }
  assert.fail('UI did not settle');
}
async function mount(t, api) {
  window.turnnote = api;
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  let mounted = true;
  const close = async () => {
    if (mounted) await act(async () => root.unmount());
    mounted = false;
    container.remove();
  };
  t.after(close);
  await act(async () =>
    root.render(
      createElement(
        StrictMode,
        null,
        createElement(App, { recordingFactory: createMockRecording }),
      ),
    ),
  );
  await settle();
  return { container, close };
}

test('startup and remount restore the saved language, even when the provider catalog is unavailable', async (t) => {
  const api = createMockApi();
  await api.settings.update({ uiLanguage: 'en', transcriptionLanguage: 'zh' });
  api.providers.list = async () => {
    throw new Error('unavailable');
  };
  const first = await mount(t, api);
  await until(() => document.documentElement.lang === 'en-US');
  assert.match(first.container.textContent, /No meeting open/);
  assert.equal(
    first.container.querySelector('.topbar-tail button:last-child').getAttribute('aria-label'),
    'Settings',
  );
  await first.close();
  const second = await mount(t, api);
  await until(() => document.documentElement.lang === 'en-US');
  assert.match(second.container.textContent, /No meeting open/);
  assert.equal((await api.settings.get()).value.transcriptionLanguage, 'zh');
});

test('a late startup response cannot undo a language changed in settings', async (t) => {
  const api = createMockApi();
  const getSettings = api.settings.get;
  const old = await getSettings();
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  let startupCalls = 0;
  api.settings.get = () => (++startupCalls <= 2 ? held : getSettings());
  const { container } = await mount(t, api);
  await act(async () => container.querySelector('.topbar-tail button:last-child').click());
  await until(() => !!container.querySelector('.language-switch button:not(:disabled)'));
  await act(async () => container.querySelector('.language-switch [lang=en]').click());
  await until(() => document.documentElement.lang === 'en-US');
  await act(async () => release(old));
  await settle();
  assert.equal(document.documentElement.lang, 'en-US');
  assert.equal((await getSettings()).value.uiLanguage, 'en');
});
