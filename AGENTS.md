# Mate Admin Agreements

## PR Slice

- 하나의 Linear child를 하나의 repo, worktree, branch, issue 전용 계획, PR에 연결한다.
- PR slice는 독립적으로 merge, test, review, revert할 수 있는 최소 기능 완성 단위다.
- `done_when`, `non_goals`, `allowed_files`, `risk_checks`, `validation_commands`를 구현 전에 Linear child에 기록한다.

## Workflow

- design, implement, test, review는 각 Linear child의 별도 task에서 수행한다.
- design과 implement는 정의된 gate에서 사용자 승인을 받는다.
- test와 review는 코드, 계약, diff, 실행 결과를 독립적으로 판단한다.
- inspect, commit, push, PR은 총괄 task에서 수행한다.
- 상태는 구현 시작부터 local QC까지 `In Progress`, PR 생성 후 `In Review`, clean CI와 최종 diff 확인 후 `Ready to Merge`, 사용자 merge 후 `Done`으로 기록한다.

## Validation

- implement는 현재 coding step에 맞춘 check와 test를 실행한다.
- test는 승인된 PR slice test matrix를 실행한다.
- review는 언어·프레임워크, 아키텍처·인프라·책임, 도메인·보안, 검증 무결성을 확인하고 `path:line` finding을 남긴다.
- inspect는 PR 직전 전체 local QC를 한 번 실행한다.
- PR CI는 clean checkout에서 전체 suite를 한 번 실행한다.
- PR에 `test_pass`, `scope_violation`, `human_intervention_count`, `time_to_pass`와 위험 시나리오 evidence를 기록한다.

## Repository

- 변경은 Linear child의 `allowed_files`와 feature-first 경계 안에서 구성한다.
- 현재 repository와 worktree 밖의 파일에 접근하거나 편집하지 않는다.
- 현재 child 밖의 사용자 변경을 되돌리거나 삭제하거나 일괄 포맷하지 않는다.
- 비밀값, 실제 환경값, access token, private payload를 읽거나 출력하거나 파일·로그·commit에 기록하지 않는다.
- 추상화와 의존성은 현재 PR slice가 요구하는 수준으로 도입한다.
- 아키텍처 기준은 `docs/architecture.md`를 따른다.
- 사용자 승인 전에는 commit, push, PR 생성과 외부 상태 변경을 수행하지 않는다.

## Inspect Commands

```sh
pnpm check
pnpm lint
pnpm test:unit
pnpm build
git diff --check
```
