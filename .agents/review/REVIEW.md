<!--
근거 요약 (초안, 2026-12-08)
- 지난 지적: `pr_review.py mine-findings` 결과 24건(PR 6개: #17·#20~#24, 2026-12-03~12-08). 고침 22 · 반박 받아들임 2.
  범주: nit 7, requirement_mismatch 4(하네스 PR #17), error_handling 4, regression 3, correctness 3, auth 1, security 1, test_gap 1.
- 고친 지적이 2번 이상인 묶음: 작업 중(busy) 상태 버튼·입력 잠금(#20·#21·#22·#23, nit 포함 6건), 오류 문구·재시도 안내(#22·#24, 4건),
  하네스 문서의 옛 표현 잔여(#17, 4건).
- 반박이 받아들여진 지적: #20 G1(소식 메뉴 권한 생략 — 역할이 둘뿐이라 같은 결과, 최종 권한은 Backend), #21 G2(CI 밖 e2e가 main에서도 이미 깨짐).
- 규칙 파일: AGENTS.md "반복 실수" 표의 "없음(판단 필요) — AI 리뷰" 행(feature-first 경계, 역할 중심 주석), "프로젝트 규칙"(JSDoc 대상),
  docs/architecture.md(경계·상태 소유). .agents/rules/에는 git·AI 절차만 있다.
-->
# mate-admin 리뷰 기준

공통 체크리스트에 더해 이 저장소에서 특히 본다. SvelteKit 정적 SPA이고 최종 권한 판단은 Backend가 한다(docs/architecture.md).

## 1. 요청 중 상태와 입력 보존

지난 지적에서 가장 많이 고친 묶음이다(#20·#21·#22·#23·#24).
- 요청(저장·발행·게시 중단·비밀번호 변경)이 진행 중일 때 다른 버튼과 입력란도 막혀 있는가. 제출 버튼만 막고 다른 동작이 열려 있지 않은가.
- 서버 응답이 화면 입력을 덮어쓸 때 저장하지 않은 입력이 경고 없이 사라지지 않는가(#20: 게시 중단 성공 후 `$effect.pre`가 입력란을 덮음).
- 같은 동작을 두 번 실행하지 않도록 함수 안에서도 진행 중 여부를 확인하는가(버튼 비활성화에만 기대지 않음, #22 nit).
- 진행 중 문구가 실제 진행 중인 동작과 맞는가(#20 nit: 발행 중에 '저장 중…').

## 2. 오류 상태와 안내

- 실패 종류마다 안내가 맞는가: 조회 실패와 저장 실패, 세션 만료(401)와 일반 실패, 입력 형식 오류와 통신 오류를 섞지 않는가(#22 G1, #24 G1).
- 안내가 시키는 행동을 화면에서 할 수 있는가(#22 G2: "다시 불러오세요"인데 버튼이 없음). 반대로 입력 오류에 '다시 불러오기'를 보여 입력을 지우지 않는가(#22 nit).
- 응답 값 검사가 빠진 필드(`undefined`)와 `null`을 구분하는가(#22 G3). 계약과 다른 응답을 정상으로 받지 않는가.
- route `load`의 권한 확인·조회 실패 처리를 단위 테스트하는가(#22 G4).

## 3. 로그인·이동 경로

- 로그인 뒤 이동 주소(`returnTo`)는 정리한 뒤의 경로로 다시 검사하는가(`//`, `/\`로 시작하는 외부 주소, 잘못된 값의 예외, #21 G1 security).
- 이동 파라미터 이름을 바꾸면 그 주소를 만드는 다른 화면도 같이 바뀌었는가(#21 C1: `redirect` → `returnTo`).
- 쿼리에서 받은 값으로 일반 객체를 바로 조회하지 않는가(프로토타입 속성 이름, #21 nit).

## 4. Backend API 계약

- 요청·응답 필드와 오류 코드가 Backend Swagger(`mate-backend`의 `swagger-readonly/admin.json`, 사용자 API는 `app.json`)와 맞는가(AGENTS.md "기록 위치").
- 오류 코드별 분기(예: 409 `NEWS003`)가 Backend 오류 코드 이름과 같은가.
- API 호출과 서버 상태는 feature(`src/lib/features/<기능>/api`, `domain`)에 두고 `+page.svelte`에 쌓지 않는다(docs/architecture.md, AGENTS.md AI 리뷰 행).
- 새로 만들거나 의미를 바꾼 route load·API·상태 정책·event handler에는 역할 중심 한국어 JSDoc이 있는가(AGENTS.md "프로젝트 규칙").

## 5. 하네스 문서(`AGENTS.md`, `.agents/**`)

- 다른 저장소(Backend)에서 옮겨 온 문구(Gradle 잠금, Spring, `origin/dev`, Linear)가 남아 있지 않은가(#17, 4건 고침).
- 하네스 PR은 제품 CI가 돌지 않는다. `.prettierignore`가 `/.agents/`와 `/AGENTS.md`를 빼므로 그 밖의 하네스 파일(`CLAUDE.md`, `.github/pull_request_template.md`, ESLint 대상 스크립트)만 `pnpm lint` 규칙을 통과하는지 본다(#17 G1). `AGENTS.md`·`.agents/**`의 Prettier 포맷은 지적하지 않는다.

## 지적하지 않는다

- 두 역할(최고 관리자·운영자)이 모두 쓰는 메뉴·화면(메이트 소식 등)에 화면 쪽 권한 검사를 따로 두지 않은 것. 최종 권한은 Backend가 판단한다(#20 G1 반박 수용).
  한 역할만 쓰는 화면(관리자 계정 관리처럼 `rolePermissions`에서 최고 관리자에게만 있는 `ADMIN_ACCESS_MANAGE`)은 이 예외가 아니다. 그런 메뉴·화면이 권한 없는 역할에 열리면 지적한다. 새 역할이 생기는 PR이면 다시 본다.
- CI에서 돌지 않는 Playwright e2e가 base에서도 이미 깨져 있는 경우(#21 G2 반박 수용). 이 PR이 새로 깨뜨린 것만 지적한다.
- CI가 강제하는 것: `pnpm check`(타입·Svelte), `pnpm lint`(Prettier·eslint).
  `guard commit`(PR 크기·key·증거)은 CI가 아니라 작성자가 커밋 전에 돌리는 로컬 검사다. 크기·key·증거 누락은 리뷰어가 직접 본다.
