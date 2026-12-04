import { UIMicro } from "laymur";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UIPulseCallAnimator } from "../src/UIPulseCallAnimator.js";
import { advance, clearAnimations, createElement, sample } from "./helpers.js";

afterEach(clearAnimations);

function countPeaks(seconds: number, read: () => number): number {
  let peaks = 0;
  let rising = false;
  let previous = read();
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    advance(1 / 60);
    const value = read();
    if (rising && value < previous) {
      peaks++;
    }
    rising = value > previous;
    previous = value;
  }
  return peaks;
}

describe("UIPulseCallAnimator", () => {
  it("waits the default cooldown, then scales up by the default factor and back", () => {
    const element = createElement();
    UIPulseCallAnimator.pulse(element);
    advance(2.95);
    expect(element.micro.scaleX).toBe(1);
    const range = sample(0.8, () => element.micro.scaleX);
    expect(range.maximum).toBeCloseTo(1.1);
    expect(element.micro.scaleX).toBeCloseTo(1);
    expect(element.micro.scaleY).toBeCloseTo(1);
  });

  it("scales relative to the rest scale", () => {
    const element = createElement();
    element.micro.scaleX = 2;
    element.micro.scaleY = 0.5;
    UIPulseCallAnimator.pulse(element, { scale: 1.5, startWithCooldown: false, durationIn: 0.5 });
    advance(0.5);
    expect(element.micro.scaleX).toBeCloseTo(3);
    expect(element.micro.scaleY).toBeCloseTo(0.75);
    advance(0.5);
    expect(element.micro.scaleX).toBeCloseTo(2);
    expect(element.micro.scaleY).toBeCloseTo(0.5);
  });

  it("pulses the given number of beats per iteration", () => {
    const element = createElement();
    UIPulseCallAnimator.pulse(element, { beats: 2, iterations: 1, cooldown: 0 });
    expect(countPeaks(3, () => element.micro.scaleX)).toBe(2);
  });

  it("repeats endlessly by default", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UIPulseCallAnimator.pulse(element, { onComplete });
    expect(countPeaks(3.75 * 4, () => element.micro.scaleX)).toBe(4);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it("completes after the given iterations at rest and calls onComplete", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UIPulseCallAnimator.pulse(element, { iterations: 2, cooldown: 0.25, onComplete });
    advance(1.9);
    expect(onComplete).not.toHaveBeenCalled();
    advance(0.2);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(element.micro.scaleX).toBeCloseTo(1);
  });

  it("waits the cooldown after each iteration when not starting with it", () => {
    const element = createElement();
    UIPulseCallAnimator.pulse(element, { startWithCooldown: false, cooldown: 2 });
    expect(sample(0.25, () => element.micro.scaleX).maximum).toBeCloseTo(1.1);
    advance(0.5);
    expect(sample(1.9, () => element.micro.scaleX).maximum).toBeCloseTo(1);
    expect(sample(0.4, () => element.micro.scaleX).maximum).toBeCloseTo(1.1);
  });

  it("returns to rest scale on stop and calls onComplete", () => {
    const element = createElement();
    element.micro.setUnifiedScale(2);
    const onComplete = vi.fn();
    UIPulseCallAnimator.pulse(element, { startWithCooldown: false, onComplete });
    advance(0.2);
    UIPulseCallAnimator.stopPulse(element);
    expect(onComplete).toHaveBeenCalledTimes(1);
    advance(0.25);
    expect(element.micro.scaleX).toBeCloseTo(2);
    expect(element.micro.scaleY).toBeCloseTo(2);
    advance(5);
    expect(element.micro.scaleX).toBeCloseTo(2);
  });

  it("comes to the given scale on stop", () => {
    const element = createElement();
    UIPulseCallAnimator.pulse(element, { startWithCooldown: false });
    advance(0.2);
    UIPulseCallAnimator.stopPulse(element, { scale: 0, duration: 1 });
    advance(0.9);
    expect(element.micro.scaleX).toBeGreaterThan(0.01);
    advance(0.1);
    expect(element.micro.scaleX).toBeCloseTo(0);
    expect(element.micro.scaleY).toBeCloseTo(0);
  });

  it("keeps the scale of the first pulse when a pulse replaces the running one", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UIPulseCallAnimator.pulse(element, { startWithCooldown: false, onComplete });
    advance(0.2);
    UIPulseCallAnimator.pulse(element, { startWithCooldown: false, scale: 2 });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(sample(0.75, () => element.micro.scaleX).maximum).toBeCloseTo(2);
    expect(element.micro.scaleX).toBeCloseTo(1);
  });

  it("pulses and stops every element of an array", () => {
    const elements = [{ micro: new UIMicro() }, { micro: new UIMicro({ scaleX: 3, scaleY: 3 }) }];
    UIPulseCallAnimator.pulse(elements, { startWithCooldown: false });
    advance(0.25);
    expect(elements[0].micro.scaleX).toBeCloseTo(1.1);
    expect(elements[1].micro.scaleX).toBeCloseTo(3.3);
    UIPulseCallAnimator.stopPulse(elements);
    advance(0.25);
    expect(elements[0].micro.scaleX).toBeCloseTo(1);
    expect(elements[1].micro.scaleX).toBeCloseTo(3);
  });

  it("keeps pulsing on an element destroyed while it pulses", () => {
    const element = createElement();
    UIPulseCallAnimator.pulse(element, { startWithCooldown: false });
    advance(0.1);
    element.destroy();
    expect(() => advance(1)).not.toThrow();
    UIPulseCallAnimator.stopPulse(element);
    expect(() => advance(0.25)).not.toThrow();
  });
});
