# Mate Admin Public API Contract

Mate Admin calls only same-origin public APIs. Airflow ingestion endpoints under `/internal/**`
must never be exposed to the browser. Every response uses Backend `CommonResponse<T>`.

## Authentication

운영은 `PUBLIC_ADMIN_AUTH_MODE=required`를 쓰고 관리자는 이메일(로그인 아이디)과 비밀번호로 로그인한다.
Google·네이버 로그인은 쓰지 않는다.

```text
POST  /v1/admin/auth/login                                  { loginId, password } -> { id, email, role }
POST  /v1/admin/auth/initial-password                       { loginId, temporaryPassword, newPassword } -> { id, email, role }
GET   /v1/admin/me                                          { id, email, role }; 401 without session
POST  /v1/admin/auth/logout                                 { loggedOut: true }
PUT   /v1/admin/me/password                                 { currentPassword, newPassword } -> { changed: true }
GET   /v1/admin/admin-accounts                              { items: AdminAccount[] }  SUPER_ADMIN only
POST  /v1/admin/admin-accounts                              { email, role }
PATCH /v1/admin/admin-accounts/{id}                         { role?, status? }
POST  /v1/admin/admin-accounts/{id}/temporary-password      { temporaryPassword, expiresAt }  SUPER_ADMIN only
```

로그인에 성공하면 Backend가 `mate_admin_session` 쿠키(`HttpOnly`, `SameSite=Strict`)를 심고, 화면은
`returnTo`로 옮긴다. 브라우저 코드는 쿠키 값을 보지 않는다.
최고 관리자에게 받은 임시 비밀번호로 로그인하면 `403 ADMIN_PASSWORD_CHANGE_REQUIRED`가 오고, 같은 화면에서
새 비밀번호를 정해 `initial-password`로 보낸다. 아이디·임시 비밀번호는 화면 메모리에만 두고 주소·저장소에 넣지 않는다.
틀린 아이디·비밀번호, 사용 중지·잠긴 계정은 모두 `401 ADMIN_LOGIN_FAILED` 하나의 문구로 보여 준다.
`429 ADMIN_LOGIN_RATE_LIMITED`는 `retryAfterSeconds`를 분으로 올려 안내한다.
임시 비밀번호는 Backend가 만들고 응답에서 한 번만 준다. 화면은 발급 대화상자에서만 보여 주고 닫으면 버린다.
비밀번호를 바꾸면 Backend가 다른 기기의 로그인을 끝내고 이 브라우저에 새 세션 쿠키를 심는다.
CSRF 헤더는 없다. Backend가 변경 요청의 `Origin`이 관리자 화면 출처인지 확인한다.
`returnTo`는 같은 출처의 절대 경로만 받는다.

역할은 `SUPER_ADMIN`(최고 관리자)과 `OPERATOR`(운영자)다. 화면은 역할에서 아래 권한 목록을 만든다.
`SUPER_ADMIN`은 전부, `OPERATOR`는 `ADMIN_ACCESS_MANAGE`를 뺀 전부다. 계정 변경의 `409`(중복 이메일,
마지막 활성 최고 관리자)는 Backend 문구를 그대로 보여 준다.

Permissions used by the UI:

```text
COLLECTION_RUN_READ
PROCESSING_JOB_REPROCESS
A_VALUE_REVIEW
REGION_MAPPING_REVIEW
BID_NOTICE_READ
BID_NOTICE_OPERATE
BID_NOTICE_SOURCE_READ
AUDIT_READ
MANUAL_COLLECTION_OPERATE
LICENSE_MAPPING_REVIEW
DATA_QUALITY_READ
ADMIN_ACCESS_MANAGE
OPERATION_POLICY_READ
INCIDENT_READ
BID_COMPANY_MANAGE
CLIENT_COMPANY_MANAGE
```

Menu filtering is a convenience only. Backend endpoints must authenticate the principal and
authorize each request. Actor fields are never accepted from the browser.

## Planned Operations Workspaces

The following screens currently use explicit sample data and define the next administrator
facades. They must not call Airflow or `/internal/**` directly.

```text
GET  /v1/admin/manual-collection-requests
POST /v1/admin/manual-collection-requests
GET  /v1/admin/license-mapping-candidates
GET  /v1/admin/license-mapping-candidates/{candidateId}
POST /v1/admin/license-mapping-candidates/{candidateId}/approval
POST /v1/admin/license-mapping-candidates/{candidateId}/rejection
GET  /v1/admin/data-quality/overview
GET  /v1/admin/data-quality/issues
POST /v1/admin/data-quality/issues/{issueId}/resolution
GET  /v1/admin/bid-notices/{noticeId}/revisions
GET  /v1/admin/access/users
GET  /v1/admin/access/roles
GET  /v1/admin/operation-policies
GET  /v1/admin/incidents
POST /v1/admin/incidents/{incidentId}/acknowledgement
POST /v1/admin/incidents/{incidentId}/resolution
```

Manual collection commands require a reason, bounded target list, idempotency key, accepted
audit event, and asynchronous command status. License decisions store the selected standard
code, group operator, evidence, expected revision, and authenticated reviewer. Data-quality
issues store rule version, detected value, lifecycle state, resolution reason, and resolution
audit event instead of deriving a mutable queue only in the browser.

Access management and policy changes are intentionally read-only until production
authentication is integrated. Policy values retain their external source of truth (Airflow,
Backend configuration, or identity provider); the Admin must not silently become a second
configuration source.

## Bid Analysis Companies

The `입찰 분석업체` workspace manages companies shown in the user-facing `메이트 찾기`
experience. It is distinct from construction clients. The existing Backend schema already
has `companies(type=ANALYST)`, `company_industries`, and company members, which are sufficient
for basic identity, address, employee scale, establishment year, website, and industry reads.
The current Backend has no company repository, query use case, or web API yet.

```text
GET  /v1/admin/bid-companies
GET  /v1/admin/bid-companies/{companyId}
GET  /v1/admin/bid-companies/{companyId}/documents
GET  /v1/admin/bid-companies/{companyId}/contracts
GET  /v1/admin/bid-companies/{companyId}/reports
GET  /v1/admin/bid-companies/{companyId}/audit-events
POST /v1/admin/bid-companies/{companyId}/approval
POST /v1/admin/bid-companies/{companyId}/rejection
POST /v1/admin/bid-companies/{companyId}/visibility
POST /v1/admin/bid-companies/{companyId}/suspension
POST /v1/admin/bid-companies/{companyId}/restoration
```

List filters include status, verification status, service type, managed region, specialty,
fee range, recent-win range, report presence, joined period, keyword, paging, and sorting.
The detail includes business identity, accountable contact, user-facing profile, documents,
fee policy, recent performance, response metrics, client contracts, reports, members, and
bounded audit history. Business numbers and contact details require the management
permission and are excluded from public company DTOs.

The following data needs new Backend tables or equivalent durable models: company review and
visibility state, managed regions, service types, specialties beyond the current industry
join, fee policy and history, verification documents, performance snapshots, client
contracts, reports/disputes, profile revisions, and administrator commands. Approval,
visibility, suspension, and restoration require a reason, expected revision, idempotency key,
authenticated actor, and accepted/completed audit events.

## Client Construction Companies

The `시공회사` MVP manages `companies(type=CLIENT)` separately from analyst companies. It
exposes only the company overview, saved/recently viewed notices, and recommendation conditions.

```text
GET   /v1/admin/client-companies
GET   /v1/admin/client-companies/{companyId}
GET   /v1/admin/client-companies/{companyId}/notice-interests
GET   /v1/admin/client-companies/{companyId}/recommendation-profile
```

The existing company, industry, and company-license data can supply identity and eligibility.
The Backend still needs a saved-notice relation and, only if the product already collects it, a
bounded recent-view event. Editing, suspension, member management, contracts, exports, and full
activity auditing are explicitly outside this MVP.

## Failed Processing Jobs

```text
GET  /v1/admin/nara/processing-jobs?status=FAILED&page=0&size=20
GET  /v1/admin/nara/processing-jobs/{jobId}
GET  /v1/admin/nara/processing-jobs/{jobId}/item-failures?page=0&size=20
POST /v1/admin/nara/processing-jobs/{jobId}/reprocess
```

The detail includes a bounded, sanitized raw-payload preview. Item failures contain item
index/key, error code/field/message, resolution status, and creation time. Reprocessing
accepts only `{ "reason": "..." }`; Backend derives the actor, accepts only an eligible
terminal job, prevents duplicate creation, and returns the audit event identifier.

## A-value Component Review

The paths mirror the existing internal use case through an administrator facade:

```text
GET  /v1/admin/nara/a-value-component-definitions?reviewStatus=NEEDS_REVIEW&limit=100
POST /v1/admin/nara/a-value-component-definitions/{definitionId}/approval
POST /v1/admin/nara/a-value-component-definitions/{definitionId}/rejection
POST /v1/admin/nara/a-value-component-definitions/reprocess-requests/{requestId}/retry
```

Approval contains the component code/name, inclusion mode, optional source flag, effective
period, official source, and official version. It does not contain `approvedBy`; Backend
records the authenticated principal. Rejection and retry require an audit reason.

## Region Search Mapping Review

```text
GET  /v1/admin/region-search-mappings?reviewStatus=NEEDS_REVIEW&page=0&size=20
GET  /v1/admin/region-search-mappings/{mappingId}
POST /v1/admin/region-search-mappings/{mappingId}/approval
POST /v1/admin/region-search-mappings/{mappingId}/rejection
```

The detail contains the directional `searchRegion -> targetRegion` mapping, descendant
policy, relation, confidence, validity, source, and evidence rows including the connection
route. Only an approved, active mapping may set `autoApply=true` and affect search expansion.

The Admin separates the region master dataset version from the search-mapping rule version.
The review facade expected by the Admin supplies the review queue and its total. The current
Backend main branch does not yet implement these administrator endpoints. The following read
contracts are reserved for the operational views and are not called until Backend implements
them:

```text
GET /v1/admin/region-search-mappings/overview
GET /v1/admin/region-search-mappings?scope=CURRENT&page=0&size=20
GET /v1/admin/region-search-mappings?scope=ALL&page=0&size=20
GET /v1/admin/region-search-mapping-versions?page=0&size=20
```

`overview` returns `mappingVersion`, `regionMasterVersion`, `mappingGeneratedAt`,
`mappingAppliedAt`, `evaluatedAt`, current/review/total/inactive counts, and composition by
relation type, confidence, descendant policy, and source. Its counts and `scope=CURRENT`
must use the same immutable mapping-version snapshot and evaluation time.

- `CURRENT` is the applied mapping version filtered to `APPROVED && autoApply` and the active
  KST validity period.
- `ALL` is every rule in that same mapping version. Historical rules are reached through a
  version identifier, not mixed into this scope.
- `reviewStatus` and `scope` are mutually exclusive.
- Date-only `validFrom` and `validTo` use the Seoul calendar, and both boundaries are
  inclusive.
- `inactiveCount` is `ALL - CURRENT` for the overview snapshot.

List/detail rows identify their provenance with `mappingVersionId`, `mappingVersion`,
`regionMasterVersion`, and `revision`. Version rows identify their region-master input
version and contain applied time/actor plus added, changed, and removed counts. Review
commands eventually need an `expectedRevision` or equivalent HTTP precondition so a stale
detail cannot overwrite a newer decision.

The approval response is authoritative for application state. Admin never treats approval
alone as current application: it displays `검색 적용 중` only when the returned row is
approved, `autoApply=true`, and currently valid. A Backend that applies versions in batches
may return an approved row with `autoApply=false` until the version apply command completes.
Until these contracts are available, Admin shows `API 연결 전` and never derives global
counts from a single paged response.

## Audit Events

```text
GET /v1/admin/audit-events
```

Supported filters are `action`, `targetType`, `targetId`, `result`, `page`, and `size`.
Results are ordered by `occurredAt desc, auditEventId desc`. Each event identifies the actor,
action, target, result, safe summary, and trace ID. Tokens, passwords, and raw payload bodies
must never be stored in audit summaries.

## Bid Notices

The Admin reuses the existing public read endpoints:

```text
GET /v1/bid-notices
GET /v1/bid-notices/{id}
```

Supported list filters are `keyword`, `bidCloseFrom`, `bidCloseTo`, `page`, `size`, and the
fixed `sort=bidCloseAt,asc`.

The administrator list extends the public summary DTO without exposing raw internal payloads:

```text
GET /v1/admin/bid-notices
GET /v1/admin/bid-notices/{noticeId}/management-summary
GET /v1/admin/bid-notices/{noticeId}/quality-issues
GET /v1/admin/bid-notices/{noticeId}/source-traces
GET /v1/admin/bid-notices/{noticeId}/audit-events
```

List rows contain the public summary fields and an `admin` summary with quality status,
collection timestamps, revision, exclusion status, and executable `availableActions`.
Detail sections are fetched independently. Source traces contain only safe metadata:

```text
operation, sourceEndpoint, requestKey, sourcePayloadId, processingJobId,
collectionRunId, jobStatus, processingAttemptCount, item counts,
errorCode, safeErrorSummary, fetchedAt, updatedAt
```

Source traces and audit events are independently paginated. Raw payload JSON, request
parameters, credentials, and source attachment URLs are never returned. Attachments use the
Backend content endpoint for inline preview and download.

Available manual commands use the existing purchase-item or base-amount collection request
endpoint. Each request body contains a client-generated `idempotencyKey` and `bidNoticeId`;
base amount and A-value requests additionally use `targetType=BASE_AMOUNT|A_VALUE`.

```text
POST /{noticeId}/recollect
  { reason, includeEnrichment }

POST /{noticeId}/enrichment-reprocess
  { reason,
    operations: [LICENSE_LIMIT | PARTICIPATION_REGION | BASE_AMOUNT] }

POST /{noticeId}/exclusion
  { reason, scope: PUBLIC_SEARCH }

POST /{noticeId}/restoration
  { reason }
```

Commands are asynchronous and return `202 Accepted` with `{ commandId, collectionRunId,
processingJobIds, acceptedAuditEventId, acceptedAt, replayed }`.
`acceptedAuditEventId` is always non-null and identifies command acceptance, not terminal
completion. Recollect and enrichment commands return a non-null `collectionRunId`;
exclusion/restoration return `null`. `processingJobIds` is empty when no jobs have been
created yet. Completion is polled through:

```text
GET /v1/admin/commands/{commandId}
  -> { commandId, action, targetId, status: ACCEPTED | RUNNING | SUCCEEDED | FAILED,
       result, errorCode, errorMessage, completedAt,
       acceptedAuditEventId, completedAuditEventId }
```

Command status lookup also requires `BID_NOTICE_OPERATE`, and Backend must verify that the
principal can operate on the command's target rather than authorizing by command ID alone.
`acceptedAuditEventId` is always non-null. For `ACCEPTED/RUNNING`, result, error fields,
completedAt, and completedAuditEventId are null. For `SUCCEEDED`, result, completedAt, and
completedAuditEventId are non-null while error fields are null. For `FAILED`, errorCode,
errorMessage, completedAt, and completedAuditEventId are non-null while result is null.

Successful result variants are exact tagged objects:

```text
{ action: RECOLLECT, finalRevision, collectionRunId, processingJobIds }
{ action: ENRICHMENT_REPROCESS, finalRevision, collectionRunId, processingJobIds }
{ action: EXCLUSION, finalRevision, exclusionStatus: EXCLUDED }
{ action: RESTORATION, finalRevision, exclusionStatus: INCLUDED }
```

Admin keeps command buttons disabled until these contracts exist.

The Admin filter form and Backend admin facade share the following URL query contract.
Admin forwards every listed parameter to `/v1/admin/bid-notices`; it never emulates an
extended filter against only the current page.

```text
bidType
status (repeatable)
scheduleStatus
dateType, from, to
industryKeyword
participationRegionKeyword
eligibilityFlag (repeatable)
contractMethod (repeatable)
amountType, minAmount, maxAmount, amountPresence
lowerBoundRateMin, lowerBoundRateMax
baseAmountStatus (repeatable)
aValueStatus (repeatable)
participationRegionStatus (repeatable)
regionMappingStatus (repeatable)
dataQuality (repeatable)
quickFilter (repeatable)
sort
```

Backend applies `from` and `to` to the column selected by `dateType`: notice publication,
bid start, bid close, or opening time. Every date filter is evaluated against the full result
set before count and pagination.

The Admin facade uses zero-based `page`; `size` accepts 20, 50, or 100. Repeated values in
one filter group are OR conditions and different groups are AND conditions. Date boundaries
are inclusive in `Asia/Seoul`; schedule and quick-filter responses include `evaluatedAt` so
the screen can explain time-sensitive results. Unsupported or contradictory combinations
return `400` with field-level validation details.

Sort values use nulls last and always add `noticeId asc` as a deterministic tie-breaker:

```text
BID_CLOSE_ASC   -> bidCloseAt asc
BID_CLOSE_DESC  -> bidCloseAt desc
UPDATED_DESC    -> admin.updatedAt desc
AMOUNT_DESC     -> selected amountType desc
```

Schedule status is evaluated at `evaluatedAt`: `UPCOMING` is before `bidBeginAt`, `OPEN` is
from `bidBeginAt` inclusive to `bidCloseAt` exclusive, `CLOSED` is from `bidCloseAt`
inclusive until `openAt`, and `OPENED` is from `openAt` inclusive. A missing required
timestamp never matches a schedule status.

Quick-filter predicates:

```text
ACTION_REQUIRED       dataQualityStatus = ACTION_REQUIRED
ENRICHMENT_INCOMPLETE base status in UNCHECKED, RECHECK_EXHAUSTED
                      or A-value status in WAITING_BASE_AMOUNT, APPLICABILITY_UNKNOWN,
                      RECONCILIATION_REQUIRED, RECHECK_EXHAUSTED
                      or participation-region status in UNKNOWN, FETCH_FAILED
COLLECTION_FAILED     dataQualityStatus = COLLECTION_FAILED
A_VALUE_REVIEW        aValueStatus = RECONCILIATION_REQUIRED
BASE_AMOUNT_MISSING   basePrice is null and base status is not PUBLISHED
REGION_REVIEW         any participation region mapping is NEEDS_REVIEW or UNMATCHED
INDUSTRY_MISSING      industry restriction is true and industries is empty
DATA_ANOMALY          qualityIssueCount > 0
CLOSING_TODAY         bidCloseAt falls on evaluatedAt's Seoul calendar date
CHANGED_OR_CANCELLED  status in MODIFIED, CANCELLED, REBID
```

## Command Errors

- `400`: validation error; keep the form values.
- `401`: session expired; do not automatically replay a command.
- `403`: authenticated but missing permission.
- `404`: target no longer exists.
- `409`: idempotency fingerprint mismatch, or the current state is ineligible even though
  `If-Match` still matches.
- `412`: `If-Match` revision is stale; refresh the target.
- `428`: required `If-Match` is missing.
- `5xx`: keep current data and allow an explicit retry.

All command buttons are disabled while a request is pending. Backend remains responsible for
transactional state changes, idempotency, authorization, and audit recording.
