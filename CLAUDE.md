# location-tracker

폰의 위치를 계속 기록해서 "어디에 얼마나 머물렀는지"를 보여 주는 안드로이드 앱이다. 기록은 폰 안에만 저장한다. 화면은 React(TypeScript)로 만들고, Capacitor(웹 화면을 안드로이드 앱 안에서 실행하게 해 주는 도구)로 감쌌다. 위치 수집과 홈 화면 위젯은 Java로 직접 만들었다.

## 응답 방식

- 한국어로 답한다.
- 컴퓨터공학 1학년도 이해할 수 있게 설명한다. 비유는 쓰지 않는다.

## 배포

- 지금은 구글 플레이 테스트 기간이다. 업데이트를 구글 플레이에 반영하지 않는다(AAB 빌드·업로드·검토 전송 안 함).
- 릴리스는 GitHub에만 한다.
- 구글 플레이에 정식 출시된 뒤, 그동안 GitHub 버전에서 수정한 내용을 구글 플레이에 올린다.
- 릴리스를 요청받으면 `.claude/skills/release/SKILL.md`를 그대로 따른다.

## 작업 시작할 때

지금 상태는 이 문서에 적지 않는다. 아래 명령으로 확인한다.

```bash
git status && git log --oneline -15
gh issue list          # 할 일. P1(필수) > P2 > P3
gh pr list
gh release view        # 사용자가 지금 받는 버전
```

설계 이유는 `docs/adr/README.md`(결정 기록 목록)에서 찾는다.

## 폴더 구조

| 위치 | 내용 |
|---|---|
| `src/App.tsx` | 화면 전체의 상태(탭, 열린 창, 날짜)를 가진다. 화면 이동 라이브러리는 없다 |
| `src/features/<기능>/` | 기능별 화면과 계산. 테스트 파일은 대상 옆에 `*.test.ts(x)` |
| `src/db/` | SQL을 실행하는 코드. 연결과 표 정의는 `client.ts` |
| `src/lib/` | 여러 기능이 함께 쓰는 작은 함수 |
| `src/components/` | 여러 기능이 함께 쓰는 화면 조각 |
| `src/i18n/` | 언어별 문구 14개. `ko.ts`가 기준이다 |
| `android/app/src/main/` | 위치 수집 서비스, 위젯, 화면과 Java를 잇는 플러그인 |
| `android/app/src/github/`, `store/` | 배포처별로 다른 코드(ADR-022). `store`에는 앱 내 업데이트가 없다 |
| `server/` | 버그 신고를 GitHub 이슈로 만드는 Cloudflare Worker |
| `testdata/` | TypeScript와 Java의 계산 결과를 비교하는 데이터 |
| `docs/` | 사용 안내, 개인정보처리방침, 스토어 자료, `adr/` |

## 기록이 처리되는 순서

1. `LocationCollectorService.java`가 위치를 받아 안드로이드 쪽 DB에 쌓는다(앱 화면이 꺼져 있어도 동작).
2. 앱이 `features/collector/drainBacklog.ts`로 쌓인 좌표를 앱 DB(SQLite)의 `points` 표에 옮긴다.
3. `features/stays/`가 좌표로 머문 곳을 계산해 `stays` 표에 저장한다.
4. 화면은 React Query로 읽는다. 기록을 바꾼 뒤에는 `invalidateQueries({ queryKey: [TIMELINE] })` 한 번으로 다시 읽는다.

## 명령

```bash
npm install
npm run dev     # 브라우저에서 확인. 주소 뒤에 ?demo를 붙이면 예시 기록이 나온다
npm test        # 화면·계산·서버 테스트
npm run lint
npm run build
```

안드로이드 빌드는 JDK 21.0.13 이상을 지정해야 한다(SDKMAN 기본값인 21.0.4 graal은 실패한다).

```bash
npm run build && npx cap sync android
cd android
export JAVA_HOME=~/.sdkman/candidates/java/21.0.13.1+2-tem
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
./gradlew testGithubDebugUnitTest testStoreDebugUnitTest
./gradlew assembleGithubDebug
```

- Gradle은 8.14.3을 유지한다. 9.x로 바뀌어 있으면 IDE 확장이 바꾼 것일 수 있다. 사용자에게 알리고 되돌린다.
- `adb`는 `$ANDROID_HOME/platform-tools/adb`에 있다.
- 장소 이름 추천에는 `.env`의 `VITE_KAKAO_REST_KEY`가 필요하다. `.env`는 커밋하지 않으며, 새 worktree에는 없다.

## 코드를 바꿀 때 함께 바꿔야 하는 것

| 바꾸는 것 | 함께 할 일 |
|---|---|
| 체류 계산(`detectStays.ts`, `recomputeStays.ts`) | `StayDetector.java`·`PlaceTimeline.java`도 같게 고친다. `npx vitest run stayParity -u`로 결과 파일을 갱신하고 Android 테스트를 실행한다(ADR-024) |
| 화면 문구 | `src/i18n/`의 14개 언어 모두. 위젯·알림 문구는 `res/values*/strings.xml`도 |
| DB 표 | `SCHEMA_V1`·`V2`는 고치지 않는다. 다음 버전 SQL을 새로 추가한다 |
| localStorage 새 키 | `src/lib/storage.ts`의 `StorageKey`와 ADR-011 |
| 안드로이드 라이브러리 추가·업데이트 | 라이선스 오류가 나면 `android/licenses/libraries.json`(ADR-025) |
| 개인정보처리방침 | 한국어·영어 두 파일과 시행일 |
| 판단이 갈리는 설계 결정 | `docs/adr/`에 새 문서(두괄식: 상태·결정·대가)와 목록 한 줄 |

DB를 쓰는 테스트는 `db/testDb`를 **첫 번째 import**로 둔다. 그래야 폰과 같은 SQL이 실행된다.

## 코드 작성 원칙

- 요청받은 것만 구현한다. 코드는 적을수록 좋다. 언어·프레임워크·기존 코드에 있는 기능은 다시 만들지 않는다.
- 구현이 하나뿐인 인터페이스나 팩토리는 만들지 않는다.
- 동작을 바꾸면 테스트를 작성하고 실행한다. 버그는 재현하는 테스트가 먼저 실패하는 것을 확인한 뒤 고친다.
- 테스트를 지우거나 조건을 약하게 바꿔 통과시키지 않는다. 실행하지 못한 검증은 "검증하지 못했다"고 말한다.
- 주석은 "왜 이렇게 했는지"를 한국어로 짧게 적는다.

## 일하는 순서

1. GitHub 이슈를 읽는다. 완성 조건이 본문에 있을 수 있다.
2. 화면 모양이 달라지는 일은 HTML 시안을 여러 개 보여 주고 사용자가 고른 뒤 구현한다.
3. `main`에서 브랜치를 만든다: `feat/…`, `fix/…`, `docs/…`, `test/…`, `release/vX.Y.Z-beta`.
4. 커밋 메시지는 `feat: 무엇을 했는지 (#이슈번호)` 형식의 한국어다.
5. PR 본문은 `## 변경 내용`, `## 검증 방법`, `Closes #번호` 순서로 쓴다. 검증 방법에는 실제로 실행한 명령과 결과를 적는다.
6. CI(`.github/workflows/ci.yml`)가 통과해야 한다.
7. **커밋·푸시·머지·릴리스는 사용자가 요청할 때만 한다.** 머지는 merge commit으로 한다.
8. 테스트·빌드 통과와 실제 폰 확인은 다르다. 폰에서 보지 않았으면 그렇게 보고한다.

## 반드시 지킬 것

- **사용 중인 폰의 앱을 지우지 않는다.** 위치 기록이 삭제된다. 덮어 설치하기 전에는 기록을 백업한다.
- 실제 위치 기록(백업 파일, 좌표가 보이는 사진)을 저장소·이슈·외부 서비스에 올리지 않는다. 저장소는 공개 상태다. 캡처에는 `?demo` 기록을 쓴다.
- 서명 키, `.env`, 인증 키는 커밋하지 않는다.
- 라이선스는 PolyForm Noncommercial이다. "오픈소스"가 아니라 "소스 공개"라고 쓴다.

## 사용자가 이미 정한 것 (다시 제안하지 않는다)

- 목록을 아래 메뉴가 가리면 안 된다. 메뉴를 목록 위에 겹쳐 띄우지 않는다.
- 지도 위에 새 버튼을 올리지 않는다.
- 광고를 넣지 않는다. 후원 링크는 삭제했다.
- 버그 신고는 로그인 없이, 입력과 누르는 횟수를 적게 한다. 신고 이미지에 가리기·크게 보기 기능은 없다.
- 새 빨간 점 안내는 글자 바로 옆에 둔다(ADR-017).
- 선택 표시가 움직일 때는 380ms, `cubic-bezier(.45, 0, .2, 1.15)`.
- 통계 카드는 요약이 맨 위, 머문 곳이 두 번째다.
- README는 사진·GIF와 짧은 문구만 둔다. 자세한 설명은 `docs/02_자세한_안내.md`에 쓴다.
- 24시간 수집 측정은 사용자가 먼저 말하기 전에는 묻지 않는다.
