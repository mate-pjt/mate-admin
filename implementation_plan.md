# MAT-119 Admin 구현 self-audit, Inspect 인수 요약과 하네스 전용 CI

status: approved
readiness: ready
active_track: MAT-119-inspect-developer-handoff
linear_issue: MAT-119
repository: mate-admin
parent_issue: MAT-99
workflow: implement
phase: approved
baseline: origin/main@e78aacd
dependency: MAT-117

## 1. 목적

기존 로컬에 준비돼 있던 Admin implementation self-audit와 함수 문서화 계약을, 최종 Inspect 개발자 인수 요약 및 하네스 전용 CI와 하나의 하네스 PR로 전달한다.

- Implement는 승인된 UX·API 계약과 실제 Svelte diff를 근거로 self-audit을 완료한다.
- 새로 만들거나 의미를 바꾼 production 함수는 역할 중심의 한국어 JSDoc 또는 이유 주석 필요 여부를 검토한다.
- Inspect는 사용자가 전체 Svelte 코드를 다시 읽지 않아도 핵심 UI·도메인 규칙과 사용자 흐름을 5분 안에 이해할 수 있는 개발자 인수 요약을 제공한다.
- 하네스-only 변경에는 pnpm dependency 설치와 전체 제품 suite 대신 Harness CI만 실행한다.

## 2. Implement self-audit 계약

- `.agents/skills/implementation-self-audit/SKILL.md`를 production 구현과 focused validation 뒤, Test 인계 전에 실행한다.
- 승인 계약, scope, route·API·domain·UI 책임, API 계약, 상태 의미, interaction safety, UX·accessibility, security, 함수 문서화, 유지보수성과 residual risk를 검산한다.
- 모든 항목은 `PASS`, `FAIL`, `N/A + 이유`와 실제 파일·검증 근거를 가진다.
- `FAIL`이 하나라도 있으면 coding loop로 돌아가고 Test에 인계하지 않는다.
- self-audit은 테스트 파일·시나리오·matrix를 미리 정하지 않아 독립 Test 판단을 보존한다.
- 자명한 getter·한 줄 위임에는 코드 번역식 주석을 강제하지 않고 생략 근거를 남긴다.

## 3. Inspect 인수 요약 계약

Inspect는 PR 본문과 별도로 다음 네 항목을 사용자에게 제공한다.

1. 핵심 비즈니스·도메인 규칙 또는 운영 계약
2. 실제 동작 흐름
3. 꼭 볼 코드 1~5곳
4. 검증 결과와 남은 위험

- 정상 흐름은 사용자 입력, route load·API, 핵심 state 판단, 화면 결과 순서로 연결한다.
- 실패·재시도 경로는 이해에 필요한 한 갈래만 덧붙인다.
- 코드 위치는 변경 규모에 따라 실행 흐름 순서대로 1~5개 `path:line`을 선택하고 각 위치가 답하는 질문을 적는다.
- UI 파일 목록보다 policy와 상태 전이를 우선한다.
- 최종 diff, test evidence와 review finding 처리 결과에 추적 가능한 내용만 사용하고 한 화면으로 제한한다.

## 4. CI 계약

### 제품 CI

`src/**`, `static/**`, `tests/**`, root JavaScript·TypeScript·JSON, package manager·runtime 설정과 `.env.example` 변경에만 pnpm install, check, lint, unit test와 build를 실행한다.

### Harness CI

`.agents/**`, `AGENTS.md`, PR template과 GitHub workflow 변경에는 shell 기반 하네스 계약 검증만 실행한다. Dependency 설치와 제품 suite는 실행하지 않는다.

## 5. 변경 범위

### 포함

- `AGENTS.md`
- `.agents/skills/implementation-self-audit/SKILL.md`
- `.agents/bin/harness-self-test`
- `.github/workflows/ci.yml`
- `.github/workflows/harness-ci.yml`
- `implementation_plan.md`

### 제외

- `src/**`, `static/**`, `tests/**`
- PR template 내용
- Admin 기능·화면·API 연동
- design·implement·test·review launcher
- Backend·Pipelines·Frontend 저장소

## 6. 위험과 검산

- self-audit이 독립 Test·Review를 대체하지 않는다.
- 제품 파일 변경인데 제품 CI가 빠지는 path filter 공백이 없어야 한다.
- harness-only 변경은 dependency 설치와 제품 suite를 실행하지 않아야 한다.
- 작은 변경에 코드 위치 3개 이상을 억지로 강제하지 않는다.
- 기존 PR template과 제품 코드는 변경하지 않는다.

## 7. Validation

~~~bash
bash .agents/bin/harness-self-test
bash -n .agents/bin/harness-self-test
git diff --check
git diff --name-only
~~~

완료 조건:

- 모든 validation 통과
- 최종 diff에 제품 경로 없음
- GitHub에서는 Harness CI만 trigger

## 8. Rollback

AGENTS·skill·self-test·Harness CI를 함께 revert하고 제품 CI path filter를 제거하면 이전 상태로 돌아간다. 제품 코드와 데이터에는 영향이 없다.
