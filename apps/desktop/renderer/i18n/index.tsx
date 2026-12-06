import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import type { UiLanguage } from '@shared/contracts';
import { translate, type Translate } from './translate';

const DEFAULT = { language: 'zh' as UiLanguage, locale: 'zh-CN', t: translate.bind(null, 'zh') };
const I18nContext = createContext<{ language: UiLanguage; locale: string; t: Translate }>(DEFAULT);

export function I18nProvider({
  language,
  children,
}: {
  language: UiLanguage;
  children: ReactNode;
}) {
  const value = useMemo(
    () => ({
      language,
      locale: language === 'en' ? 'en-US' : 'zh-CN',
      t: translate.bind(null, language),
    }),
    [language],
  );
  useEffect(() => {
    document.documentElement.lang = value.locale;
  }, [value.locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
