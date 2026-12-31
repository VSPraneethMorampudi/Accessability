import type { HostContext } from '@a11yw/core';
import type { Presses } from '../play';

/**
 * Pictures that change by themselves, the commonest movement on government websites. No style sheet can
 * hold them, so each of the usual scripts is asked in its own way: Bootstrap, Swiper, FlexSlider (in the
 * government's S3WaaS websites), Slick and Owl. Next and Back go on working in all of them.
 */

interface Swiper {
  autoplay?: { running?: boolean; stop(): void; start(): void };
}
interface JQuery {
  data(key: string): any;
  slick?(name: string, option?: string): any;
  trigger(event: string): void;
}
type Query = ((el: unknown) => JQuery) & { fn?: unknown };
interface JQueryEvents {
  on(type: string, fn: (e: Event) => void): void;
  off(type: string, fn: (e: Event) => void): void;
}

const SLIDERS = '.swiper,.swiper-container,.flexslider,.slick-initialized,.owl-loaded';
const BOOTSTRAP = 'slide.bs.carousel';

export interface Sliders {
  /** Stops what has started since the last look. */
  look(): void;
  /** Sets going again what we stopped. */
  stop(): void;
}

export function stopSliders(ctx: HostContext, presses: Presses): Sliders {
  const { doc, win } = ctx;
  const again = new Map<Element, () => void>();
  const $ = (win as unknown as { jQuery?: Query }).jQuery;

  // Bootstrap asks before each move. Only the visitor's own press gets a yes.
  const hold = (e: Event) => {
    if (!presses.recent()) e.preventDefault();
  };
  doc.addEventListener(BOOTSTRAP, hold);
  const jq = $?.fn ? ($(doc) as unknown as JQueryEvents) : null;
  jq?.on(BOOTSTRAP, hold);

  /** Stops one slider. Returns how to set it going again, or nothing if it stood still. */
  function halt(el: Element): (() => void) | undefined {
    const auto = (el as Element & { swiper?: Swiper }).swiper?.autoplay;
    if (auto?.running) {
      auto.stop();
      return () => auto.start();
    }
    const q = $?.fn ? $(el) : null;
    const flex = q?.data('flexslider');
    if (flex?.vars?.slideshow && !flex.stopped) {
      flex.stop();
      return () => flex.play();
    }
    if (q?.slick && el.matches('.slick-initialized') && q.slick('slickGetOption', 'autoplay')) {
      q.slick('slickPause');
      return () => q.slick!('slickPlay');
    }
    if (q?.data('owl.carousel')?.settings?.autoplay) {
      q.trigger('stop.owl.autoplay');
      return () => q.trigger('play.owl.autoplay');
    }
    return undefined;
  }

  const look = () =>
    doc.querySelectorAll(SLIDERS).forEach((el) => {
      if (again.has(el)) return;
      try {
        const start = halt(el);
        if (start) again.set(el, start);
      } catch {
        /* a slider of another version, or in the middle of starting: it is left alone */
      }
    });
  look();
  return {
    look,
    stop() {
      doc.removeEventListener(BOOTSTRAP, hold);
      jq?.off(BOOTSTRAP, hold);
      again.forEach((start, el) => el.isConnected && start());
    },
  };
}
