# 버그 신고 중계 서버

앱에서 받은 신고를 검사하고 이 저장소에 이슈로 만드는 Cloudflare Worker다. 이유는 [ADR-016](../docs/adr/016-버그신고-중계서버.md)과 [ADR-023](../docs/adr/023-버그신고-이미지.md)에 있다.

## 요청

`POST /reports`

```json
{
  "category": "record | button | screen | other",
  "message": "1000자까지, 비어 있어도 됨",
  "appVersion": "30자까지",
  "device": "100자까지",
  "errors": ["최대 20개, 하나에 300자까지"]
}
```

이미지가 있으면 `multipart/form-data`로 보낸다.

| 이름 | 값 |
|---|---|
| `report` | 위 JSON |
| `image` | JPG 파일. 하나에 1MB까지, 3개까지 |

| 응답 | 뜻 |
|---|---|
| 201 | 이슈를 만들었음. `imagesFailed`는 올리지 못한 이미지 수 |
| 400 / 413 | 형식이 틀림 / 너무 큼 |
| 429 | 요청 횟수를 넘음 |
| 502 | GitHub에 이슈를 만들지 못함 |

## 배포

1. GitHub에서 fine-grained 인증 키를 만든다. 대상은 이 저장소 하나, 권한은 **Issues: Read and write**와 **Contents: Read and write**를 준다. Contents는 이미지를 올릴 때 필요하다. 만료일이 지나면 신고가 502로 실패하므로 갱신해야 한다.
2. `server` 폴더에서 실행한다.

```bash
npx wrangler@4 login
npx wrangler@4 deploy
npx wrangler@4 secret put GITHUB_TOKEN   # 물어보면 인증 키를 붙여 넣는다
```

## 확인

테스트는 저장소 맨 위 폴더의 `npm test`에 포함된다. 로컬 실행은 `npx wrangler@4 dev --var GITHUB_TOKEN:fake`로 한다.
