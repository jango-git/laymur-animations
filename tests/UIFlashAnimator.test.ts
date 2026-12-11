import { afterEach, describe, expect, it } from "vitest";

import { UIFlashAnimator } from "../src/UIFlashAnimator.js";
import { advance, clearAnimations, createElement, flush, sample, watch } from "./helpers.js";

afterEach(clearAnimations);

describe("UIFlashAnimator", () => {
  it("lights the element up by the default offset and fades it back", async () => {
    const element = createElement();
    const flash = UIFlashAnimator.flash(element);
    const range = sample(0.38, () => element.lightness);
    expect(range.maximum).toBeCloseTo(0.35, 2);
    await flash;
    expect(element.lightness).toBeCloseTo(0);
  });

  it("comes back to the lightness the element rests at", async () => {
    const element = { lightness: -0.2, destroyed: false };
    const flash = UIFlashAnimator.flash(element, { lightness: 0.5, durationIn: 0.5 });
    const range = sample(0.5, () => element.lightness);
    expect(range.maximum).toBeCloseTo(0.3);
    advance(0.3);
    await flash;
    expect(element.lightness).toBeCloseTo(-0.2);
  });

  it("resolves once the light up and the fade back have passed", async () => {
    const element = createElement();
    const flash = watch(UIFlashAnimator.flash(element, { durationIn: 0.5, durationOut: 1 }));
    advance(1.4);
    await flush();
    expect(flash.settled).toBe(false);
    advance(0.1);
    await flush();
    expect(flash.settled).toBe(true);
  });

  it("flashes the given number of times in a row", async () => {
    const element = { lightness: 0, destroyed: false };
    const flash = watch(
      UIFlashAnimator.flash(element, { flashes: 3, durationIn: 0.5, durationOut: 0.5 }),
    );
    let peaks = 0;
    let rising = false;
    let previous = element.lightness;
    for (let i = 0; i < 200; i++) {
      advance(1 / 60);
      if (rising && element.lightness < previous) {
        peaks++;
      }
      rising = element.lightness > previous;
      previous = element.lightness;
    }
    await flush();
    expect(peaks).toBe(3);
    expect(flash.settled).toBe(true);
  });

  it("flashes at least once", async () => {
    const element = { lightness: 0, destroyed: false };
    const flash = UIFlashAnimator.flash(element, { flashes: 0 });
    const range = sample(0.38, () => element.lightness);
    expect(range.maximum).toBeGreaterThan(0.3);
    await flash;
  });

  it("waits for the delay", () => {
    const element = { lightness: 0, destroyed: false };
    void UIFlashAnimator.flash(element, { delay: 1 });
    advance(0.95);
    expect(element.lightness).toBe(0);
    advance(0.15);
    expect(element.lightness).toBeGreaterThan(0);
  });

  it("keeps the rest lightness when a flash replaces the running one", async () => {
    const element = { lightness: 0, destroyed: false };
    const first = watch(UIFlashAnimator.flash(element));
    advance(0.08);
    const second = UIFlashAnimator.flash(element);
    await flush();
    expect(first.settled).toBe(true);
    const range = sample(0.38, () => element.lightness);
    expect(range.maximum).toBeCloseTo(0.35, 2);
    await second;
    expect(element.lightness).toBeCloseTo(0);
  });

  it("takes the rest lightness anew once the previous flash has ended", async () => {
    const element = { lightness: 0, destroyed: false };
    const first = UIFlashAnimator.flash(element);
    advance(0.38);
    await first;
    element.lightness = 0.1;
    const second = UIFlashAnimator.flash(element);
    advance(0.38);
    await second;
    expect(element.lightness).toBeCloseTo(0.1);
  });

  it("flashes every element of an array", async () => {
    const elements = [
      { lightness: 0, destroyed: false },
      { lightness: 0.5, destroyed: false },
    ];
    const flash = UIFlashAnimator.flash(elements, { durationIn: 0.5 });
    advance(0.5);
    expect(elements[0].lightness).toBeCloseTo(0.35);
    expect(elements[1].lightness).toBeCloseTo(0.85);
    advance(0.3);
    await flash;
    expect(elements[0].lightness).toBeCloseTo(0);
    expect(elements[1].lightness).toBeCloseTo(0.5);
  });

  it("does not throw for an element destroyed while it flashes", () => {
    const element = createElement();
    void UIFlashAnimator.flash(element);
    advance(0.05);
    element.destroy();
    expect(() => advance(0.5)).not.toThrow();
  });
});
