const PHOTO = /^image\/(?:avif|bmp|gif|heic|heif|jpe?g|png|webp)$/;

/** The address to show a photo at, or nothing for any other type. */
export const photoUrl = (blob: Blob): string =>
	PHOTO.test(blob.type) ? URL.createObjectURL(blob) : "";

const dataUrl = (blob: Blob): Promise<string> =>
	new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});

/**
 * The address to show any picture of a mail or a draft at. A picture that is
 * not a photo, such as an SVG, travels inside its address. Every picture gets
 * its address here, never from `URL.createObjectURL` itself.
 */
export const pictureUrl = async (blob: Blob): Promise<string> =>
	photoUrl(blob) || dataUrl(blob);
