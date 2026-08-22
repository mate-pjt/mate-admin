import { describe, expect, it } from 'vitest';
import { purchaseItemSpecificationPresentation } from './bid-notice-purchase-item-labels';

describe('purchase item specification presentation', () => {
	it.each([
		[
			{ specificationType: 'INLINE_TEXT', specification: '면 60%, 폴리에스터 40%' },
			{ type: '본문 제공', value: '면 60%, 폴리에스터 40%' }
		],
		[
			{ specificationType: 'INLINE_TEXT', specification: null },
			{ type: '본문 제공', value: '본문 값 누락 · 상태 계약 확인 필요' }
		],
		[
			{ specificationType: 'DOCUMENT_REFERENCE', specification: null },
			{ type: '문서 참조', value: '첨부 문서에서 확인' }
		],
		[
			{ specificationType: 'SOURCE_NOT_PROVIDED', specification: null },
			{ type: '원천 미제공', value: '규격 원천이 제공되지 않았습니다.' }
		]
	] as const)('keeps %s as a distinct backend state', (input, expected) => {
		expect(purchaseItemSpecificationPresentation(input)).toEqual(expected);
	});
});
