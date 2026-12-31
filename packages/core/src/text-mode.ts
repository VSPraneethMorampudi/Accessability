/**
 * Per-site memory of whether text sizing needed the zoom fallback (px-based sites).
 * Stored so the head loader can pick the right mode on the next page load with no flash.
 * It describes the site, not the visitor, so it is not personal data.
 */
export const TEXT_MODE_KEY = 'a11yw:v1:tsm';
