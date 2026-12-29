// 오버레이는 설계상 한 번에 하나만 — union 하나로 동시 열림을 타입 수준에서 차단. null = 아무것도 안 열림
export type Overlay =
  | 'calendar'
  | 'importGuide'
  | 'backup'
  | 'batteryRationale'
  | 'permRationale'
  | 'collector'
  | 'about'
  | 'licenses'
  | 'theme'
  | 'language'
  | 'storage'
  | 'report'
  | null;
