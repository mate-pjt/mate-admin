<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { ApiError } from '$lib/api/api-error';
	import { formatDateTime } from '$lib/ui/format';
	import ConfirmDialog from '$lib/ui/confirm-dialog/ConfirmDialog.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import {
		adminRoleLabels,
		adminRoles,
		type AdminRole
	} from '$lib/features/auth/domain/admin-session';
	import {
		createAdminAccount,
		issueTemporaryPassword,
		updateAdminAccount
	} from '../api/admin-account-api';
	import {
		adminAccountStatusLabels,
		type AdminAccount,
		type AdminAccountChange,
		type TemporaryPassword
	} from '../domain/admin-account';
	import TemporaryPasswordDialog from './TemporaryPasswordDialog.svelte';

	let { accounts }: { accounts: AdminAccount[] } = $props();

	let email = $state('');
	let role = $state<AdminRole>('OPERATOR');
	let busy = $state(false);
	let message = $state<{ tone: 'success' | 'error'; text: string } | null>(null);
	// 발급을 확인 중인 계정, 그리고 방금 발급해 한 번만 보여 줄 임시 비밀번호. 닫으면 값을 버린다.
	let issueTarget = $state<AdminAccount | null>(null);
	let issued = $state<(TemporaryPassword & { email: string }) | null>(null);

	/**
	 * 요청을 한 번 보내고 성공하면 목록과 내 세션을 다시 읽는다.
	 * 실패하면 Backend 문구(중복 이메일, 마지막 최고 관리자 등)를 그대로 보여 준다.
	 */
	async function run(request: () => Promise<unknown>, success: string): Promise<boolean> {
		busy = true;
		message = null;
		try {
			await request();
			await invalidateAll();
			message = { tone: 'success', text: success };
			return true;
		} catch (error) {
			message = {
				tone: 'error',
				text: error instanceof ApiError ? error.message : '요청을 처리하지 못했습니다.'
			};
			return false;
		} finally {
			busy = false;
		}
	}

	/** 입력한 이메일과 역할로 관리자를 추가하고, 성공하면 입력을 비운다. */
	async function add(event: SubmitEvent) {
		event.preventDefault();
		const added = await run(
			() => createAdminAccount(fetch, { email: email.trim(), role }),
			`${email.trim()} 계정을 추가했습니다. 임시 비밀번호를 발급해야 로그인할 수 있습니다.`
		);
		if (added) email = '';
	}

	/** 한 계정의 역할이나 상태만 바꾼다. */
	function change(account: AdminAccount, next: AdminAccountChange, success: string) {
		return run(() => updateAdminAccount(fetch, account.id, next), success);
	}

	/**
	 * 확인한 계정에 임시 비밀번호를 발급하고 발급 대화상자로 한 번만 보여 준다.
	 * 계정 목록은 바뀌지 않으므로 다시 읽지 않는다. 실패하면 Backend 문구를 보여 준다.
	 */
	async function issue() {
		const target = issueTarget;
		if (!target) return;
		busy = true;
		message = null;
		try {
			issued = { email: target.email, ...(await issueTemporaryPassword(fetch, target.id)) };
		} catch (error) {
			message = {
				tone: 'error',
				text: error instanceof ApiError ? error.message : '요청을 처리하지 못했습니다.'
			};
		} finally {
			issueTarget = null;
			busy = false;
		}
	}

	/** 역할 선택을 바로 저장한다. 실패하면 선택 상자를 원래 역할로 되돌린다. */
	async function changeRole(account: AdminAccount, event: Event) {
		const select = event.currentTarget as HTMLSelectElement;
		const next = select.value as AdminRole;
		const saved = await change(
			account,
			{ role: next },
			`${account.email}의 역할을 ${adminRoleLabels[next]}(으)로 바꿨습니다.`
		);
		if (!saved) select.value = account.role;
	}
</script>

<section class="panel" aria-labelledby="add-admin-title">
	<header><h2 id="add-admin-title">관리자 추가</h2></header>
	<form class="add-form" onsubmit={add}>
		<label
			><span>이메일</span><input
				type="email"
				name="email"
				required
				placeholder="name@example.com"
				disabled={busy}
				bind:value={email}
			/></label
		>
		<label
			><span>역할</span><select
				name="role"
				aria-label="새 관리자 역할"
				disabled={busy}
				bind:value={role}
			>
				{#each adminRoles as option (option)}<option value={option}
						>{adminRoleLabels[option]}</option
					>{/each}
			</select></label
		>
		<button class="primary" type="submit" disabled={busy}>추가</button>
	</form>
</section>

{#if message}<p
		class="message"
		class:error={message.tone === 'error'}
		role={message.tone === 'error' ? 'alert' : 'status'}
	>
		{message.text}
	</p>{/if}

<section class="panel" aria-labelledby="admin-list-title">
	<header>
		<h2 id="admin-list-title">관리자 계정</h2>
		<span>{accounts.length}명</span>
	</header>
	<div class="table-region">
		<table>
			<thead>
				<tr><th>이메일</th><th>역할</th><th>상태</th><th>등록</th><th>관리</th></tr>
			</thead>
			<tbody>
				{#each accounts as account (account.id)}
					<tr>
						<td><strong>{account.email}</strong></td>
						<td>
							<select
								aria-label={`${account.email} 역할`}
								value={account.role}
								disabled={busy}
								onchange={(event) => changeRole(account, event)}
							>
								{#each adminRoles as option (option)}<option value={option}
										>{adminRoleLabels[option]}</option
									>{/each}
							</select>
						</td>
						<td
							><StatusBadge
								label={adminAccountStatusLabels[account.status]}
								tone={account.status === 'ACTIVE' ? 'success' : 'neutral'}
								compact
							/></td
						>
						<td>{account.createdBy}<small>{formatDateTime(account.createdAt)}</small></td>
						<td>
							{#if account.status === 'ACTIVE'}
								<button
									type="button"
									disabled={busy}
									onclick={() =>
										change(
											account,
											{ status: 'DISABLED' },
											`${account.email} 계정을 비활성화했습니다.`
										)}>비활성화</button
								>
							{:else}
								<button
									type="button"
									disabled={busy}
									onclick={() =>
										change(
											account,
											{ status: 'ACTIVE' },
											`${account.email} 계정을 다시 활성화했습니다.`
										)}>다시 활성화</button
								>
							{/if}
							<button type="button" disabled={busy} onclick={() => (issueTarget = account)}
								>임시 비밀번호 발급</button
							>
						</td>
					</tr>
				{:else}
					<tr><td colspan="5">등록된 관리자가 없습니다.</td></tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>

<ConfirmDialog
	open={issueTarget !== null}
	title="임시 비밀번호를 발급할까요?"
	description={`${issueTarget?.email ?? ''} 계정의 지금 비밀번호는 더 이상 맞지 않고, 이 계정의 로그인이 모두 끝납니다. 잠겨 있었다면 잠금도 풀립니다.`}
	confirmLabel="발급"
	confirming={busy}
	onconfirm={issue}
	oncancel={() => (issueTarget = null)}
/>

{#if issued}<TemporaryPasswordDialog
		email={issued.email}
		temporaryPassword={issued.temporaryPassword}
		expiresAt={issued.expiresAt}
		onclose={() => (issued = null)}
	/>{/if}

<style>
	.panel {
		margin-top: 16px;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 8px;
	}
	.panel > header {
		display: flex;
		justify-content: space-between;
		padding: 16px;
		border-bottom: 1px solid var(--border);
	}
	.panel > header span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	.add-form {
		display: flex;
		align-items: end;
		flex-wrap: wrap;
		gap: 8px;
		padding: 14px 16px;
	}
	label {
		display: grid;
		gap: 6px;
	}
	label > span {
		color: var(--muted);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	input {
		width: min(100%, 320px);
	}
	button,
	input,
	select {
		min-height: 36px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-size: var(--font-size-body-sm);
	}
	button {
		cursor: pointer;
		font-weight: var(--font-weight-semibold);
	}
	button:disabled,
	select:disabled {
		opacity: 0.65;
		cursor: default;
	}
	.primary {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}
	.message {
		margin: 16px 0 0;
		padding: 12px 14px;
		border-radius: 6px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-body-sm);
	}
	.message.error {
		background: color-mix(in srgb, var(--danger) 8%, white);
		color: var(--danger);
	}
	.table-region {
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th,
	td {
		padding: 12px 14px;
		border-bottom: 1px solid var(--border);
		text-align: left;
		font-size: var(--font-size-body-sm);
		white-space: nowrap;
	}
	th {
		background: var(--grayscale-50);
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	td button + button {
		margin-left: 6px;
	}
	td small {
		display: block;
		margin-top: 4px;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
</style>
