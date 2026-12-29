import { Capacitor, registerPlugin } from '@capacitor/core';
import { getLanguageChoice } from './index';
import type { Language } from './index';

const AppLanguage = registerPlugin<{ set(options: { language?: Language }): Promise<void> }>(
  'AppLanguage',
);

// 위젯과 알림은 안드로이드가 그리므로 고른 언어를 알려 준다. language가 없으면 폰의 언어를 따른다
export function syncNativeLanguage(): void {
  if (!Capacitor.isPluginAvailable('AppLanguage')) return;
  const choice = getLanguageChoice();
  void AppLanguage.set(choice === 'system' ? {} : { language: choice });
}
