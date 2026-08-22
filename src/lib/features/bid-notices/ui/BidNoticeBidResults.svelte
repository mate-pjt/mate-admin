<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { toLoadError, type LoadError } from '$lib/api/load-error';
	import { getBidNoticeResults, getBidResultParticipants } from '../api/bid-notice-result-api';
	import type { BidNoticeDetail } from '../domain/bid-notice';
	import {
		buildBidResultClassificationSummaries,
		assertBidResultClassificationContract,
		latestBidResult,
		newestBidResultsFirst,
		parseBidResultModalQuery
	} from '../domain/bid-notice-classification';
	import { assertParticipantResultIdentity } from '../domain/bid-notice-classification-contract';
	import type {
		BidNoticeResult,
		BidNoticeResultSection,
		BidResultClassificationState,
		BidResultParticipantPage
	} from '../domain/bid-notice-result';
	import {
		bidNoticeResultStatusLabel,
		bidNoticeResultStatusTone,
		bidResultCompletenessLabel,
		bidResultCompletenessTone,
		sectionCollectionReasonLabel,
		sectionCollectionStateLabel,
		sectionCollectionStatusTone,
		sectionFreshnessLabel,
		sourceValueLabel
	} from '../domain/bid-notice-labels';
	import { formatDateTime, formatNumber } from '$lib/ui/format';
	import PageState from '$lib/ui/page-state/PageState.svelte';
	import StatusBadge from '$lib/ui/status-badge/StatusBadge.svelte';
	import BidNoticeResultRoundDetail from './BidNoticeResultRoundDetail.svelte';

	let {
		notice,
		section: loadedSection,
		loadError: loadedLoadError,
		participants: loadedParticipants,
		participantsError: loadedParticipantsError,
		loading = false
	}: {
		notice: BidNoticeDetail;
		section: BidNoticeResultSection | null;
		loadError: LoadError | null;
		participants: BidResultParticipantPage | null;
		participantsError: LoadError | null;
		loading?: boolean;
	} = $props();
	let section = $state<BidNoticeResultSection | null>(null);
	let loadError = $state<LoadError | null>(null);
	let participants = $state<BidResultParticipantPage | null>(null);
	let participantsError = $state<LoadError | null>(null);
	let resultsRetrying = $state(false);
	let modalParticipantsRetrying = $state(false);
	let resultsRetryVersion = 0;
	let modalParticipantsRetryVersion = 0;

	// route가 새 URL resource를 전달할 때만 local retry 결과를 새 입력으로 교체한다.
	$effect(() => {
		section = loadedSection;
		loadError = loadedLoadError;
		resultsRetrying = false;
		resultsRetryVersion += 1;
	});

	$effect(() => {
		participants = loadedParticipants;
		participantsError = loadedParticipantsError;
		modalParticipantsRetrying = false;
		modalParticipantsRetryVersion += 1;
	});

	const selectedBidClsfcNo = $derived(notice.classificationContext.selectedBidClsfcNo);
	const modalQuery = $derived(parseBidResultModalQuery(page.url.searchParams));
	const modalResultId = $derived(modalQuery.bidResultId);
	const statusModalOpen = $derived(modalQuery.statusModalOpen);
	const modalOpen = $derived(modalQuery.modalOpen);
	const modalBidClsfcNo = $derived(page.url.searchParams.get('bidClsfcNo'));
	/** URL의 modal 분류가 상세 응답의 canonical catalog에 실제로 속할 때만 결과·상세 진입을 허용한다. */
	const modalClassificationIsKnown = $derived(
		modalBidClsfcNo !== null &&
			notice.classificationContext.scope === 'CLASSIFICATION' &&
			notice.classificationContext.classifications.some(
				({ bidClsfcNo }) => bidClsfcNo === modalBidClsfcNo
			)
	);
	const classificationSummaries = $derived(
		section ? buildBidResultClassificationSummaries(notice.classificationContext, section) : []
	);
	const noticeResults = $derived(section ? newestBidResultsFirst(section.results) : []);
	const modalResults = $derived(
		section && modalBidClsfcNo
			? newestBidResultsFirst(
					section.results.filter((result) => result.bidClsfcNo === modalBidClsfcNo)
				)
			: []
	);
	const modalResult = $derived(
		modalResultId ? (modalResults.find((result) => result.id === modalResultId) ?? null) : null
	);
	const modalState = $derived(
		section && modalBidClsfcNo
			? (section.classificationStates.find((state) => state.bidClsfcNo === modalBidClsfcNo) ?? null)
			: null
	);
	const inlineResults = $derived(
		section && selectedBidClsfcNo
			? newestBidResultsFirst(
					section.results.filter((result) => result.bidClsfcNo === selectedBidClsfcNo)
				)
			: []
	);
	const inlineState = $derived(
		section && selectedBidClsfcNo
			? (section.classificationStates.find((state) => state.bidClsfcNo === selectedBidClsfcNo) ??
					null)
			: null
	);
	let inlineResultId = $state<string | null>(null);
	const inlineResult = $derived(
		inlineResults.find((result) => result.id === inlineResultId) ?? latestBidResult(inlineResults)
	);
	let inlineParticipants = $state<BidResultParticipantPage | null>(null);
	let inlineParticipantsError = $state<LoadError | null>(null);
	let inlineParticipantsLoading = $state(false);
	let inlineParticipantPage = $state(0);
	let inlineRequestKey = $state<string | null>(null);
	let inlineRequestVersion = 0;
	let closeButton = $state<HTMLAnchorElement>();
	let modalElement = $state<HTMLDivElement>();
	let inlineContextBidClsfcNo = $state<string | null>(null);

	// 같은 component가 다른 분류 route에 재사용되어도 회차·page·늦은 참가업체 응답을 넘기지 않는다.
	$effect(() => {
		if (inlineContextBidClsfcNo === selectedBidClsfcNo) return;
		inlineContextBidClsfcNo = selectedBidClsfcNo;
		inlineResultId = null;
		inlineParticipantPage = 0;
		inlineParticipants = null;
		inlineParticipantsError = null;
		inlineRequestKey = null;
		inlineRequestVersion += 1;
	});

	// URL로 복원된 모달도 처음부터 닫기 control에 keyboard focus를 둔다.
	$effect(() => {
		if (modalOpen) queueMicrotask(() => closeButton?.focus());
	});

	// 선택 분류 본문은 URL이 아니라 실제 최신 회차와 local page가 정해진 뒤 참가업체를 요청한다.
	$effect(() => {
		if (!selectedBidClsfcNo || modalOpen || !inlineResult) return;
		void loadInlineParticipants(inlineResult, inlineParticipantPage);
	});

	const money = (value: number | null) =>
		sourceValueLabel(value, (provided) => `${formatNumber(provided)}원`);
	const resultDateTime = (value: string | null) => sourceValueLabel(value, formatDateTime);

	/** 전체 공고의 분류 행에는 낙찰 확정 금액만 표시하고 나머지는 실제 회차 상태로 대신한다. */
	function winningAmountLabel(result: BidNoticeResult): string {
		return result.resultStatus === 'AWARDED'
			? money(result.winner?.successfulBidAmount ?? null)
			: bidNoticeResultStatusLabel(result.resultStatus);
	}

	/** 전체 분류 행을 결과가 있으면 회차 모달로, 없으면 Backend 상태 모달로 연결한다. */
	function classificationModalHref(bidClsfcNo: string, result: BidNoticeResult | null): string {
		const params = cleanResultParams();
		params.set('tab', 'bid-results');
		params.set('bidClsfcNo', bidClsfcNo);
		if (result) params.set('bidResultId', result.id);
		else params.set('resultModal', 'open');
		return detailRouteHref(params);
	}

	/** 모달만 닫고 선택 분류 identity까지 제거해 전체 개찰결과 목록으로 돌아간다. */
	function closeModalHref(): string {
		const params = cleanResultParams();
		params.delete('bidClsfcNo');
		return detailRouteHref(params);
	}

	/** 모달 상태를 폐기하고 선택 분류 상세 route를 새로 load하도록 URL을 만든다. */
	function classificationDetailHref(): string {
		const params = cleanResultParams();
		if (modalBidClsfcNo) params.set('bidClsfcNo', modalBidClsfcNo);
		return detailRouteHref(params);
	}

	/** 같은 분류 모달에서 회차만 바꾸고 참가업체 pagination을 새 회차의 첫 페이지로 초기화한다. */
	function modalRoundHref(resultId: string): string {
		const params = new SvelteURLSearchParams(page.url.searchParams);
		params.set('bidResultId', resultId);
		params.delete('resultModal');
		params.delete('participantPage');
		return detailRouteHref(params);
	}

	function detailRouteHref(params: SvelteURLSearchParams): string {
		return `${resolve(`/bid-notices/${notice.id}`)}?${params.toString()}`;
	}

	/** 결과 화면을 떠날 때 모달과 참가업체 page identity가 다음 화면에 남지 않도록 정리한다. */
	function cleanResultParams(): SvelteURLSearchParams {
		const params = new SvelteURLSearchParams(page.url.searchParams);
		params.delete('purchaseItemPage');
		params.delete('sourceTracePage');
		params.delete('auditEventPage');
		params.delete('bidResultId');
		params.delete('resultModal');
		params.delete('participantPage');
		return params;
	}

	/** 선택 분류 본문에서는 회차를 local state로 바꿔 URL의 모달 의미와 섞이지 않게 한다. */
	function selectInlineRound(resultId: string): void {
		inlineResultId = resultId;
		inlineParticipantPage = 0;
		inlineParticipants = null;
		inlineParticipantsError = null;
	}

	/** 선택 분류의 현재 회차·페이지 참가업체만 요청하고 이전 회차의 늦은 응답은 폐기한다. */
	async function loadInlineParticipants(
		expectedResult: BidNoticeResult,
		participantPage: number
	): Promise<void> {
		const requestKey = `${expectedResult.id}:${participantPage}`;
		if (inlineRequestKey === requestKey) return;
		inlineRequestKey = requestKey;
		const requestVersion = ++inlineRequestVersion;
		inlineParticipantsLoading = true;
		inlineParticipantsError = null;
		try {
			const result = await getBidResultParticipants(
				fetch,
				notice.id,
				expectedResult.id,
				participantPage,
				50
			);
			assertParticipantResultIdentity(
				expectedResult.bidClsfcNo,
				expectedResult.rbidNo,
				result.bidClsfcNo,
				result.rbidNo
			);
			if (requestVersion !== inlineRequestVersion) return;
			inlineParticipants = result;
		} catch (error) {
			if (requestVersion !== inlineRequestVersion) return;
			inlineParticipants = null;
			inlineParticipantsError = {
				...toLoadError(error),
				title: '참여업체를 불러오지 못했습니다.'
			};
		} finally {
			if (requestVersion === inlineRequestVersion) inlineParticipantsLoading = false;
		}
	}

	/** 참가업체 pagination을 바꾸면 같은 회차의 새 page를 다시 요청하도록 이전 요청 identity를 버린다. */
	function changeInlineParticipantPage(targetPage: number): void {
		if (!inlineResult || targetPage < 0) return;
		inlineParticipantPage = targetPage;
		inlineRequestKey = null;
	}

	/** 실패한 현재 회차·page 요청만 다시 실행하고 선택한 분류나 회차는 바꾸지 않는다. */
	function retryInlineParticipants(): void {
		if (!inlineResult) return;
		inlineRequestKey = null;
		void loadInlineParticipants(inlineResult, inlineParticipantPage);
	}

	/** 결과 retry가 시작된 공고·분류·모달 URL과 현재 화면이 같은지 비교할 identity를 만든다. */
	function resultRetryContextKey(): string {
		return `${notice.id}:${selectedBidClsfcNo ?? 'overall'}:${modalOpen}:${modalBidClsfcNo ?? ''}:${modalResultId ?? ''}:${statusModalOpen}`;
	}

	/** 참가업체 URL의 유효한 0-based page만 사용하고 잘못된 값은 route 기본값과 같은 0으로 맞춘다. */
	function modalParticipantPage(): number {
		const rawPage = page.url.searchParams.get('participantPage');
		const participantPage = rawPage && /^\d+$/.test(rawPage) ? Number(rawPage) : 0;
		return Number.isSafeInteger(participantPage) ? participantPage : 0;
	}

	/** 참가업체 retry가 시작된 공고·회차·page와 현재 모달이 같은지 비교할 identity를 만든다. */
	function modalParticipantRetryContextKey(resultId: string | null): string {
		return `${notice.id}:${resultId ?? ''}:${modalParticipantPage()}`;
	}

	/** 결과 section retry는 현재 전체/선택 scope의 결과 API만 호출하고 이미 받은 참가업체 page는 유지한다. */
	async function retryResults(): Promise<void> {
		if (resultsRetrying) return;
		if (modalQuery.invalid) {
			section = null;
			loadError = {
				status: 0,
				title: '개찰결과 주소를 확인할 수 없습니다.',
				description: '분류별 개찰·낙찰 목록에서 실제 회차를 다시 선택해 주세요.'
			};
			return;
		}
		if (modalOpen && !modalClassificationIsKnown) {
			section = null;
			loadError = {
				status: 0,
				title: '결과 분류를 확인할 수 없습니다.',
				description: '현재 공고의 실제 분류에서 개찰·낙찰 결과를 다시 선택해 주세요.'
			};
			return;
		}
		const requestedContextKey = resultRetryContextKey();
		const requestVersion = ++resultsRetryVersion;
		resultsRetrying = true;
		loadError = null;
		try {
			const resultScopeBidClsfcNo = modalOpen ? null : selectedBidClsfcNo;
			const result = await getBidNoticeResults(fetch, notice.id, resultScopeBidClsfcNo);
			assertBidResultClassificationContract(
				notice.classificationContext,
				result,
				resultScopeBidClsfcNo
			);
			if (requestVersion !== resultsRetryVersion || requestedContextKey !== resultRetryContextKey())
				return;
			section = result;
		} catch (error) {
			if (requestVersion !== resultsRetryVersion || requestedContextKey !== resultRetryContextKey())
				return;
			loadError = { ...toLoadError(error), title: '개찰·낙찰 결과를 불러오지 못했습니다.' };
		} finally {
			if (requestVersion === resultsRetryVersion && requestedContextKey === resultRetryContextKey())
				resultsRetrying = false;
		}
	}

	/** modal 참가업체 retry는 검증된 현재 회차의 page API만 호출하고 결과 section은 다시 요청하지 않는다. */
	async function retryModalParticipants(): Promise<void> {
		if (!modalResult || modalParticipantsRetrying) return;
		const expectedResult = modalResult;
		const safeParticipantPage = modalParticipantPage();
		const requestedContextKey = modalParticipantRetryContextKey(expectedResult.id);
		const requestVersion = ++modalParticipantsRetryVersion;
		modalParticipantsRetrying = true;
		participantsError = null;
		try {
			const result = await getBidResultParticipants(
				fetch,
				notice.id,
				expectedResult.id,
				safeParticipantPage,
				50
			);
			assertParticipantResultIdentity(
				expectedResult.bidClsfcNo,
				expectedResult.rbidNo,
				result.bidClsfcNo,
				result.rbidNo
			);
			if (
				requestVersion !== modalParticipantsRetryVersion ||
				requestedContextKey !== modalParticipantRetryContextKey(modalResult?.id ?? null)
			)
				return;
			participants = result;
		} catch (error) {
			if (
				requestVersion !== modalParticipantsRetryVersion ||
				requestedContextKey !== modalParticipantRetryContextKey(modalResult?.id ?? null)
			)
				return;
			participants = null;
			participantsError = {
				...toLoadError(error),
				title: '참여업체를 불러오지 못했습니다.'
			};
		} finally {
			if (
				requestVersion === modalParticipantsRetryVersion &&
				requestedContextKey === modalParticipantRetryContextKey(modalResult?.id ?? null)
			)
				modalParticipantsRetrying = false;
		}
	}

	/** 결과 유무와 분류별 수집 상태·stale 여부를 합쳐 Backend 사실이 생략되지 않는 상태 문구를 만든다. */
	function classificationStateLabel(state: BidResultClassificationState | null): string {
		if (!state) return '상태 계약 누락';
		if (
			state.completeness === 'NOT_PUBLISHED' &&
			state.sectionCollectionState.status === 'SUCCEEDED'
		) {
			return state.sectionCollectionState.freshness === 'STALE'
				? '결과 미공개 · 이전 데이터 표시 중'
				: '결과 미공개';
		}
		return `${bidResultCompletenessLabel(state.completeness)} · ${sectionCollectionStateLabel(state.sectionCollectionState)}`;
	}

	/** 모달에서 Escape 닫기와 Tab 순환을 제공해 keyboard focus가 배경 화면으로 빠지지 않게 한다. */
	function handleKeydown(event: KeyboardEvent): void {
		if (!modalOpen) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			void closeModal(event);
			return;
		}
		if (event.key !== 'Tab' || !modalElement) return;
		const focusable = Array.from(
			modalElement.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex="0"]')
		);
		if (!focusable.length) return;
		const first = focusable[0];
		const last = focusable.at(-1) ?? first;
		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	}

	/** 모달 URL을 닫은 뒤 방금 열었던 분류 행으로 focus를 복귀시킨다. */
	async function closeModal(event: Event): Promise<void> {
		event.preventDefault();
		const triggerIdentity = modalBidClsfcNo;
		// closeModalHref는 이 공고의 resolve된 route만 반환한다.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(closeModalHref());
		if (!triggerIdentity) return;
		queueMicrotask(() => {
			document
				.querySelector<HTMLElement>(`[data-result-classification="${CSS.escape(triggerIdentity)}"]`)
				?.focus();
		});
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- 모든 query href helper는 detailRouteHref에서 현재 공고의 resolve된 route로 귀결된다. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->
{#if resultsRetrying && !section}
	<PageState
		title="개찰·낙찰 결과를 다시 불러오는 중입니다."
		description="현재 결과 scope만 확인하고 있습니다."
	/>
{:else if loadError}
	<PageState
		title={loadError.title}
		description={loadError.description}
		actionLabel="다시 시도"
		onaction={retryResults}
	/>
{:else if section}
	<section class="results" aria-busy={loading || resultsRetrying}>
		<div class="heading">
			<div>
				<h2>개찰·낙찰</h2>
				<p>
					{selectedBidClsfcNo && !modalOpen
						? `${selectedBidClsfcNo}분류의 회차별 결과와 투찰 내역입니다.`
						: '분류별 최신 개찰·낙찰 결과입니다.'}
				</p>
			</div>
			<StatusBadge
				label={sectionCollectionStateLabel(section.sectionCollectionState)}
				tone={sectionCollectionStatusTone(section.sectionCollectionState.status)}
				compact
			/>
		</div>

		{#if section.sectionCollectionState.status === 'FAILED' || section.sectionCollectionState.status === 'PARTIALLY_FAILED'}
			<div class="collection-notice" role="status">
				<strong>{sectionCollectionReasonLabel(section.sectionCollectionState.reasonCode)}</strong>
				<span>{sectionFreshnessLabel(section.sectionCollectionState.freshness)}</span>
			</div>
		{/if}

		{#if !selectedBidClsfcNo || modalOpen}
			<div class="common-schedule">
				<span>공통 예정 개찰</span><strong>{resultDateTime(notice.schedule.openAt)}</strong>
			</div>
			{#if notice.classificationContext.scope === 'NOTICE'}
				{#if noticeResults.length}
					<div class="classification-results" aria-label="공고 개찰결과">
						{#each noticeResults as result (result.id)}
							<div class="classification-result notice-result">
								<div>
									<strong>{result.rbidNo}회차</strong><span
										>실제 개찰 {resultDateTime(result.actualOpenAt)}</span
									>
								</div>
								<div class="classification-outcome">
									<StatusBadge
										label={bidNoticeResultStatusLabel(result.resultStatus)}
										tone={bidNoticeResultStatusTone(result.resultStatus)}
										compact
									/><strong>{winningAmountLabel(result)}</strong>
								</div>
							</div>
						{/each}
					</div>
				{:else}
					<div class="empty">
						<strong>{bidResultCompletenessLabel(section.completeness)}</strong><span
							>{sectionCollectionStateLabel(section.sectionCollectionState)}</span
						>
					</div>
				{/if}
			{:else if classificationSummaries.length}
				<div class="classification-results" aria-label="분류별 개찰결과">
					{#each classificationSummaries as summary (summary.bidClsfcNo)}
						<a
							class="classification-result"
							data-result-classification={summary.bidClsfcNo}
							href={classificationModalHref(summary.bidClsfcNo, summary.latestResult)}
						>
							<div>
								<strong>{summary.bidClsfcNo}분류</strong><span
									>{classificationStateLabel(summary.state)}</span
								>
							</div>
							{#if summary.latestResult}
								<div class="classification-outcome">
									<StatusBadge
										label={bidNoticeResultStatusLabel(summary.latestResult.resultStatus)}
										tone={bidNoticeResultStatusTone(summary.latestResult.resultStatus)}
										compact
									/>
									<strong>{winningAmountLabel(summary.latestResult)}</strong><small
										>{summary.latestResult.rbidNo}회차</small
									>
								</div>
							{:else}
								<StatusBadge
									label={classificationStateLabel(summary.state)}
									tone={summary.state
										? summary.state.completeness === 'NOT_PUBLISHED' &&
											summary.state.sectionCollectionState.status === 'SUCCEEDED'
											? bidResultCompletenessTone(summary.state.completeness)
											: sectionCollectionStatusTone(summary.state.sectionCollectionState.status)
										: 'danger'}
									compact
								/>
							{/if}
						</a>
					{/each}
				</div>
			{:else}
				<div class="empty">
					<strong>확인된 분류가 없습니다.</strong><span
						>{sectionCollectionStateLabel(section.sectionCollectionState)} · Backend 분류 catalog 0건</span
					>
				</div>
			{/if}
		{:else if inlineResult}
			<div class="round-layout">
				<nav class="round-selector" aria-label="개찰 회차 선택">
					{#each inlineResults as result (result.id)}
						<button
							type="button"
							class:active={inlineResult.id === result.id}
							aria-pressed={inlineResult.id === result.id}
							onclick={() => selectInlineRound(result.id)}>{result.rbidNo}회차</button
						>
					{/each}
				</nav>
				<div class="result-detail">
					<BidNoticeResultRoundDetail
						result={inlineResult}
						participants={inlineParticipants}
						participantsError={inlineParticipantsError}
						participantsLoading={inlineParticipantsLoading}
						onparticipantsretry={retryInlineParticipants}
						onpagechange={changeInlineParticipantPage}
					/>
				</div>
			</div>
		{:else}
			<div class="empty">
				<strong>{classificationStateLabel(inlineState)}</strong>
				{#if inlineState}<span
						>{sectionCollectionReasonLabel(inlineState.sectionCollectionState.reasonCode)} · {sectionFreshnessLabel(
							inlineState.sectionCollectionState.freshness
						)}</span
					>{:else}<span>Backend가 선택 분류 상태를 제공하지 않았습니다.</span>{/if}
			</div>
		{/if}
	</section>
{/if}

{#if modalOpen && section && modalBidClsfcNo && modalClassificationIsKnown}
	<div class="modal-backdrop" role="presentation">
		<div
			bind:this={modalElement}
			class="result-modal"
			role="dialog"
			aria-modal="true"
			aria-labelledby="result-modal-title"
		>
			<header class="modal-header">
				<div>
					<span>{notice.header.noticeName}</span>
					<h2 id="result-modal-title">{modalBidClsfcNo}분류 개찰·낙찰</h2>
				</div>
				<div class="modal-actions">
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve --><a
						class="detail-link"
						data-sveltekit-reload
						href={classificationDetailHref()}>해당 분류 상세로 이동</a
					>
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve --><a
						bind:this={closeButton}
						class="close"
						href={closeModalHref()}
						aria-label="닫기"
						onclick={closeModal}>×</a
					>
				</div>
			</header>
			<div class="modal-body" aria-busy={loading}>
				{#if modalResult}
					<nav class="round-selector" aria-label="모달 개찰 회차 선택">
						{#each modalResults as result (result.id)}
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve --><a
								class:active={modalResult.id === result.id}
								aria-current={modalResult.id === result.id ? 'page' : undefined}
								href={modalRoundHref(result.id)}>{result.rbidNo}회차</a
							>
						{/each}
					</nav>
					<BidNoticeResultRoundDetail
						result={modalResult}
						{participants}
						{participantsError}
						participantsLoading={loading || modalParticipantsRetrying}
						onparticipantsretry={retryModalParticipants}
					/>
				{:else if modalResultId}
					<div class="status-modal error" role="alert">
						<strong>{participantsError?.title ?? '선택한 개찰결과를 확인할 수 없습니다.'}</strong>
						<p>
							{participantsError?.description ?? '현재 분류에 속한 실제 회차를 다시 선택해 주세요.'}
						</p>
					</div>
				{:else}
					<div class="status-modal">
						<strong>{classificationStateLabel(modalState)}</strong>
						{#if modalState}
							<StatusBadge
								label={bidResultCompletenessLabel(modalState.completeness)}
								tone={bidResultCompletenessTone(modalState.completeness)}
								compact
							/>
							<p>
								{sectionCollectionStateLabel(modalState.sectionCollectionState)} · {sectionCollectionReasonLabel(
									modalState.sectionCollectionState.reasonCode
								)} · {sectionFreshnessLabel(modalState.sectionCollectionState.freshness)}
							</p>
						{:else}<p>Backend가 이 분류의 결과 상태를 제공하지 않았습니다.</p>{/if}
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}

<!-- eslint-enable svelte/no-navigation-without-resolve -->

<style>
	.results {
		padding: 18px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}
	.heading,
	.classification-result,
	.common-schedule,
	.modal-header,
	.modal-actions {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	.heading p,
	.status-modal p {
		margin: 3px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.collection-notice,
	.common-schedule {
		margin-top: 12px;
		padding: 10px 12px;
		border: 1px solid var(--warning-200, var(--border));
		background: var(--warning-50, var(--grayscale-50));
		font-size: var(--font-size-caption);
	}
	.collection-notice {
		display: flex;
		justify-content: space-between;
		gap: 12px;
	}
	.classification-results {
		display: grid;
		gap: 9px;
		margin-top: 14px;
	}
	.classification-result {
		padding: 13px 14px;
		border: 1px solid var(--grayscale-200);
		border-radius: 7px;
		background: var(--basic-white);
	}
	.classification-result:hover {
		border-color: var(--primary-300);
		background: var(--primary-100);
	}
	.classification-result > div:first-child,
	.classification-outcome {
		display: grid;
		gap: 4px;
	}
	.classification-result span,
	.classification-result small {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.classification-outcome {
		justify-items: end;
	}
	.round-layout {
		display: grid;
		grid-template-columns: 150px minmax(0, 1fr);
		gap: 14px;
		margin-top: 16px;
	}
	.round-selector {
		display: flex;
		align-items: stretch;
		flex-direction: column;
		gap: 6px;
	}
	.round-selector button,
	.round-selector a {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		justify-content: center;
		padding: 0 11px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.round-selector .active {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}
	.result-detail {
		min-width: 0;
	}
	.empty,
	.status-modal {
		display: grid;
		min-height: 180px;
		place-content: center;
		justify-items: center;
		gap: 8px;
		padding: 28px;
		text-align: center;
	}
	.modal-backdrop {
		position: fixed;
		inset: 0;
		z-index: 80;
		display: grid;
		place-items: center;
		padding: 20px;
		background: rgb(0 0 0 / 0.46);
	}
	.result-modal {
		width: min(100%, 980px);
		max-height: calc(100vh - 40px);
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		box-shadow: 0 18px 60px rgb(0 0 0 / 0.2);
	}
	.modal-header {
		align-items: flex-start;
		padding: 16px 18px;
		border-bottom: 1px solid var(--border);
	}
	.modal-header span {
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	.modal-body {
		max-height: calc(100vh - 125px);
		overflow-y: auto;
		padding: 18px;
	}
	.modal-body > .round-selector {
		align-items: center;
		flex-direction: row;
		flex-wrap: wrap;
		margin-bottom: 14px;
	}
	.modal-actions {
		align-items: stretch;
	}
	.detail-link,
	.close {
		display: inline-flex;
		min-height: 36px;
		align-items: center;
		justify-content: center;
		padding: 0 12px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	.detail-link {
		border-color: var(--primary);
		color: var(--primary-700);
	}
	.close {
		width: 36px;
		padding: 0;
		font-size: 22px;
	}
	@media (max-width: 680px) {
		.results,
		.modal-body {
			padding: 14px;
		}
		.heading,
		.classification-result,
		.modal-header {
			align-items: stretch;
			flex-direction: column;
		}
		.classification-outcome {
			justify-items: start;
		}
		.round-layout {
			grid-template-columns: 1fr;
		}
		.round-selector {
			flex-direction: row;
			overflow-x: auto;
		}
		.round-selector button,
		.round-selector a {
			flex: 0 0 auto;
		}
		.modal-actions {
			justify-content: space-between;
		}
		.detail-link {
			flex: 1;
		}
	}
</style>
