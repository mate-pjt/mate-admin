import { describe, expect, it } from 'vitest';
import {
	assertClassificationEcho,
	assertKnownClassificationRows,
	assertParticipantResourceEcho,
	assertParticipantResultIdentity,
	assertSelectedClassificationRows,
	assertSelectedResultClassification
} from './bid-notice-classification-contract';

describe('bid notice classification response contract', () => {
	it('rejects a base amount requested identity echo mismatch', () => {
		expect(() => assertClassificationEcho('2', '1', '기초금액')).toThrow(
			'기초금액 분류 identity 응답이 요청과 일치하지 않습니다.'
		);
	});

	it('rejects a foreign purchase item in a selected classification response', () => {
		expect(() => assertSelectedClassificationRows('2', ['2', '1'], '구매품목')).toThrow(
			'구매품목 분류 identity 응답이 요청과 일치하지 않습니다.'
		);
	});

	it.each([
		[['2', '1'], ['2']],
		[['2'], ['2', '1']]
	])('rejects foreign or multiple classifications in selected results', (states, results) => {
		expect(() => assertSelectedResultClassification('2', states, results)).toThrow(
			'개찰결과 분류 identity 응답이 요청과 일치하지 않습니다.'
		);
	});

	it('accepts queryless mixed rows without selecting a first classification', () => {
		expect(() => assertSelectedClassificationRows(null, ['1', '2'], '구매품목')).not.toThrow();
		expect(() => assertSelectedResultClassification(null, ['1', '2'], ['1', '2'])).not.toThrow();
	});

	it('rejects rows outside the detail classification catalog', () => {
		expect(() => assertKnownClassificationRows(['1', '2'], ['1', '3'], '구매품목')).toThrow(
			'구매품목 응답에 상세 catalog 밖의 분류가 포함되어 있습니다.'
		);
	});

	it('rejects participant pages that echo another resource or round', () => {
		expect(() => assertParticipantResourceEcho('7', '21', '7', '22')).toThrow(
			'참가업체 resource identity 응답이 요청과 일치하지 않습니다.'
		);
		expect(() => assertParticipantResultIdentity('2', '3', '1', '3')).toThrow(
			'참가업체 회차 identity 응답이 선택 결과와 일치하지 않습니다.'
		);
	});
});
