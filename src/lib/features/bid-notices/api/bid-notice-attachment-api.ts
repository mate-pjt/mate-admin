import { apiBasePath } from '$lib/app/config/public-config';
import { getJson } from '$lib/api/http-client';
import type {
	BidNoticeAttachment,
	BidNoticeAttachmentSection
} from '../domain/bid-notice-attachment';

type Fetch = typeof fetch;
type Identifier = string | number;

interface AttachmentSectionDto {
	bidNoticeId: Identifier;
	attachments: Array<{
		attachmentId: Identifier;
		fileOrder: number;
		fileName: string;
		previewType: BidNoticeAttachment['previewType'];
	}>;
}

export async function getBidNoticeAttachments(
	fetcher: Fetch,
	id: string
): Promise<BidNoticeAttachmentSection> {
	const dto = await getJson<AttachmentSectionDto>(
		fetcher,
		`/v1/bid-notices/${encodeURIComponent(id)}/attachments`
	);
	return {
		bidNoticeId: String(dto.bidNoticeId),
		attachments: dto.attachments.map((item) => ({
			id: String(item.attachmentId),
			fileOrder: item.fileOrder,
			fileName: item.fileName,
			previewType: item.previewType
		}))
	};
}

export function bidNoticeAttachmentContentUrl(
	bidNoticeId: string,
	attachmentId: string,
	disposition: 'inline' | 'attachment'
): string {
	return `${apiBasePath}/v1/bid-notices/${encodeURIComponent(bidNoticeId)}/attachments/${encodeURIComponent(attachmentId)}/content?disposition=${disposition}`;
}
