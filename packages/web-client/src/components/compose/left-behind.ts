import type { RemitImapBodyPartResponse } from "@remit/api-http-client/types.gen.ts";
import { forwardedParts } from "@remit/data-ports/message-parts";
import type { MessageBodyContent } from "../../hooks/useMessageBodyContent";
import type { OriginalFile } from "../../lib/compose-attachment-controller";
import { attachmentFilename } from "../../lib/message-attachments";

const isPicture = ({ mediaType }: RemitImapBodyPartResponse): boolean =>
	mediaType === "IMAGE";

/** What a forward of this mail takes along. The server gives a picture without a name the same one. */
export const forwardedFiles = (
	parts: readonly RemitImapBodyPartResponse[],
): OriginalFile[] =>
	forwardedParts(parts).map((part) => ({
		partPath: part.partPath,
		filename:
			isPicture(part) && !part.dispositionFilename
				? attachmentFilename(part).replace("attachment", "picture")
				: attachmentFilename(part),
		contentType: `${part.mediaType}/${part.mediaSubtype}`.toLowerCase(),
		sizeBytes: part.sizeOctets,
	}));

/** Before this, an app can have saved a forward without the files of its original. */
const FILES_COME_ALONG_SINCE = Date.UTC(2027, 0, 15);

/** The line that starts every forward, here and on the server. */
const FORWARD_LINE = /^-+ Forwarded message -+$/m;

export const mayMissFiles = (createdAt: number, text: string): boolean =>
	createdAt < FILES_COME_ALONG_SINCE && FORWARD_LINE.test(text);

/** At this size a picture is an icon, a spacer or a tracking pixel. */
const ICON_PX = 32;

/** Only where the mail gives a size: a logo without one looks like any picture. */
const isDecoration = (image: HTMLImageElement): boolean => {
	const sides = [
		image.style.width || image.getAttribute("width"),
		image.style.height || image.getAttribute("height"),
	]
		.filter((side) => side && /^[\d.]+(px)?$/.test(side))
		.map((side) => Number.parseFloat(side ?? ""));
	return sides.length > 0 && sides.every((side) => side <= ICON_PX);
};

/**
 * The pictures of this mail that can't come along, in words for the person who
 * forwards it. No number of those from the web: one that nobody can see, to track
 * the reader, often has no size. The stored text shows a picture that has a part
 * of its own in the same way as one that is written into the text, so the last
 * kind is seen only when the mail has no picture part.
 */
export const picturesLeftBehind = (
	parts: readonly RemitImapBodyPartResponse[],
	body: MessageBodyContent | undefined,
): string[] => {
	if (body?.kind !== "html") return [];
	const { images } = new DOMParser().parseFromString(body.body, "text/html");
	const sources = [...images]
		.filter((image) => !isDecoration(image))
		.map((image) => image.getAttribute("src")?.trim() ?? "");
	const isWritten =
		sources.some((src) => /^data:image\//i.test(src)) &&
		!forwardedParts(parts).some(isPicture);
	const isOnTheWeb = sources.some((src) => /^(https?:)?\/\//i.test(src));
	return [
		...(isWritten ? ["a picture in the message"] : []),
		...(isOnTheWeb ? ["pictures from the web"] : []),
	];
};
