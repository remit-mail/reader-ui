import type { RemitImapBodyPartResponse } from "@remit/api-http-client/types.gen.ts";
import {
	isAttachment,
	ownParts,
	renderablePart,
} from "@remit/data-ports/message-parts";
import type { MessageBodyContent } from "../../hooks/useMessageBodyContent";
import { attachmentFilename } from "../../lib/message-attachments";

/** At this size a picture is an icon or a spacer. */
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

const picturesIn = (body: MessageBodyContent | undefined) => {
	const images =
		body?.kind === "html"
			? [...new DOMParser().parseFromString(body.body, "text/html").images]
			: [];
	const sources = (some: HTMLImageElement[]) =>
		new Set(some.map((image) => image.getAttribute("src") ?? ""));
	const pictures = sources(images.filter((image) => !isDecoration(image)));
	pictures.delete("");
	return { pictures, decorations: sources(images.filter(isDecoration)) };
};

/**
 * What a forward of this mail leaves out, in words for the person who sends it.
 * A forward carries the text of the original and nothing else, so a picture that
 * the text loads from the web stays behind like one that came with the mail.
 */
export const leftBehind = (
	parts: readonly RemitImapBodyPartResponse[],
	body: MessageBodyContent | undefined,
): string[] => {
	const { pictures, decorations } = picturesIn(body);
	const text = renderablePart(parts);
	const cids = new Set<string>();
	const names = ownParts(parts)
		.filter((part) => {
			if (part.isMultipart || part === text) return false;
			const cid = `cid:${part.contentId?.replace(/^<|>$/g, "")}`;
			cids.add(cid);
			if (isAttachment(part)) {
				pictures.delete(cid);
				return true;
			}
			// A nameless part is the mail's own: a signature, or the text again.
			if (part.mediaType !== "IMAGE" && !part.dispositionFilename) return false;
			return !pictures.has(cid) && !decorations.has(cid);
		})
		.map(attachmentFilename);
	const count = [...pictures].filter(
		(src) => !src.startsWith("cid:") || cids.has(src),
	).length;
	if (count === 0) return names;
	return [
		...names,
		count === 1 ? "a picture in the text" : `${count} pictures in the text`,
	];
};

/** The line that starts every forward, here and on the server. */
const FORWARD_LINE = /^-+ Forwarded message -+$/m;

export const isForwardText = (text: string): boolean => FORWARD_LINE.test(text);
