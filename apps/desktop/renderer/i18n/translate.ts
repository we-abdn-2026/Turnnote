import type { UiLanguage } from '@shared/contracts';
import { english } from './catalog';

export type MessageKey = keyof typeof english;
export type MessageParams = Readonly<Record<string, string | number>>;
export interface UiMessage {
  key: MessageKey;
  params?: MessageParams;
}
export type UiText = string | UiMessage;
export type Translate = (text: UiText, params?: MessageParams) => string;

/** 状态里保留消息及参数，在显示时翻译，切换语言不会留下旧语言的提示。 */
export function message(key: MessageKey, params?: MessageParams): UiMessage {
  return { key, params };
}

export function translate(language: UiLanguage, text: UiText, params?: MessageParams): string {
  const key = typeof text === 'string' ? text : text.key;
  const values = typeof text === 'string' ? params : text.params;
  const template =
    language === 'en' && Object.hasOwn(english, key) ? english[key as MessageKey] : key;
  // 一次替换；参数是用户内容，不再次解析或翻译，也不解释 $& 等替换元字符。
  return template.replace(/\{([a-zA-Z][a-zA-Z0-9]*)\}/g, (token, name: string) =>
    values && Object.hasOwn(values, name) ? String(values[name]) : token,
  );
}
