export type BidNoticeAttachmentPreviewType = 'PDF' | 'IMAGE' | 'HWPX' | 'SPREADSHEET' | 'NONE';

export interface BidNoticeAttachment {
	id: string;
	fileOrder: number;
	fileName: string;
	previewType: BidNoticeAttachmentPreviewType;
}

export interface BidNoticeAttachmentSection {
	bidNoticeId: string;
	attachments: BidNoticeAttachment[];
}
