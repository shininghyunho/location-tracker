import { useEffect, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { BottomSheet } from '../../components/BottomSheet';
import { canSelfUpdate } from '../update/appUpdate';
import { UpdateButton } from '../update/UpdateButton';

// 구글 플레이는 앱 안에도 처방침 링크를 요구한다. 문서 파일 이름을 바꾸면 이 주소도 바꾼다
const PRIVACY_URL = `https://github.com/shininghyunho/location-tracker/blob/main/docs/${encodeURIComponent('03_개인정보처리방침.md')}`;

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
      <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">위치트래커</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        <p>
          <b className="text-slate-900 dark:text-slate-100">위치트래커</b>는 내가 하루 중{' '}
          <b className="text-blue-700 dark:text-blue-300">어디에 가장 오래 머무는지 기록</b>하고{' '}
          <b className="text-blue-700 dark:text-blue-300">통계</b>로 보여주는 앱이에요.
        </p>
        <p>
          모든 기록은 서버 없이{' '}
          <b className="text-emerald-700 dark:text-emerald-300">내 폰 안에만 저장</b>돼요. 다만 아래 기능을 쓸 때는
          필요한 내용을 밖으로 보내요.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>지도를 볼 때: 보고 있는 지역을 OpenStreetMap에</li>
          <li>주변 장소 추천을 누를 때: 그 장소의 좌표를 카카오에</li>
          <li>버그 신고를 보낼 때: 신고 내용을 GitHub에 (누구나 볼 수 있어요)</li>
        </ul>
        <p>
          <b className="text-blue-700 dark:text-blue-300">구글 지도의 타임라인</b> 기록을 가져와서
          이어볼 수도 있어요.
        </p>
      </div>
      <div className="mt-4 border-t border-slate-900/10 pt-3 text-xs text-slate-600 dark:border-white/10 dark:text-slate-400">
        {canSelfUpdate() ? <UpdateButton version={version} /> : <p>버전 {version}</p>}
        <a
          href="https://github.com/shininghyunho/location-tracker"
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-block text-blue-700 underline dark:text-blue-300"
        >
          github.com/shininghyunho/location-tracker
        </a>
        <a
          href={PRIVACY_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-1 block w-fit py-1 text-blue-700 underline dark:text-blue-300"
        >
          개인정보처리방침
        </a>
        <button
          type="button"
          onClick={onLicenses}
          className="mt-1 block w-fit py-1 text-blue-700 underline dark:text-blue-300"
        >
          외부 라이브러리 라이선스
        </button>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="mt-5 w-full glass-button glass-press rounded-full py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200"
      >
        닫기
      </button>
    </BottomSheet>
  );
}
