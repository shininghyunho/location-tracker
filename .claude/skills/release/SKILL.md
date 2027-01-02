---
name: release
description: location-tracker의 새 버전을 GitHub 릴리스로 올린다. 사용자가 "릴리스"를 요청했을 때만 사용한다.
---

# GitHub 릴리스

구글 플레이에는 올리지 않는다(CLAUDE.md의 배포 규칙). 조건의 이유는 `docs/adr/031-앱-내-업데이트-방식.md`와 `035-패키지와-서명키-통일.md`에 있다.

앱은 GitHub의 최신 릴리스를 보고 스스로 업데이트한다. 아래 조건이 하나라도 어긋나면 사용자가 업데이트하지 못한다.

## 1. 버전 올리기

릴리스할 PR들이 `main`에 머지된 상태에서 시작한다. `X.Y.Z-beta`는 새 버전이다.

```bash
git switch main && git pull
git switch -c release/vX.Y.Z-beta
npm version X.Y.Z-beta --no-git-tag-version   # package.json, package-lock.json
```

`android/app/build.gradle`에서 `versionName`을 같은 값으로, `versionCode`를 1 올린다.

## 2. 빌드

`.env`가 있는 원래 저장소 폴더에서 빌드한다. worktree에는 `.env`가 없어 장소 추천이 빠진 APK가 만들어진다.

```bash
export JAVA_HOME=~/.sdkman/candidates/java/21.0.13.1+2-tem
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
npm install && npm run lint && npm test && npm run build && npx cap sync android &&
(cd android && ./gradlew testGithubDebugUnitTest testStoreDebugUnitTest assembleGithubRelease)
```

- 명령이 중간에 실패하면 멈춘다. 웹 빌드가 실패해도 예전 `dist`가 담긴 APK가 만들어진 적이 있다.
- 서명 정보는 `~/keystores/location-tracker/app-signing.properties`에 있다.
- 결과 파일: `android/app/build/outputs/apk/github/release/app-github-release.apk`. `debug` 폴더의 APK를 첨부하지 않는다.

## 3. 확인

```bash
cp android/app/build/outputs/apk/github/release/app-github-release.apk /tmp/location-tracker-vX.Y.Z-beta.apk
$ANDROID_HOME/build-tools/36.0.0/apksigner verify --print-certs /tmp/location-tracker-vX.Y.Z-beta.apk
grep -E 'versionCode|versionName' android/app/build/outputs/apk/github/release/output-metadata.json
```

- 인증서 SHA-256이 `244d51db`로 시작하고 `ebfd2605`로 끝나야 한다. 다르면 올리지 않는다.
- 버전이 1단계에서 정한 값과 같아야 한다.

## 4. 머지와 게시

1. `chore: vX.Y.Z-beta`로 커밋하고 PR을 만든다. CI 통과 후 머지한다.
2. 태그는 `v` + `versionName`, APK는 하나만 첨부한다. **Pre-release로 표시하지 않는다.**

```bash
git switch main && git pull
gh release create vX.Y.Z-beta /tmp/location-tracker-vX.Y.Z-beta.apk --target main --title vX.Y.Z-beta --notes-file <설명 파일>
```

설명은 직전 릴리스(`gh release view`)의 형식을 따른다: 필요한 주의 문구, `## 바뀐 점`(사용자가 알아볼 말, PR 번호), `## 설치`.

## 5. 게시 직후

`README.md`와 `README.en.md`의 APK 직접 링크 4곳을 새 버전으로 바꾸고 `docs: README 다운로드 링크를 vX.Y.Z-beta로 갱신`으로 `main`에 반영한다. 게시 전에 바꾸면 링크가 열리지 않는다.

지원 언어가 늘었다면 두 README의 언어 수와 `docs/resource/language.png`, `docs/02`의 언어 목록도 바꾼다.

## 6. 확인과 보고

```bash
gh release view --json tagName,isPrerelease,assets
curl -sIL <APK 주소> | grep -i '^HTTP' | tail -1   # 200
```

폰에서 확인하지 않은 항목은 "확인하지 않았다"고 적어 보고한다.
