import gsap from "gsap";
import type { UIImageOptions, UILayer } from "laymur";
import { UIImage, UIMode, UITextureLayer } from "laymur";
import { Texture } from "three";

/**
 * The root timeline is driven by {@link advance} only, so time moves in fixed frames regardless
 * of the wall clock.
 */
gsap.ticker.remove(gsap.updateRoot);
gsap.ticker.sleep();

const FRAME = 1 / 60;
const EPSILON = 1e-9;

let clock = gsap.globalTimeline.time();

/**
 * Moves the root timeline forward by the given time in frames of 1/60 s.
 */
export function advance(seconds: number): void {
  stepTo(clock + seconds);
}

function stepTo(end: number, onFrame?: () => void): void {
  while (clock < end - EPSILON) {
    clock = Math.min(clock + FRAME, end);
    gsap.updateRoot(clock);
    onFrame?.();
  }
}

/**
 * Lets pending promise callbacks run.
 */
export async function flush(): Promise<void> {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
}

/**
 * Removes every animation left on the root timeline without firing its callbacks.
 */
export function clearAnimations(): void {
  gsap.globalTimeline.clear();
}

/**
 * Creates a layer that takes pointer input.
 */
export function createLayer(): UITextureLayer {
  return new UITextureLayer({ width: 400, height: 400, mode: UIMode.INTERACTIVE });
}

/**
 * Creates a drawn element with a micro transform, a color and a mode, at the bottom-left corner
 * of the layer unless placed otherwise.
 */
export function createElement(
  layer: UILayer = createLayer(),
  options: Partial<UIImageOptions> = {},
): UIImage {
  return new UIImage(layer, new Texture(), { x: 0, y: 0, width: 50, height: 50, ...options });
}

/**
 * Tracks whether a promise has settled.
 */
export function watch(promise: Promise<unknown>): { settled: boolean } {
  const state = { settled: false };
  void promise.then(() => {
    state.settled = true;
  });
  return state;
}

/**
 * Moves time forward like {@link advance} and returns the smallest and the largest value read
 * after each frame.
 */
export function sample(seconds: number, read: () => number): { minimum: number; maximum: number } {
  let minimum = Infinity;
  let maximum = -Infinity;
  stepTo(clock + seconds, () => {
    const value = read();
    minimum = Math.min(minimum, value);
    maximum = Math.max(maximum, value);
  });
  return { minimum, maximum };
}
