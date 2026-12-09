---
# 렌즈 형식 v1(A11이 읽는다). 앞머리는 risk.yml과 같은 YAML 부분집합(agent_review/risk.py parse_yaml)이다.
# 문자열은 그대로 쓰인다(YAML 이스케이프 없음). 본문 절: "## 고르는 기준"(렌즈 고르기 호출), "## 2차 점검"(상세 리뷰), "## 근거"(사람용).
name: Backend API 계약
version: 1
category: regression
triggers:
  paths: ["src/lib/api/**", "src/lib/features/*/api/**", "src/lib/features/*/domain/**", "src/routes/**/+page.ts",
          "src/routes/**/+layout.ts", "docs/*api*.md"]
  added_lines: ["/v1/", "fetch\(", "\b(get|post|put|patch|delete|request)Json\b", "status ===? 4\d\d", "\b[A-Z]{2,5}\d{3}\b", "returnTo", "redirect",
                "X-[A-Za-z-]+", "credentials"]
---
## 고르는 기준

Backend 관리자 API를 부르는 코드나 그 응답·오류를 해석하는 코드를 더하거나 바꾸면 고른다.
- 규칙이 못 잡는 예:
  - `.svelte` 컴포넌트 안에서 응답 필드 이름이나 오류 코드 분기를 바꾼 변경(파일 경로는 `ui/`).
  - 경로·쿼리 파라미터 이름(`returnTo` 등)을 바꿔 다른 화면의 링크·이동과 어긋나는 변경.
  - mock(`src/lib/features/*/mock`)·e2e 고정값만 바뀌어 실제 계약과 달라지는 변경.
- 고르지 않는다: 스타일·문구만 바뀐 변경, 계약과 무관한 화면 내부 상태 변경.

## 2차 점검

- 이 화면이 쓰는 요청·응답 필드, 상태 코드, 오류 코드가 Backend Swagger(`mate-backend` base 브랜치의 `swagger-readonly/admin.json`)와 같은가.
  Swagger를 읽을 수 없으면 그 사실을 사람에게 넘긴다.
- 응답 검사: 필수 필드가 빠지면(`undefined`) 오류로 걸러지는가. `null` 허용 필드와 구분하는가.
- 실패 분류: 401(세션 만료), 403(권한), 404, 409(충돌, 예: `NEWS003`), 422/400(입력 오류), 5xx·통신 오류가 각각 맞는 안내와 다음 행동으로 이어지는가.
- 계약이 바뀐 이름(파라미터, 헤더, 경로)을 쓰는 다른 화면·테스트·mock도 같이 바뀌었는가(`git grep`으로 옛 이름 확인).
- API 호출과 서버 상태가 feature(`api`, `domain`)에 있고 `+page.svelte`에 새로 쌓이지 않는가(docs/architecture.md).
- 바뀐 해석 함수(응답 → 화면 값, 오류 → 문구)에 단위 테스트(`*.spec.ts`)가 있는가.

## 근거

- 지난 지적: #21 C1(로그인 이동 파라미터를 바꿨는데 마감 알림 화면 링크는 옛 이름, 고침), #21 G2(헤더·세션 경로 변경과 e2e, 반박 받아들임),
  #22 G1·G3(조회 실패에 저장 문구, `undefined`를 `null`로 받아들임, 고침), #24 G1(401을 일반 실패로 덮음, 고침), #20 nit(409 `NEWS003` 처리 중 입력 잠금).
- 규칙: AGENTS.md "기록 위치"(API 계약은 Backend Swagger), docs/architecture.md(feature-first, Backend가 최종 권한 판단), docs/admin-api.md.
