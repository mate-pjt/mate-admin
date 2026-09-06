<script lang="ts">
	import { resolve } from '$app/paths';
	import PageHeader from '$lib/ui/page-header/PageHeader.svelte';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import DeadlineReminderManager from '$lib/features/bid-deadline-reminders/ui/DeadlineReminderManager.svelte';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
</script>

<PageHeader
	eyebrow="운영 정책"
	title="마감 사전 알림"
	description="서비스 전체에 적용되는 알림 간격을 조회하고 관리합니다."
>
	{#snippet actions()}<a href={resolve('/operation-policies')}>운영 정책으로</a>{/snippet}
</PageHeader>
{#if !data.allowed}<PageState
		title="접근 권한이 없습니다"
		description="운영 정책 조회 권한이 필요합니다."
	/>
{:else}{#key data}<DeadlineReminderManager rules={data.rules} failure={data.failure} />{/key}{/if}
