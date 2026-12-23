export const TABLET_MIN_WIDTH = 768;
export const DESKTOP_MIN_WIDTH = 1024;

/** Below the tablet tier, whatever the screen's posture or pointer. */
export const PHONE_MEDIA_QUERY = `(not (min-width: ${TABLET_MIN_WIDTH}px))`;

/**
 * The desktop gate. Width alone is not enough: a large tablet in portrait is
 * exactly 1024px wide, and the multi-pane shell does not fit a surface held
 * upright. A coarse pointer in portrait therefore never counts as desktop,
 * while a tall monitor (fine pointer) still does.
 *
 * Fabric's `desktop` variant in `styles/tokens.css` carries this exact condition,
 * so the CSS-gated chrome and anything reading the query in JS flip together.
 */
export const DESKTOP_MEDIA_QUERY = `(min-width: ${DESKTOP_MIN_WIDTH}px) and (not ((orientation: portrait) and (pointer: coarse)))`;
