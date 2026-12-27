import { useEffect, useState } from 'react';
import { countPoints } from '../../db/points';
import { appLog } from '../../lib/appLog';

const KEY = 'importHint';

// 첫 설치인지는 첫 실행 때 한 번만 정해 저장한다 — 매번 기록 유무로 판단하면 수집을 시작하자마자 안내가 사라진다.
// 저장값이 없는데 기록이 있으면 이 기능이 생기기 전부터 쓰던 사용자라 안내하지 않는다
export async function resolveImportHint(): Promise<boolean> {
  const saved = localStorage.getItem(KEY);
  if (saved !== null) return saved === 'show';
  const show = (await countPoints()) === 0;
  // 기록을 세는 사이에 안내를 열어 'done'이 저장됐으면 덮어쓰지 않는다
  if (localStorage.getItem(KEY) !== null) return false;
  localStorage.setItem(KEY, show ? 'show' : 'done');
  return show;
}

export function dismissImportHint() {
  localStorage.setItem(KEY, 'done');
}

// 메뉴 버튼 → '가져오기' 항목으로 이어지는 빨간 점의 표시 여부. 가져오기 안내를 한 번 열면 끝난다
export function useImportHint() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    resolveImportHint()
      .then(setShow)
      .catch((err) => appLog('error', 'importHint', String(err)));
  }, []);
  const dismiss = () => {
    dismissImportHint();
    setShow(false);
  };
  return { show, dismiss };
}
