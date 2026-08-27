<script lang="ts">
	import { formatDateTime, formatEffectiveDateTime } from '$lib/ui/format';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import type { CompanyRegistrationDisputeDetail } from '../domain/company-registration-dispute';

	let { detail }: { detail: CompanyRegistrationDisputeDetail } = $props();

	const evidenceTypeLabel = {
		LEGACY: '기존 인증 기록',
		DOCUMENT: '사업자등록증명 검증',
		PURGED: '보관 기한 경과'
	} as const;

	const valueLabels: Record<string, string> = {
		BUSINESS_REGISTRATION_CERTIFICATE: '사업자등록증명',
		CURRENT: '유효',
		VERIFIED: '확인 완료',
		ACTIVE: '계속 사업자',
		MATCHED: '일치',
		NOT_FOUND: '조회 결과 없음',
		FAILED: '확인 실패',
		PENDING: '확인 중'
	};

	function valueLabel(value: string | null): string {
		return value ? (valueLabels[value] ?? value) : '—';
	}
</script>

<section class="panel">
	<header>
		<div>
			<h2>인증 검증 요약</h2>
			<p>민감한 원본 문서 없이 운영 판정에 필요한 결과만 표시합니다.</p>
		</div>
		<StatusBadge
			label={evidenceTypeLabel[detail.verificationEvidence.evidenceType]}
			tone="info"
			compact
		/>
	</header>

	<dl>
		<div>
			<dt>문서 종류</dt>
			<dd>{valueLabel(detail.verificationEvidence.documentType)}</dd>
		</div>
		<div>
			<dt>인식된 문서</dt>
			<dd>{valueLabel(detail.verificationEvidence.detectedDocumentKind)}</dd>
		</div>
		<div>
			<dt>발급일</dt>
			<dd>{formatEffectiveDateTime(detail.verificationEvidence.issueDate)}</dd>
		</div>
		<div>
			<dt>문서 상태</dt>
			<dd>{valueLabel(detail.verificationEvidence.versionStatus)}</dd>
		</div>
		<div>
			<dt>검증 결과</dt>
			<dd>{valueLabel(detail.verificationEvidence.outcome)}</dd>
		</div>
		<div>
			<dt>사업자 상태</dt>
			<dd>{valueLabel(detail.verificationEvidence.ntsBusinessStatus)}</dd>
		</div>
		<div>
			<dt>국세청 진위 확인</dt>
			<dd>{valueLabel(detail.verificationEvidence.ntsAuthenticityStatus)}</dd>
		</div>
		<div>
			<dt>나라장터 조회</dt>
			<dd>{valueLabel(detail.verificationEvidence.naraLookupStatus)}</dd>
		</div>
		<div>
			<dt>인증 완료</dt>
			<dd>{formatDateTime(detail.verificationEvidence.verifiedAt)}</dd>
		</div>
	</dl>

	{#if detail.verificationEvidence.rejectionReason}
		<div class="warning">
			<strong>검증 실패 사유</strong><span>{detail.verificationEvidence.rejectionReason}</span>
		</div>
	{/if}
</section>

<style>
	.panel {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	header p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	dl {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1px;
		margin: 16px 0 0;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--border);
	}
	dl div {
		min-width: 0;
		padding: 12px;
		background: white;
	}
	dt {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	dd {
		margin: 5px 0 0;
		overflow-wrap: anywhere;
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
	}
	.warning {
		display: flex;
		gap: 12px;
		margin-top: 12px;
		padding: 12px;
		border-radius: 6px;
		background: #fff0f0;
		color: var(--danger);
		font-size: var(--font-size-body-sm);
	}
	@media (max-width: 860px) {
		dl {
			grid-template-columns: 1fr 1fr;
		}
	}
</style>
