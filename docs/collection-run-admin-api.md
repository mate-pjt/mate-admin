# Collection Run Admin API Contract

Mate Admin never calls Airflow's `/internal` endpoints. The collection-run feature uses only
the administrator API below, prefixed by `PUBLIC_API_BASE_PATH` (default `/api`).

```text
GET /v1/admin/nara/collection-runs
GET /v1/admin/nara/collection-runs/{collectionRunId}
GET /v1/admin/nara/collection-runs/{collectionRunId}/jobs
```

All endpoints use the Backend `CommonResponse<T>` envelope. Collection and Job identifiers
may be JSON numbers or strings; the browser normalizes them to strings to avoid using numeric
identifiers in calculations.

## List

Query parameters:

- `page`: zero-based page, default `0`
- `size`: page size, Admin currently requests `20` (`6` on the overview)
- `status`: optional run status

The response `data` contains the normal `items`, `page`, `size`, `totalElements`,
`totalPages`, and `hasNext` fields used by existing Backend list APIs. It also contains a
global `summary`:

```json
{
	"summary": {
		"totalRunCount": 48,
		"runningRunCount": 1,
		"activeJobCount": 3,
		"attentionRequiredRunCount": 2
	}
}
```

These values must represent the complete filtered or operational dataset defined by the
Backend, not only the returned page. Admin deliberately does not infer global metrics from a
partial list.

Each list item contains:

```text
collectionRunId, collectionRunKey, collectionMode
windowStart, windowEnd, status
startedAt, completedAt
operations[]: operation, status
jobSummary
```

`jobSummary` contains:

```text
totalJobCount, activeJobCount
processedJobCount, partiallyProcessedJobCount, failedJobCount
itemCount, succeededItemCount, failedItemCount, excludedItemCount
```

## Detail

The detail repeats the list fields and adds `errorMessage`. Each operation includes:

```text
operation, status
totalCount, fetchedCount, sourcePayloadCount
startedAt, completedAt
errorCode, errorMessage
jobSummary
```

Timestamps are ISO-8601 values with an offset. Admin renders them in `Asia/Seoul`.

## Processing Jobs

Query parameters:

- `page`: zero-based page, default `0`
- `size`: page size, Admin currently requests `20`
- `status`: optional Job status

Each item contains:

```text
processingJobId, payloadType, queryType, pageNo, status
processingAttemptCount, nextRetryAt
itemCount, succeededItemCount, failedItemCount, excludedItemCount
processedAt, updatedAt, errorMessage
```

Job results remain server-paginated because a collection run may contain many source pages.
Raw payloads, item failure rows, and retry commands are intentionally outside this first
read-only contract.

## Security and Errors

- Authentication cookies are handled by the browser on the same origin.
- The Backend remains responsible for the final administrator authorization check.
- `401`, `403`, and `404` are rendered as distinct states.
- Other failures expose the safe Backend message and never render raw response bodies.
- A response `traceId` is retained by the client error model for later support tooling.
