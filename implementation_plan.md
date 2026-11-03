---
status: approved
readiness: ready
linear_issue: MAT-126
repository: mate-admin
branch: codex/MAT-126-zero-classification
---

# MAT-126 후속: 분류번호 0 응답 호환

Backend가 기초금액의 실제 분류번호를 `0`으로 반환하면 Admin이 목록에서 잘못된 identity로 경고하거나 상세·관련공고 응답을 거절한다. 사용자는 두 문제의 최소 해결과 테스트·리뷰, dev 검증 후 main 승격 및 운영을 승인했다. 이 계획은 [MAT-126 후속 계약](https://linear.app/mate-pjt/issue/MAT-126/admin-분류별-하위-공고-상세와-section-조회-연결)을 근거로 직접 소비자 호환만 다루며 기존 MAT-126의 큰 기능은 재개하지 않는다.

## 승인된 계약

| 항목             | 내용                                                                                                                                                                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| goal / done_when | 목록·상세·관련공고의 분류 identity에서 문자열 `0`과 기존 1~50자리 canonical 양수를 허용하고 원문을 보존한다. 관련 spec과 독립 리뷰·PR CI를 통과하고 Backend dev 검증 뒤 호환 코드를 main에 병합한다.                                               |
| non_goals        | UI·기능 추가, 공통 helper나 검증 도구, 권한·인증·API 변경, 다른 저장소 제품 변경, 관련 없는 정규식 완화.                                                                                                                                           |
| allowed_files    | `src/lib/features/bid-notices/api/`의 `bid-notice-mapper.ts`, `bid-notice-mapper.spec.ts`, `admin-bid-notice-mapper.ts`, `admin-bid-notice-mapper.spec.ts`, `bid-notice-related-mapper.ts`, `bid-notice-related-api.spec.ts`, 그리고 이 계획 파일. |
| risk_checks      | `00`, `01`, 음수, 비숫자, 51자리 거절을 유지한다. 공고 ID의 양수 조건, 알 수 없는 선택, 중복, 개수·종류와 관계 검증은 유지한다.                                                                                                                    |

## 구현과 확인

1. 세 mapper의 **분류번호 검증 조건만** `^(?:0|[1-9][0-9]{0,49})$`에 해당하도록 수정하고, 목록 검증 함수의 설명을 실제 조건에 맞춘다. 숫자 변환은 추가하지 않는다. 공고 ID 검증은 변경하지 않는다.
2. 기존 세 spec에서 분류 `0`이 목록 경고 없이, 상세 선택·분류 목록과 관련공고 응답에서 문자열 그대로 유지되는지 확인한다. 기존 `0` 거절 기대가 있다면 수용 기대에 맞게 수정한다. 잘못된 분류값과 공고 ID `0`, 상세의 미지 선택·중복, 목록 중복·관계 검증 및 관련공고 관계 검증이 유지되는지도 기존 테스트를 활용해 확인한다.
3. 구현 단계에서 아래 focused spec만 실행한다. 테스트와 리뷰는 별도 대화에서 독립 수행한다. Backend dev 검증과 PR·main 병합 조정은 총괄이 담당한다.

```sh
pnpm test:unit src/lib/features/bid-notices/api/bid-notice-mapper.spec.ts src/lib/features/bid-notices/api/admin-bid-notice-mapper.spec.ts src/lib/features/bid-notices/api/bid-notice-related-api.spec.ts
```
