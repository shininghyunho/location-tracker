import { useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { BottomSheet } from '../../components/BottomSheet';
import { canSelfUpdate } from '../update/appUpdate';
import { UpdateButton } from '../update/UpdateButton';
import { RichText } from '../../components/RichText';
import { t } from '../../i18n';

// 구글 플레이는 앱 안에도 처방침 링크를 요구한다. 문서 파일 이름을 바꾸면 언어별 문구의 privacyFile도 바꾼다
const DOCS_URL = 'https://github.com/shininghyunho/location-tracker/blob/main/docs/';

interface AboutSheetProps {
  onLicenses: () => void;
  onClose: () => void;
}

export function AboutSheet({ onLicenses, onClose }: AboutSheetProps) {
  // 설치된 앱의 versionName을 그대로 표기 — 버전 올려도 문구 수정 불필요
  const [version, setVersion] = useState('');
  useEffect(() => {
    CapApp.getInfo()
      .then((info) => setVersion(info.version))
      .catch(() => setVersion('dev'));
  }, []);

  return (
    <BottomSheet onClose={onClose}>
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t.appName}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <p>
          <RichText parts={t.about.intro} boldClass="text-slate-900 dark:text-slate-100" />
        </p>
        <p>
          <RichText parts={t.about.privacy} />
        </p>
        <ul className="list-disc space-y-1 pl-5">
          {t.about.sends.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>
          <RichText parts={t.about.timeline} />
        </p>
      </div>
      <div className="mt-4 border-t border-slate-900/10 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
        {canSelfUpdate() ? <UpdateButton version={version} /> : <p>{t.about.version(version)}</p>}
        <a
          href="https://github.com/shininghyunho/location-tracker"
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-block text-blue-700 underline dark:text-blue-300"
        >
          github.com/shininghyunho/location-tracker
        </a>
        <a
          href={DOCS_URL + encodeURIComponent(t.about.privacyFile)}
          target="_blank"
          rel="noreferrer"
          className="mt-1 block w-fit py-1 text-blue-700 underline dark:text-blue-300"
        >
          {t.about.privacyPolicy}
        </a>
        <button
          type="button"
          onClick={onLicenses}
          className="mt-1 block w-fit py-1 text-blue-700 underline dark:text-blue-300"
        >
          {t.about.licenses}
        </button>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
      >
        {t.common.close}
      </button>
    </BottomSheet>
  );
}
