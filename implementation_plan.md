# MAT-179 관리자 마감 사전 알림 간격 관리

status: approved
readiness: ready
active_track: MAT-179-admin-deadline-reminder-rules
linear_issue: MAT-179
parent_issue: MAT-166
repository: mate-admin
baseline: origin/main@2e45326

## 범위의 원천

Goal, done_when, non_goals, allowed_files, risk_checks와 validation_commands는 실제 Linear MAT-179 실행 계약을 따른다. 이 문서는 파일 범위를 별도로 확장하지 않고 설계·책임·진행 승인만 소유한다.

## 사용자 흐름과 화면

운영 정책 화면에 마감 사전 알림 관리 링크를 추가하고 `/operation-policies/deadline-reminders`에서 현재 연결된 Backend의 활성 규칙을 읽는다. 기존 운영 정책의 가상 환경 선택·예시 정책을 실제 규칙의 적용 환경인 것처럼 연결하지 않는다.

기존 PageHeader, PageState, StatusBadge와 디자인 토큰을 재사용한다. 확인 창은 기존 ConfirmDialog의 키보드 포커스 제한이 부족하여 2단계 승인에 따라 feature 내부의 native dialog로 구현하고 공유 UI 자체는 변경하지 않는다. 목록에는 기준 간격과 적용 시작을 보여주고 일·시간·분 입력 및 추가·수정·삭제 확인을 제공한다. 모든 규칙이 삭제됐을 때 초기 규칙을 화면에서 복원하지 않는다.

OPERATION_POLICY_READ는 기존 화면 접근 표시에만 사용한다. 쓰기 권한을 새로 발급하거나 추정하지 않고 Backend의 인증·권한 거절을 최종 결과로 처리한다. 내부 API 토큰은 브라우저에 보관·전달하지 않는다. 운영 인증 연결 변경은 이 작업 범위가 아니다.

## HTTP 계약

기본 경로는 `/api/v1/admin/bid-notice-deadline-reminder-rules`다. shared transport에는 `/v1/admin/...`만 넘겨 기존 API base path를 재사용한다.

| 요청             | 입력                          | 성공                            |
| ---------------- | ----------------------------- | ------------------------------- |
| GET collection   | 없음                          | 200, CommonResponse의 배열 data |
| POST collection  | value, unit                   | 201, 저장된 규칙 data           |
| PUT /{ruleId}    | value, unit, expectedRevision | 200, 저장된 규칙 data           |
| DELETE /{ruleId} | query expectedRevision        | 200, data 없는 CommonResponse   |

규칙은 id, value, unit, offsetMinutes, effectiveFrom, revision, createdAt, updatedAt를 가진다. DAY/HOUR/MINUTE 외 값과 잘못된 정수·일시·불일치 응답은 안전하게 거절한다. JS 안전 정수 범위를 넘는 id/revision을 손상된 값으로 요청하지 않는다. 입력 간격은 환산 분 1..2147483647이며 같은 환산 간격의 자기 외 활성 규칙과 중복을 거절한다.

BDR001은 간격 오류, BDR002는 없음, BDR003은 같은 간격 중복, BDR004는 동시 변경이다. 기존 문서의 일반 If-Match/412가 아니라 실제 MAT-176 계약인 expectedRevision/409를 사용한다.

## 책임

- route: 현재 세션과 접근 결과, 페이지 조합, 진입 조회.
- feature API: 경로·DTO 검증·규칙 결과 변환. DB나 알림 예정 시각 계산은 하지 않는다.
- feature domain/policy: 양수·범위·중복 입력 판단, 사용자 오류·정책 안내, mutation 후 재조회 상태.
- feature UI: 입력·확인·진행 중·결과 표시. 복잡한 상태 전이를 거대 route에 몰아넣지 않는다.
- shared http-client: 기존 GET/POST의 data 필수 계약을 유지하며 PUT과 성공 data 없는 DELETE를 명시적으로 추가한다. CSRF는 모든 변경 메서드에 적용한다.

## 실패·동시성·안전

저장 전에 변경을 확정 표시하지 않는다. 진행 중에는 중복 제출을 막는다. 수정·삭제에는 사용자가 읽고 확인한 revision을 사용하며, 충돌 뒤 새 revision으로 자동 재전송하지 않는다.

mutation 성공 뒤 목록 조회 실패는 '변경은 저장됐지만 최신 목록을 읽지 못함'으로 표시하고 재시도는 조회만 실행한다. 네트워크 단절처럼 mutation 결과를 알 수 없으면 자동 재전송 없이 최신 목록 확인을 먼저 요구한다. 생성 API에는 요청별 멱등 키가 없으므로 임의로 exactly-once 재시도를 주장하지 않는다. 늦게 온 조회 결과가 더 최신 저장 결과를 덮지 않도록 요청 순서와 로딩 상태를 관리한다.

새 간격의 과거 예정 시점은 소급하지 않으며 표시 단위만 바꾼 동일 간격은 기존 적용 시작을 유지한다. 삭제는 기존 알림 이력을 지우지 않는다.

## Coding steps

1. shared transport의 최소 확장과 feature의 실제 API·입력·오류 계약. 기존 소비자 회귀를 focused 검증한다.
2. 기존 디자인을 활용한 목록·입력·확인·저장 후 재조회와 운영 정책 진입점. 함수별 주석과 전체 self-audit을 완료한다.

각 step 구현 전략은 서브에이전트가 먼저 제출하고 총괄이 실제 계약과 코드로 피드백한다. 구현 완료 후 새 medium 에이전트가 독립 test matrix를 설계하고, 새 xhigh 에이전트가 최종 코드·검증 결과를 review한다. 총괄은 최종 inspect와 브라우저 동작을 검증한다. 테스트 시나리오·개수를 구현자가 독립 테스트의 정답으로 고정하지 않는다.

## 병렬 작업과 검증 경계

MAT-178은 mate-backend의 별도 branch에서 설계·구현하며 이 작업 파일을 편집하지 않는다. 실제 Backend 실행이 필요하면 해당 저장소의 `.agents/bin/dev-server`를 사용한다. Backend Gradle은 공통 `.agents/bin/gradle-safe`를 통해서만 실행한다.

프론트 테스트는 초기에는 mock API로 독립 검증 가능하다. 실제 Backend 연동이 없으면 이를 실서비스 통합 E2E로 보고하지 않는다. 운영 DB 규칙을 E2E용으로 변경하지 않는다.

## 문서·PR

마감 알림 규칙의 장기 의미는 기존 알림 도메인 문서가 소유한다. 기존 규칙을 화면에서 재사용하므로 새로운 문서 추가가 필요한지 여부는 inspect에서 판단한다. PR은 MAT-179만 포함하며 Backend·문서 PR과 분리한다. 사용자 승인 전 commit/push/PR을 수행하지 않는다.

## 승인 상태

사용자가 2026-09-06 이 구체 설계를 확인한 뒤 MAT-179는 총괄이 알아서 진행하고 MAT-178은 사용자와 별도 논의하도록 승인했다. 총괄이 구현 단계별 전략·피드백, 독립 test/review와 inspect를 관리한다. MAT-178 제품 구현과 commit/push/PR은 이 승인에 포함하지 않는다.

### 1단계 구현 승인

총괄은 shared transport의 PUT·data 없는 DELETE 지원, 모든 mutation의 기존 CSRF 전달, feature의 실제 API·응답 검증·입력 정책·오류 계약 구현을 승인한다. 기존 GET/POST data 필수 계약을 보존한다. 규칙 id/revision의 정밀도 손상, 실제 간격 중복, 불명확한 성공의 자동 재전송을 허용하지 않는다. 1단계 focused check/test와 변경 함수 주석 근거를 제출하고 화면 구현 전 총괄 피드백을 받는다. 1단계에서는 route·UI·E2E 파일을 편집하지 않는다.

### 1단계 확인 및 2단계 승인

총괄이 변경된 통신·API·응답 검증·입력·오류 코드를 대조하고 focused 89개 검증을 직접 재실행했다. GET/POST의 data 필수, PUT/DELETE의 CSRF, DELETE data 생략, 정밀도·간격 검증과 자동 재전송 없음은 유지된다. 정식 독립 test/review를 완료했다는 뜻은 아니다.

2단계는 기존 운영 정책 진입 링크, 알림 규칙 목록·입력·확인, 중복 클릭 방지, 저장 성공 후 재조회, 충돌 뒤 재확인·결과 불명확 시 조회 우선 상태를 구현한다. API/입력/오류 상태는 feature가 소유하고 route는 조합만 한다. 숫자 입력의 원문을 유지해 지수·소수 표기를 사용자 입력에서 먼저 판정한다. 목록 없는 초기 상태, 저장은 성공했으나 최신 조회 실패, 늦은 조회가 새 결과를 덮으려는 경우를 구분한다. 화면 색상·간격·버튼은 기존 디자인을 따른다. 새 의존성·인증 체계·Backend 수정은 포함하지 않는다.

추가 피드백: mutation의 요청 시간 초과(408)를 명확한 미저장 거절로 단정하지 않도록 결과 불명확으로 안내하고 확인 근거를 추가한다. 기존 ConfirmDialog는 keyboard focus containment가 없어 실제 키보드 검증에서 배경의 변경 버튼까지 접근되지 않도록 feature 범위에서 접근성을 보장한다. 공유 UI 자체의 범위 확대가 필요하면 편집 전 총괄에게 근거를 보고한다. 구현자는 위 전략을 확인하고 2단계를 수행한 뒤 전체 self-audit과 focused evidence를 제출한다.

### 2단계 구현 인계 확인

총괄이 feature 상태 정책, 원문 입력·확인 UI, native dialog, 진입 조회·페이지 조합, 408 오류 분류와 기존 페이지의 링크 diff를 직접 확인했다. 확인한 입력·revision의 단일 요청, 저장 성공과 후속 조회 실패의 분리, 결과 불명확 뒤 조회 우선, 오래된 응답 및 퇴장 후 갱신 차단이 코드에 있으며 허용 경로 안에 있다. 구현자의 전체 self-audit에 미해결 FAIL이 없음을 확인하여 독립 test matrix 작성으로 인계한다. 이 인계는 독립 test/review 또는 실제 Backend 연동 E2E 통과가 아니다.

구현자는 focused check 오류·경고 0, 관련 unit 97개 통과, scoped lint/format 통과와 mock Chromium 확인을 보고했다. 총괄이 직접 재실행했던 이전 89개 결과와 구별하며, 독립 테스트는 새 GPT-6 Astra medium 에이전트가 코드·Backend 계약·최종 diff에서 다시 판단한다. 테스트 에이전트는 먼저 독립 matrix를 제안하고 총괄 확인 뒤 허용된 테스트 경로만 편집한다. production 수정·계획 변경·commit/push/PR은 맡기지 않는다.

### 독립 테스트 matrix 승인

2026-09-06 새 테스트 에이전트가 Backend 실제 계약과 미추적 feature 파일을 포함한 diff를 확인하여 제안한 M1~M9를 총괄이 승인했다. 공통 HTTP 회귀, 입력·응답 신뢰 경계, 확인·동시 조작, 저장 결과 구분, 서버 거절·재확인, 늦은 응답·퇴장, 화면 정책·탐색, 권한·접근성을 독립 검증한다. 제안한 feature 내부 테스트, 기존 HTTP 테스트, 허용된 E2E 경로만 편집한다. 제품 결함은 재현 근거와 함께 구현 feedback으로 돌리고 기대값을 약화하지 않는다.

실제 Backend가 필요한 M10은 격리 환경과 서버 측 인증 연결을 총괄이 준비·확인한 뒤 수행하므로 보류한다. M1~M9의 mock browser 검증으로 Backend의 저장·scheduler·알림 이력까지 통과했다고 표시하지 않는다. 다른 task나 사용자의 4173 서버는 종료하거나 환경을 바꾸지 않는다. 독립 테스트의 승인·실행 착수이며 통과 보고가 아니다.
