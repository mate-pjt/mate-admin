<script lang="ts">
	import { resolve } from '$app/paths';
	import {
		getAppliedBidNoticeFilterChips,
		hasSupportedBidNoticeFilters,
		isBidNoticeAmountRangeValid,
		isBidNoticeDateRangeValid,
		type BidNoticeQuery
	} from '../domain/bid-notice-query';

	let { query, mockMode = false }: { query: BidNoticeQuery; mockMode?: boolean } = $props();

	const appliedChips = $derived(getAppliedBidNoticeFilterChips(query));
	const supportedFilterActive = $derived(hasSupportedBidNoticeFilters(query));
	const validDateRange = $derived(isBidNoticeDateRangeValid(query));
	const validAmountRange = $derived(isBidNoticeAmountRangeValid(query));
	const resetHref = $derived(
		mockMode ? `${resolve('/bid-notices')}?mock=true` : resolve('/bid-notices')
	);

	function omitEmptyControls(event: SubmitEvent): void {
		const form = event.currentTarget as HTMLFormElement;
		const disabledControls = Array.from(form.elements).filter(
			(control): control is HTMLInputElement | HTMLSelectElement =>
				(control instanceof HTMLInputElement || control instanceof HTMLSelectElement) &&
				control.value === ''
		);
		for (const control of disabledControls) control.disabled = true;
		setTimeout(() => {
			for (const control of disabledControls) control.disabled = false;
		}, 0);
	}

	const quickFilters = [
		['ACTION_REQUIRED', '조치 필요'],
		['ENRICHMENT_INCOMPLETE', '보강 미완료'],
		['COLLECTION_FAILED', '수집 실패'],
		['A_VALUE_REVIEW', 'A값 검토 필요'],
		['BASE_AMOUNT_MISSING', '기초금액 미수신'],
		['REGION_REVIEW', '지역 매핑 검토'],
		['INDUSTRY_MISSING', '업종 정보 누락'],
		['DATA_ANOMALY', '데이터 이상'],
		['CLOSING_TODAY', '오늘 마감'],
		['CHANGED_OR_CANCELLED', '취소·정정']
	] as const;

	const noticeStatuses = [
		['NORMAL', '일반'],
		['MODIFIED', '변경'],
		['CANCELLED', '취소'],
		['REBID', '재입찰']
	] as const;

	const eligibilityFlags = [
		['LOCAL_RESTRICTED', '지역 제한'],
		['JOINT_VENTURE_MANDATORY', '공동수급 필수'],
		['PQ_REQUIRED', 'PQ 필요'],
		['PERFORMANCE_RECORD_REQUIRED', '실적 제한'],
		['SITE_EXPLANATION_REQUIRED', '현장 설명 필요'],
		['CROSS_MARKET_ALLOWED', '상호시장 허용'],
		['DETAILED_BID', '내역입찰']
	] as const;

	const contractMethods = [
		['GENERAL', '일반경쟁'],
		['LIMITED', '제한경쟁'],
		['NOMINATION', '지명경쟁'],
		['PRIVATE', '수의계약']
	] as const;

	const baseAmountStatuses = [
		['UNCHECKED', '확인 전'],
		['PUBLISHED', '공개 완료'],
		['RECHECK_EXHAUSTED', '재확인 실패']
	] as const;

	const aValueStatuses = [
		['WAITING_BASE_AMOUNT', '기초금액 대기'],
		['APPLICABILITY_UNKNOWN', '적용 여부 미확정'],
		['NOT_APPLICABLE', '적용 대상 아님'],
		['PUBLISHED', '획득 완료'],
		['RECONCILIATION_REQUIRED', '구성요소 검토 필요'],
		['RECHECK_EXHAUSTED', '재확인 실패']
	] as const;

	const regionCollectionStatuses = [
		['UNKNOWN', '수집 전'],
		['HAS_ROWS', '지역 있음'],
		['NO_ROWS', '제한 없음'],
		['FETCH_FAILED', '수집 실패']
	] as const;

	const regionMappingStatuses = [
		['MATCHED_EXACT', '정확히 매핑'],
		['MATCHED_BY_NORMALIZATION', '정규화 매핑'],
		['MATCHED_BY_ALIAS', '별칭 매핑'],
		['NEEDS_REVIEW', '검토 필요'],
		['UNMATCHED', '매핑 실패']
	] as const;

	const qualityFlags = [
		['MISSING_SCHEDULE', '일정 누락'],
		['MISSING_AMOUNT', '전체 금액 누락'],
		['PUBLISHED_BASE_PRICE_MISSING', '공개 상태지만 기초금액 없음'],
		['LOCAL_RESTRICTED_WITHOUT_REGION', '지역 제한인데 참가 지역 없음'],
		['INDUSTRY_RESTRICTED_WITHOUT_INDUSTRY', '업종 제한인데 업종 없음'],
		['ORIGINAL_NOTICE_MISSING', '원문 연결 없음']
	] as const;
</script>

<section class="filter-panel" aria-labelledby="bid-notice-filter-title">
	<div class="filter-heading">
		<div>
			<h2 id="bid-notice-filter-title">공고 필터</h2>
			<p>검색 조건과 수집·보강 상태를 함께 확인합니다.</p>
		</div>
	</div>

	<form method="GET" onsubmit={omitEmptyControls}>
		{#if mockMode}<input type="hidden" name="mock" value="true" />{/if}
		<fieldset class="quick-filter-group">
			<legend>빠른 필터</legend>
			<div class="quick-filters">
				{#each quickFilters as [value, label] (value)}
					<label>
						<input
							type="checkbox"
							name="quickFilter"
							{value}
							checked={query.quickFilters.includes(value)}
						/>
						<span>{label}</span>
					</label>
				{/each}
			</div>
		</fieldset>

		<div class="primary-fields">
			<label class="search-field">
				<span>통합 검색</span>
				<input
					name="keyword"
					value={query.keyword ?? ''}
					placeholder="공고명·공고번호·공고기관·수요기관"
				/>
			</label>
			<label>
				<span>업무 구분</span>
				<select name="bidType">
					<option value="">전체</option>
					<option value="CONSTRUCTION" selected={query.bidType === 'CONSTRUCTION'}>공사</option>
					<option value="SERVICE" selected={query.bidType === 'SERVICE'}>용역</option>
					<option value="GOODS" selected={query.bidType === 'GOODS'}>물품</option>
				</select>
			</label>
			<label>
				<span>진행 상태</span>
				<select name="scheduleStatus">
					<option value="">전체</option>
					<option value="UPCOMING" selected={query.scheduleStatus === 'UPCOMING'}>진행 전</option>
					<option value="OPEN" selected={query.scheduleStatus === 'OPEN'}>투찰 중</option>
					<option value="CLOSED" selected={query.scheduleStatus === 'CLOSED'}>마감</option>
					<option value="OPENED" selected={query.scheduleStatus === 'OPENED'}>개찰 완료</option>
				</select>
			</label>
			<label>
				<span>목록 수</span>
				<select name="size">
					<option value="20" selected={query.size === 20}>20개</option>
					<option value="50" selected={query.size === 50}>50개</option>
					<option value="100" selected={query.size === 100}>100개</option>
				</select>
			</label>
		</div>

		<div class="date-fields">
			<label>
				<span>기간 기준</span>
				<select name="dateType">
					<option value="NOTICE_PUBLISHED" selected={query.dateType === 'NOTICE_PUBLISHED'}
						>공고 게시</option
					>
					<option value="BID_CLOSE" selected={query.dateType === 'BID_CLOSE'}>투찰 마감</option>
					<option value="BID_BEGIN" selected={query.dateType === 'BID_BEGIN'}>입찰 시작</option>
					<option value="OPEN" selected={query.dateType === 'OPEN'}>개찰</option>
				</select>
			</label>
			<label>
				<span>시작일</span>
				<input type="date" name="from" value={query.from ?? ''} />
			</label>
			<label>
				<span>종료일</span>
				<input type="date" name="to" value={query.to ?? ''} />
			</label>
			{#if !validDateRange}
				<p class="invalid-date" role="alert">
					시작일은 종료일보다 늦을 수 없습니다. 날짜 조건은 API에 전달하지 않습니다.
				</p>
			{/if}
		</div>

		<details>
			<summary>
				<span>공고 상태·참가 조건</span>
			</summary>
			<div class="details-content">
				<fieldset>
					<legend>공고 상태</legend>
					<div class="checkbox-grid">
						{#each noticeStatuses as [value, label] (value)}
							<label>
								<input
									type="checkbox"
									name="status"
									{value}
									checked={query.statuses.includes(value)}
								/>
								<span>{label}</span>
							</label>
						{/each}
					</div>
				</fieldset>
				<div class="text-fields">
					<label>
						<span>업종</span>
						<input
							name="industryKeyword"
							value={query.industryKeyword ?? ''}
							placeholder="업종명·면허명"
						/>
					</label>
					<label>
						<span>참가 가능 지역</span>
						<input
							name="participationRegionKeyword"
							value={query.participationRegionKeyword ?? ''}
							placeholder="시·도 또는 시·군·구"
						/>
					</label>
				</div>
				<fieldset>
					<legend>참가 자격</legend>
					<div class="checkbox-grid wide">
						{#each eligibilityFlags as [value, label] (value)}
							<label>
								<input
									type="checkbox"
									name="eligibilityFlag"
									{value}
									checked={query.eligibilityFlags.includes(value)}
								/>
								<span>{label}</span>
							</label>
						{/each}
					</div>
				</fieldset>
				<fieldset>
					<legend>계약 방식</legend>
					<div class="checkbox-grid">
						{#each contractMethods as [value, label] (value)}
							<label>
								<input
									type="checkbox"
									name="contractMethod"
									{value}
									checked={query.contractMethods.includes(value)}
								/>
								<span>{label}</span>
							</label>
						{/each}
					</div>
				</fieldset>
			</div>
		</details>

		<details>
			<summary>
				<span>금액·기초금액·A값</span>
			</summary>
			<div class="details-content">
				<div class="amount-fields">
					<label>
						<span>금액 기준</span>
						<select name="amountType">
							<option value="BASE_PRICE" selected={query.amountType === 'BASE_PRICE'}
								>기초금액</option
							>
							<option value="ESTIMATED_PRICE" selected={query.amountType === 'ESTIMATED_PRICE'}
								>추정가격</option
							>
							<option value="BUDGET" selected={query.amountType === 'BUDGET'}>배정예산</option>
						</select>
					</label>
					<label>
						<span>최소 금액</span>
						<input
							type="number"
							name="minAmount"
							min="0"
							step="10000"
							value={query.minAmount ?? ''}
							placeholder="0"
						/>
					</label>
					<label>
						<span>최대 금액</span>
						<input
							type="number"
							name="maxAmount"
							min="0"
							step="10000"
							value={query.maxAmount ?? ''}
							placeholder="제한 없음"
						/>
					</label>
					<label>
						<span>값 유무</span>
						<select name="amountPresence">
							<option value="">전체</option>
							<option value="HAS_VALUE" selected={query.amountPresence === 'HAS_VALUE'}
								>값 있음</option
							>
							<option value="MISSING" selected={query.amountPresence === 'MISSING'}>값 없음</option>
						</select>
					</label>
					<label>
						<span>낙찰하한율 최소</span>
						<input
							type="number"
							name="lowerBoundRateMin"
							min="0"
							max="100"
							step="0.001"
							value={query.lowerBoundRateMin ?? ''}
						/>
					</label>
					<label>
						<span>낙찰하한율 최대</span>
						<input
							type="number"
							name="lowerBoundRateMax"
							min="0"
							max="100"
							step="0.001"
							value={query.lowerBoundRateMax ?? ''}
						/>
					</label>
				</div>
				{#if !validAmountRange}
					<p class="invalid-date" role="alert">최소 금액은 최대 금액보다 클 수 없습니다.</p>
				{/if}
				<fieldset>
					<legend>기초금액 공개 상태</legend>
					<div class="checkbox-grid">
						{#each baseAmountStatuses as [value, label] (value)}
							<label>
								<input
									type="checkbox"
									name="baseAmountStatus"
									{value}
									checked={query.baseAmountStatuses.includes(value)}
								/>
								<span>{label}</span>
							</label>
						{/each}
					</div>
				</fieldset>
				<fieldset>
					<legend>A값 획득 상태</legend>
					<div class="checkbox-grid wide">
						{#each aValueStatuses as [value, label] (value)}
							<label>
								<input
									type="checkbox"
									name="aValueStatus"
									{value}
									checked={query.aValueStatuses.includes(value)}
								/>
								<span>{label}</span>
							</label>
						{/each}
					</div>
				</fieldset>
			</div>
		</details>

		<details>
			<summary>
				<span>수집·매핑·데이터 품질</span>
			</summary>
			<div class="details-content">
				<fieldset>
					<legend>참가 지역 수집 상태</legend>
					<div class="checkbox-grid">
						{#each regionCollectionStatuses as [value, label] (value)}
							<label>
								<input
									type="checkbox"
									name="participationRegionStatus"
									{value}
									checked={query.participationRegionStatuses.includes(value)}
								/>
								<span>{label}</span>
							</label>
						{/each}
					</div>
				</fieldset>
				<fieldset>
					<legend>지역 매핑 상태</legend>
					<div class="checkbox-grid wide">
						{#each regionMappingStatuses as [value, label] (value)}
							<label>
								<input
									type="checkbox"
									name="regionMappingStatus"
									{value}
									checked={query.regionMappingStatuses.includes(value)}
								/>
								<span>{label}</span>
							</label>
						{/each}
					</div>
				</fieldset>
				<fieldset>
					<legend>데이터 이상 조건</legend>
					<div class="checkbox-grid wide">
						{#each qualityFlags as [value, label] (value)}
							<label>
								<input
									type="checkbox"
									name="dataQuality"
									{value}
									checked={query.dataQualityFlags.includes(value)}
								/>
								<span>{label}</span>
							</label>
						{/each}
					</div>
				</fieldset>
			</div>
		</details>

		<div class="filter-footer">
			<label>
				<span>정렬</span>
				<select name="sort">
					<option value="BID_CLOSE_ASC" selected={query.sort === 'BID_CLOSE_ASC'}
						>투찰 마감 빠른 순</option
					>
					<option value="BID_CLOSE_DESC" selected={query.sort === 'BID_CLOSE_DESC'}
						>투찰 마감 늦은 순</option
					>
					<option value="UPDATED_DESC" selected={query.sort === 'UPDATED_DESC'}>최근 수정 순</option
					>
					<option value="AMOUNT_DESC" selected={query.sort === 'AMOUNT_DESC'}
						>선택 금액 높은 순</option
					>
				</select>
			</label>
			<div class="actions">
				<!-- resetHref includes only the explicit mock preview flag. -->
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={resetHref}>전체 초기화</a>
				<button type="submit">조건 적용</button>
			</div>
		</div>
	</form>

	{#if supportedFilterActive}
		<div class="active-filter-summary">
			<strong>적용 조건</strong>
			<div>
				{#each appliedChips as chip (chip.key)}
					<span class="active-chip">{chip.label}</span>
				{/each}
			</div>
		</div>
	{/if}
</section>

<style>
	.filter-panel {
		margin: 24px 0 12px;
		border: 1px solid var(--border);
		border-radius: 10px;
		background: var(--surface);
		overflow: hidden;
	}
	.filter-heading,
	.filter-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 16px 18px;
	}
	.filter-heading {
		border-bottom: 1px solid var(--border);
	}
	h2 {
		margin: 0;
		font-size: var(--font-size-body);
	}
	.filter-heading p {
		margin: 3px 0 0;
		color: var(--muted);
		font-size: var(--font-size-caption);
	}
	form {
		display: grid;
	}
	fieldset {
		min-width: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}
	legend,
	label > span,
	.filter-footer label > span {
		margin-bottom: 6px;
		color: var(--grayscale-700);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	legend {
		margin-bottom: 9px;
	}
	label > span {
		display: block;
	}
	.quick-filter-group {
		padding: 14px 18px;
		border-bottom: 1px solid var(--border);
		background: var(--grayscale-50);
	}
	.quick-filters,
	.checkbox-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 7px;
	}
	.quick-filters label,
	.checkbox-grid label {
		cursor: pointer;
	}
	.quick-filters input,
	.checkbox-grid input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.quick-filters span,
	.checkbox-grid span {
		display: inline-flex;
		min-height: 32px;
		align-items: center;
		margin: 0;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 999px;
		background: var(--basic-white);
		color: var(--grayscale-700);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	.quick-filters input:checked + span,
	.checkbox-grid input:checked + span {
		border-color: var(--primary-400);
		background: var(--primary-100);
		color: var(--primary-800);
	}
	.quick-filters input:focus-visible + span,
	.checkbox-grid input:focus-visible + span {
		outline: 2px solid var(--primary-400);
		outline-offset: 2px;
	}
	.primary-fields,
	.date-fields,
	.amount-fields,
	.text-fields {
		display: grid;
		gap: 12px;
		padding: 16px 18px;
	}
	.primary-fields {
		grid-template-columns: minmax(260px, 2fr) repeat(3, minmax(130px, 0.7fr));
	}
	.date-fields {
		grid-template-columns: minmax(130px, 0.7fr) repeat(2, minmax(150px, 0.8fr));
		padding-top: 0;
	}
	.date-fields p {
		grid-column: 1 / -1;
		align-self: end;
		min-height: 36px;
		margin: 0;
		padding: 9px 11px;
		border-radius: 6px;
		background: #fff0f0;
		color: var(--danger);
		font-size: var(--font-size-caption);
	}
	input:not([type='checkbox']),
	select {
		width: 100%;
		height: 38px;
		padding: 0 10px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		color: var(--foreground);
		font-size: var(--font-size-body-sm);
	}
	input:not([type='checkbox'])::placeholder {
		color: var(--grayscale-500);
	}
	details {
		border-top: 1px solid var(--border);
	}
	summary {
		display: flex;
		min-height: 48px;
		align-items: center;
		justify-content: space-between;
		padding: 0 18px;
		color: var(--grayscale-800);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
		list-style-position: inside;
	}
	.details-content {
		display: grid;
		gap: 18px;
		padding: 4px 18px 18px;
	}
	.text-fields {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		padding: 0;
	}
	.amount-fields {
		grid-template-columns: repeat(3, minmax(140px, 1fr));
		padding: 0;
	}
	.details-content > p.invalid-date {
		margin: 0;
		padding: 9px 11px;
		border-radius: 6px;
		background: #fff0f0;
		color: var(--danger);
		font-size: var(--font-size-caption);
	}
	.filter-footer {
		border-top: 1px solid var(--border);
		background: var(--grayscale-50);
	}
	.filter-footer label {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.filter-footer label > span {
		margin: 0;
		white-space: nowrap;
	}
	.filter-footer select {
		width: 210px;
	}
	.actions {
		display: flex;
		gap: 8px;
	}
	.actions a,
	.actions button {
		display: inline-flex;
		min-height: 38px;
		align-items: center;
		justify-content: center;
		padding: 0 14px;
		border: 1px solid var(--grayscale-300);
		border-radius: 6px;
		background: var(--basic-white);
		color: var(--grayscale-800);
		font-size: var(--font-size-body-sm);
		font-weight: var(--font-weight-semibold);
		cursor: pointer;
	}
	.actions button {
		border-color: var(--primary);
		background: var(--primary);
		color: var(--primary-foreground);
	}
	.active-filter-summary {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		padding: 12px 18px;
		border-top: 1px solid var(--border);
	}
	.active-filter-summary strong {
		flex: 0 0 auto;
		padding-top: 5px;
		font-size: var(--font-size-caption);
	}
	.active-filter-summary > div {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.active-chip {
		display: inline-flex;
		min-height: 28px;
		align-items: center;
		padding: 0 9px;
		border-radius: 999px;
		background: var(--primary-100);
		color: var(--primary-800);
		font-size: var(--font-size-caption);
		font-weight: var(--font-weight-semibold);
	}
	@media (max-width: 980px) {
		.primary-fields {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.search-field {
			grid-column: 1 / -1;
		}
		.date-fields {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.date-fields p {
			grid-column: 1 / -1;
		}
	}
	@media (max-width: 680px) {
		.filter-heading,
		.filter-footer,
		.active-filter-summary {
			align-items: stretch;
			flex-direction: column;
		}
		.primary-fields,
		.date-fields,
		.amount-fields,
		.text-fields {
			grid-template-columns: 1fr;
		}
		.search-field,
		.date-fields p {
			grid-column: auto;
		}
		.filter-footer label {
			align-items: stretch;
			flex-direction: column;
		}
		.filter-footer select {
			width: 100%;
		}
		.actions > * {
			flex: 1;
		}
	}
</style>
