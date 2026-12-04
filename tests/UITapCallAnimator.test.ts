import { UIMicro } from "laymur";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UITapCallAnimator } from "../src/UITapCallAnimator.js";
import { advance, clearAnimations, createElement, sample } from "./helpers.js";

afterEach(clearAnimations);

function countPresses(seconds: number, read: () => number): number {
  let presses = 0;
  let falling = false;
  let previous = read();
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    advance(1 / 60);
    const value = read();
    if (falling && value > previous) {
      presses++;
    }
    falling = value < previous;
    previous = value;
  }
  return presses;
}

describe("UITapCallAnimator", () => {
  it("presses in by the default shift and scale and releases to rest", () => {
    const element = createElement();
    element.micro.x = 10;
    element.micro.y = 20;
    UITapCallAnimator.tap(element);
    const scale = sample(0.4, () => element.micro.scaleX);
    expect(scale.minimum).toBeCloseTo(0.85);
    expect(element.micro.x).toBeCloseTo(10);
    expect(element.micro.y).toBeCloseTo(20);
    expect(element.micro.scaleX).toBeCloseTo(1);
  });

  it("shifts down by the default offset while pressed", () => {
    const element = createElement();
    UITapCallAnimator.tap(element);
    expect(sample(0.4, () => element.micro.y).minimum).toBeCloseTo(-10);
  });

  it("presses relative to the rest transform with the given options", () => {
    const element = createElement();
    element.micro.setUnifiedScale(2);
    UITapCallAnimator.tap(element, { pressScale: 0.5, pressX: 4, pressY: 8, durationIn: 0.5 });
    advance(0.5);
    expect(element.micro.scaleX).toBeCloseTo(1);
    expect(element.micro.scaleY).toBeCloseTo(1);
    expect(element.micro.x).toBeCloseTo(4);
    expect(element.micro.y).toBeCloseTo(8);
  });

  it("scales around the given anchor and restores the anchor once done", () => {
    const element = createElement();
    element.micro.anchorX = 0.9;
    const onComplete = vi.fn();
    UITapCallAnimator.tap(element, { anchorX: 0.2, anchorY: 0.8, iterations: 1, onComplete });
    advance(0.1);
    expect(element.micro.anchorX).toBe(0.2);
    expect(element.micro.anchorY).toBe(0.8);
    advance(1.4);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(element.micro.anchorX).toBe(0.9);
    expect(element.micro.anchorY).toBe(0.5);
  });

  it("taps the given number of times per iteration", () => {
    const element = createElement();
    UITapCallAnimator.tap(element, { taps: 2, iterations: 1, cooldown: 0 });
    expect(countPresses(2, () => element.micro.scaleX)).toBe(2);
  });

  it("completes after the given iterations and cooldowns and calls onComplete", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UITapCallAnimator.tap(element, { iterations: 2, onComplete });
    advance(2.7);
    expect(onComplete).not.toHaveBeenCalled();
    advance(0.2);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(element.micro.scaleX).toBeCloseTo(1);
  });

  it("waits the cooldown before the first tap when asked to", () => {
    const element = createElement();
    UITapCallAnimator.tap(element, { startWithCooldown: true, cooldown: 1 });
    advance(0.95);
    expect(element.micro.scaleX).toBe(1);
    expect(sample(0.4, () => element.micro.scaleX).minimum).toBeCloseTo(0.85);
  });

  it("repeats endlessly by default", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UITapCallAnimator.tap(element, { onComplete });
    expect(countPresses(1.4 * 5, () => element.micro.scaleX)).toBe(5);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("returns to rest on stop, restores the anchor once there and calls onComplete", () => {
    const element = createElement();
    element.micro.anchorY = 0;
    const onComplete = vi.fn();
    UITapCallAnimator.tap(element, { onComplete });
    advance(0.1);
    UITapCallAnimator.stopTap(element, { duration: 0.5 });
    expect(onComplete).toHaveBeenCalledTimes(1);
    advance(0.5);
    expect(element.micro.y).toBeCloseTo(0);
    expect(element.micro.scaleX).toBeCloseTo(1);
    expect(element.micro.anchorY).toBe(0);
    advance(3);
    expect(element.micro.scaleX).toBeCloseTo(1);
  });

  it("returns to rest within the default stop duration", () => {
    const element = createElement();
    UITapCallAnimator.tap(element);
    advance(0.1);
    UITapCallAnimator.stopTap(element);
    advance(0.25);
    expect(element.micro.y).toBeCloseTo(0);
    expect(element.micro.scaleX).toBeCloseTo(1);
  });

  it("restores the anchor after a stop without duration", () => {
    const element = createElement();
    element.micro.anchorX = 0;
    UITapCallAnimator.tap(element);
    advance(0.1);
    UITapCallAnimator.stopTap(element, { duration: 0 });
    advance(0.1);
    expect(element.micro.scaleX).toBe(1);
    expect(element.micro.anchorX).toBe(0);
  });

  it("keeps the rest values when a tap replaces the running one", () => {
    const element = createElement();
    UITapCallAnimator.tap(element);
    advance(0.1);
    UITapCallAnimator.tap(element, { iterations: 1, cooldown: 0, pressScale: 0.5 });
    advance(0.15);
    expect(element.micro.scaleX).toBeCloseTo(0.5);
    advance(0.25);
    expect(element.micro.scaleX).toBeCloseTo(1);
    expect(element.micro.y).toBeCloseTo(0);
  });

  it("taps and stops every element of an array", () => {
    const elements = [{ micro: new UIMicro() }, { micro: new UIMicro({ y: 100 }) }];
    UITapCallAnimator.tap(elements);
    advance(0.15);
    expect(elements[1].micro.y).toBeCloseTo(90);
    UITapCallAnimator.stopTap(elements);
    advance(0.25);
    expect(elements[0].micro.y).toBeCloseTo(0);
    expect(elements[1].micro.y).toBeCloseTo(100);
  });

  it("keeps tapping on an element destroyed while it taps", () => {
    const element = createElement();
    UITapCallAnimator.tap(element);
    advance(0.1);
    element.destroy();
    expect(() => advance(2)).not.toThrow();
    UITapCallAnimator.stopTap(element);
    expect(() => advance(0.25)).not.toThrow();
  });
});
