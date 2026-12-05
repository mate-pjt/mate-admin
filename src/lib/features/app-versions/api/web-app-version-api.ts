import { getJson, putJson } from '$lib/api/http-client';
import { parseWebAppVersion, type WebAppVersion } from '../domain/web-app-version';

/**
 * 사용자 웹이 읽는 공개 조회 API로 현재 웹 버전을 읽는다. 관리자 화면도 같은 값을 보여 준다.
 * @param fetcher 호출 환경에서 제공한 fetch 함수
 * @returns 저장된 최신·최소 지원 버전. 정하지 않았으면 각각 null
 */
export async function getWebAppVersion(fetcher: typeof fetch): Promise<WebAppVersion> {
	return parseWebAppVersion(await getJson<unknown>(fetcher, '/v1/app-versions/web'));
}

/**
 * 두 값을 관리자 API로 한 번 저장한다. 저장 여부를 모르는 실패에도 자동으로 다시 보내지 않는다.
 * @param fetcher 호출 환경에서 제공한 fetch 함수
 * @param input 새 최신·최소 지원 버전. null은 미설정으로 되돌린다
 * @returns Backend가 저장한 값
 */
export async function updateWebAppVersion(
	fetcher: typeof fetch,
	input: WebAppVersion
): Promise<WebAppVersion> {
	return parseWebAppVersion(await putJson<unknown>(fetcher, '/v1/admin/app-versions/web', input));
}
