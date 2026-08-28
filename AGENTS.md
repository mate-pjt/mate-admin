# Mate Admin Agreements

## PR Slice

- 하나의 Linear child를 하나의 repo, worktree, branch, issue 전용 계획, PR에 연결한다.
- PR slice는 독립적으로 merge, test, review, revert할 수 있는 최소 기능 완성 단위다.
- `goal`, `done_when`, `non_goals`, `allowed_files`, `risk_checks`, `validation_commands`를 구현 전에 Linear child에 기록한다. Design은 실제 Linear issue의 계약을 표로 보여주고 사용자 확인을 받는다.

## Workflow

- design, implement, test, review는 각 Linear child의 별도 task에서 수행한다.
- design과 implement는 정의된 gate에서 사용자 승인을 받는다.
- Coding step은 동작·책임·계약·승인 파일 범위가 바뀔 때 나누고, 같은 step의 오타·import·기계적 정리는 다시 승인받지 않는다.
- implement는 완료 보고 전에 `.agents/skills/implementation-self-audit/SKILL.md`를 실행해 승인 계약과 최종 diff를 근거 기반으로 재검산한다.
- implement는 새로 만들거나 의미를 바꾼 모든 production 함수를 검토하고, route load·API·state policy·event handler·비직관적 helper에는 역할 중심의 한국어 JSDoc 또는 이유 주석을 남긴다. 주석은 내부 component·mapper·state 이름만 나열하지 않고 실제 사용자 입력·Backend 사실, 핵심 판단, 만들어지는 화면 결과를 평이한 한국어로 설명한다.
- test와 review는 코드, 계약, diff, 실행 결과를 독립적으로 판단한다.
- inspect, commit, push, PR은 총괄 task에서 수행한다.
- 상태는 구현 시작부터 local QC까지 `In Progress`, PR 생성 후 `In Review`, clean CI와 최종 diff 확인 후 `Ready to Merge`, 사용자 merge 후 `Done`으로 기록한다.

## Validation

- implement는 현재 coding step에 맞춘 check와 test를 실행하고 최종 self-audit을 `PASS`, `FAIL`, `N/A + 근거`로 제출한다.
- Self-audit에 미해결 `FAIL`이 있으면 구현 완료로 보고하거나 test workflow로 인계하지 않는다.
- test는 승인된 PR slice test matrix를 실행한다.
- review는 언어·프레임워크, 아키텍처·인프라·책임, 도메인·보안, 검증 무결성을 확인하고 `path:line` finding을 남긴다.
- inspect는 PR 직전 전체 local QC를 한 번 실행한다.
- inspect는 `git diff --name-only`의 실제 변경 경로를 Linear `allowed_files`와 대조한다. 범위 밖 파일은 `scope_violation`으로 실패시키고, 없으면 `scope_violation: 0`을 기록한다.
- inspect는 최종 diff의 Wiki Update Check를 한 번 수행한다.
  - `../mate-docs/llms.md` → `../mate-docs/docs/engineering/documentation.md` → 관련 기존 문서 1~2개 순서로 읽고, 전체 문서를 순회하지 않는다.
  - 중앙 가이드의 판정식과 세 가지 증명 질문을 적용하며 기본 판정은 `NOT_REQUIRED`다.
  - 가이드의 `UPDATE_REQUIRED` 또는 `NOT_REQUIRED` 근거 형식으로 결과를 남긴다. 현재 issue·PR 상태, 구현 순서·담당자와 일회성 validation evidence는 장기 문서에 넣지 않는다.
  - final QC 통과 뒤 `UPDATE_REQUIRED`이면 고른 기존 문서를 바로 갱신하고, 기존 문서로 답할 수 없을 때만 새 문서를 만든다. 별도 Docs Linear issue를 만들거나 Admin PR에 문서를 섞지 않고 현재 issue를 근거로 `mate-docs`의 별도 commit과 PR로 전달한다. `mate-docs`가 다른 작업으로 변경 중이면 덮어쓰지 않고 갱신만 보류한다.
- inspect는 PR 본문과 별도로 최종 diff 기준의 `개발자 인수 요약`을 사용자에게 제공한다.
  - `핵심 비즈니스·도메인 규칙`: 기능 결과를 한 줄로 먼저 말하고 중요한 판단과 불변식 2~4개를 사용자·도메인 의미부터 설명한다. 해당 규칙이 없는 harness·infrastructure 변경은 핵심 운영 계약으로 대체한다.
  - `실제 동작 흐름`: 정상 경로를 4~7단계로 연결한다. 각 단계는 실제 사용자 입력·URL·Backend 응답, 그 값으로 수행한 계약 검증·상태 판단·표시 변환, 다음 단계나 화면에 넘긴 결과를 설명한다. `route → API → mapper → component` 같은 구성요소 이름만 나열하지 않으며, 이해에 필요한 중요한 실패·재시도 경로만 한 갈래 덧붙인다.
  - `꼭 볼 코드`: 변경 규모에 따라 실행 흐름 순서대로 1개에서 5개의 `path:line`을 고른다. 각 링크 뒤에 해당 코드가 받는 값·상태, 핵심 조건·분기·계약 검증·표시 변환·상태 전이, 보존하는 UX/API 불변식 또는 만드는 화면 결과를 1문장에서 3문장으로 설명한다. 각 위치가 어떤 질문에 답하는지 설명하되, 파일 역할이나 "어떤 질문에 답하는지"만 적고 끝내지 않는다. UI 파일 목록보다 policy와 상태 전이를 우선한다.
  - 코드 식별자와 `mapper`, `state policy`, `derived state` 같은 내부 용어는 설명의 주어로만 사용하지 않는다. 필요하면 실제 사용자·도메인 뜻을 먼저 풀어 쓰고 정확한 identifier를 뒤에 덧붙인다.
  - `검증 결과와 남은 위험`: 핵심 규칙을 test·review evidence와 연결하고 아직 보장하지 못한 실제 제약만 남긴다.
  - 승인 계약과 최종 evidence에 추적 가능한 내용만 사용하고, 기본 분량은 5분 안에 읽을 수 있는 한 화면으로 제한한다. 전체 파일 목록·테스트 로그·workflow 진행 기록은 넣지 않는다.
- PR CI는 제품 경로가 변경되면 clean checkout에서 전체 suite를 한 번 실행하고, 하네스-only 변경이면 dependency 설치 없이 harness self-test만 실행한다.
- PR에 `test_pass`, `scope_violation`과 위험 시나리오 evidence를 기록한다.

## Repository

- 변경은 Linear child의 `allowed_files`와 feature-first 경계 안에서 구성한다.
- Mate workspace의 다른 repository는 API·DTO·데이터 흐름 확인에 필요한 파일만 cross-repo read-only로 참조할 수 있다.
- 파일 수정·생성·삭제·포맷은 현재 repository/worktree의 승인된 범위에서만 수행하고, 제품 cross-repo 변경은 해당 repository의 별도 Linear slice로 분리한다. 단, inspect가 `UPDATE_REQUIRED`로 판정하고 final QC가 통과한 장기 문서는 현재 issue를 근거로 `../mate-docs/llms.md` 또는 `../mate-docs/docs/**`만 직접 갱신하며, 문서 commit과 PR은 `mate-docs`에 분리한다.
- 연동 검증에 필요한 로컬 의존 서비스는 해당 repository의 공식 launcher로 실행할 수 있다. Backend는 `.agents/bin/dev-server`를 사용하며, launcher가 만드는 build artifact와 local 개발 DB 변경만 실행 부수효과로 허용한다.
- 참조 repository에서 임의 build·test·dependency 설치·format 명령은 실행하지 않는다. 기존 로컬 서비스를 우선 사용하고, 현재 작업이 직접 시작한 process만 종료하며 사용자가 시작한 process는 종료하지 않는다.
- 현재 child 밖의 사용자 변경을 되돌리거나 삭제하거나 일괄 포맷하지 않는다.
- 비밀값, 실제 환경값, access token, private payload를 읽거나 출력하거나 파일·로그·commit에 기록하지 않는다.
- 추상화와 의존성은 현재 PR slice가 요구하는 수준으로 도입한다.
- 아키텍처 기준은 `docs/architecture.md`를 따른다.
- 사용자 승인 전에는 commit, push, PR 생성과 외부 상태 변경을 수행하지 않는다.
- Self-audit은 테스트 파일, 테스트 시나리오, 테스트 matrix를 미리 정하지 않으며 test workflow의 독립 판단을 보존한다.
- 단순 getter, 한 줄 위임, 이름만으로 책임과 부작용이 분명한 함수에는 코드 번역식 주석을 강제하지 않으며 생략 근거를 self-audit에 남긴다.
- 하네스 전용 작업은 사용자 승인 아래 `AGENTS.md`, `.agents/**`, `.github/workflows/harness-ci.yml`만 변경하며 제품 경로가 섞이면 중단한다.

## Inspect Commands

```sh
pnpm check
pnpm lint
pnpm test:unit
pnpm build
git diff --check
```
