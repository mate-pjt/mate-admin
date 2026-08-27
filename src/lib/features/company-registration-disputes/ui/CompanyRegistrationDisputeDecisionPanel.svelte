<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { ApiError } from '$lib/api/api-error';
	import ConfirmDialog from '$lib/ui/confirm-dialog/ConfirmDialog.svelte';
	import { decideCompanyRegistrationDispute } from '../api/company-registration-dispute-api';
	import {
		availableDecisions,
		decisionDescription,
		decisionLabel,
		type CompanyRegistrationDisputeDecision,
		type CompanyRegistrationDisputeDetail
	} from '../domain/company-registration-dispute';
	import {
		decisionAttemptFor,
		type CompanyRegistrationDisputeDecisionAttempt
	} from '../domain/company-registration-dispute-decision-attempt';

	let { detail }: { detail: CompanyRegistrationDisputeDetail } = $props();

	let decision = $state<CompanyRegistrationDisputeDecision | ''>('');
	let decisionReason = $state('');
	let userResponse = $state('');
	let confirmOpen = $state(false);
	let submitting = $state(false);
	let successMessage = $state<string | null>(null);
	let errorMessage = $state<string | null>(null);
	let retryAttempt = $state<CompanyRegistrationDisputeDecisionAttempt | null>(null);

	let options = $derived(availableDecisions(detail.case.currentReviewReason));
	let canSubmit = $derived(
		Boolean(decision && decisionReason.trim() && userResponse.trim()) && !submitting
	);

	function requestConfirmation() {
		if (canSubmit) confirmOpen = true;
	}

	/** 확인된 화면 입력을 현재 revision과 함께 전송하고 성공하면 Backend 상세를 다시 읽는다. */
	async function submitDecision() {
		if (!decision || !canSubmit) return;
		confirmOpen = false;
		submitting = true;
		successMessage = null;
		errorMessage = null;
		try {
			retryAttempt = decisionAttemptFor(
				retryAttempt,
				{
					revision: detail.case.revision,
					decision,
					decisionReason,
					userResponse
				},
				() => crypto.randomUUID()
			);
			const result = await decideCompanyRegistrationDispute(fetch, detail.case.caseId, {
				expectedRevision: detail.case.revision,
				idempotencyKey: retryAttempt.idempotencyKey,
				decision,
				decisionReason: decisionReason.trim(),
				userResponse: userResponse.trim()
			});
			successMessage = result.replayed
				? '이미 처리된 같은 판정 결과를 확인했습니다.'
				: `${decisionLabel[result.decision]} 판정을 저장했습니다.`;
			retryAttempt = null;
			await invalidateAll();
		} catch (error) {
			errorMessage =
				error instanceof ApiError && error.status === 409
					? '다른 운영자가 먼저 이 사건을 처리했습니다. 새로고침 후 최신 상태에서 다시 판단해주세요.'
					: error instanceof Error
						? error.message
						: '운영 판정을 저장하지 못했습니다. 최신 사건 상태를 확인한 뒤 다시 시도해주세요.';
		} finally {
			submitting = false;
		}
	}
</script>

<section class="panel">
	<header>
		<h2>운영 판정</h2>
		<p>판정 근거와 사용자에게 안내할 내용을 모두 기록합니다.</p>
	</header>

	{#if options.length}
		<div class="choices">
			{#each options as option (option)}
				<label class:active={decision === option}>
					<input type="radio" name="decision" value={option} bind:group={decision} />
					<span
						><strong>{decisionLabel[option]}</strong><small>{decisionDescription[option]}</small
						></span
					>
				</label>
			{/each}
		</div>
		{#if detail.case.currentReviewReason === 'VERIFIED_COMPANY_RESPONSE_OVERDUE'}
			<p class="policy">
				응답 지연만으로 인증을 취소할 수 없습니다. 인증 취소는 이의제기가 접수된 사건에서만
				가능합니다.
			</p>
		{/if}
		<label class="field"
			><span>내부 판정 근거</span><textarea
				maxlength="1000"
				rows="4"
				bind:value={decisionReason}
				placeholder="확인한 근거와 판단 이유를 기록하세요."></textarea><small
				>{decisionReason.length}/1000</small
			></label
		>
		<label class="field"
			><span>사용자 안내 내용</span><textarea
				maxlength="1000"
				rows="4"
				bind:value={userResponse}
				placeholder="신청자에게 전달할 결과와 다음 행동을 적어주세요."></textarea><small
				>{userResponse.length}/1000</small
			></label
		>
		<button class="submit" type="button" disabled={!canSubmit} onclick={requestConfirmation}
			>판정 검토</button
		>
	{:else}
		<p class="completed">
			현재 운영 판정이 필요한 사건이 아닙니다. 아래 사건 처리 흐름에서 이전 판정을 확인할 수
			있습니다.
		</p>
	{/if}

	{#if successMessage}<p class="success" role="status">{successMessage}</p>{/if}
	{#if errorMessage}<p class="error" role="alert">{errorMessage}</p>{/if}
</section>

<ConfirmDialog
	open={confirmOpen}
	title={decision ? decisionLabel[decision] : '운영 판정'}
	description="현재 화면의 revision과 입력 내용을 기준으로 판정을 저장합니다. 저장 후 회사 기준 상태와 후속 처리 흐름이 변경될 수 있습니다."
	confirmLabel="판정 저장"
	confirming={submitting}
	onconfirm={submitDecision}
	oncancel={() => (confirmOpen = false)}
/>

<style>
	.panel {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	header h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	header p {
		margin: 4px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.choices {
		display: grid;
		gap: 8px;
		margin-top: 16px;
	}
	.choices label {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		padding: 13px;
		border: 1px solid var(--border);
		border-radius: 7px;
		cursor: pointer;
	}
	.choices label.active {
		border-color: var(--primary);
		background: var(--primary-100);
	}
	.choices input {
		margin-top: 3px;
	}
	.choices span,
	.choices small {
		display: block;
	}
	.choices strong {
		font-size: var(--font-size-body-sm);
	}
	.choices small {
		margin-top: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
		line-height: 1.45;
	}
	.policy,
	.completed {
		margin: 12px 0 0;
		padding: 11px 12px;
		border-radius: 6px;
		background: #fff7e8;
		color: var(--warning);
		font-size: var(--font-size-body-sm);
	}
	.field {
		position: relative;
		display: grid;
		gap: 6px;
		margin-top: 14px;
	}
	.field > span {
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	.field textarea {
		width: 100%;
		resize: vertical;
	}
	.field > small {
		position: absolute;
		right: 9px;
		bottom: 7px;
		color: var(--muted);
		font-size: 11px;
	}
	.submit {
		width: 100%;
		min-height: 40px;
		margin-top: 14px;
		border: 1px solid var(--primary);
		border-radius: 6px;
		background: var(--primary);
		color: white;
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.submit:disabled {
		cursor: default;
		opacity: 0.5;
	}
	.success,
	.error {
		margin: 12px 0 0;
		padding: 11px 12px;
		border-radius: 6px;
		font-size: var(--font-size-body-sm);
	}
	.success {
		background: #edf9f0;
		color: var(--success);
	}
	.error {
		background: #fff0f0;
		color: var(--danger);
	}
</style>
