/**
 * Head loader (a11yw-loader.js), for sites that load the two files themselves, for example with an
 * integrity hash on each. Put it in <head> AFTER the site's stylesheets, so the root font size it
 * measures is the site's real one:
 *
 *   <script src="/a11yw/a11yw-loader.js" data-font-base="/a11yw/fonts/"></script>
 */
import { paint } from './paint';

paint(document.currentScript as HTMLScriptElement | null);
