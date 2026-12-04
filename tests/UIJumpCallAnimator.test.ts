import { UIMicro } from "laymur";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UIJumpCallAnimator } from "../src/UIJumpCallAnimator.js";
import { advance, clearAnimations, createElement, sample } from "./helpers.js";

afterEach(clearAnimations);

describe("UIJumpCallAnimator", () => {
  it("waits the default cooldown, then jumps by the default height and lands at rest", () => {
    const element = createElement();
    element.micro.y = 10;
    UIJumpCallAnimator.jump(element);
    advance(2.95);
    expect(element.micro.y).toBe(10);
    const range = sample(1.05, () => element.micro.y);
    expect(range.maximum).toBeCloseTo(45);
    expect(range.minimum).toBeCloseTo(10);
    expect(element.micro.y).toBeCloseTo(10);
    expect(element.micro.scaleX).toBeCloseTo(1);
    expect(element.micro.scaleY).toBeCloseTo(1);
  });

  it("squashes around the bottom edge while jumping", () => {
    const element = createElement();
    UIJumpCallAnimator.jump(element, { startWithCooldown: false });
    advance(0.1);
    expect(element.micro.anchorY).toBe(0);
  });

  it("squashes and stretches by the given factors relative to the rest scale", () => {
    const element = createElement();
    element.micro.setUnifiedScale(2);
    UIJumpCallAnimator.jump(element, { startWithCooldown: false, scaleIn: 1.5, scaleOut: 1.25 });
    const range = sample(1, () => element.micro.scaleX);
    expect(range.maximum).toBeCloseTo(3, 1);
    expect(range.minimum).toBeCloseTo(2 / 1.5, 1);
    expect(element.micro.scaleX).toBeCloseTo(2);
  });

  it("completes after the given iterations, restores the anchor and calls onComplete", () => {
    const element = createElement();
    element.micro.anchorY = 0.75;
    const onComplete = vi.fn();
    UIJumpCallAnimator.jump(element, {
      iterations: 2,
      cooldown: 0.5,
      durationIn: 0.25,
      durationOut: 0.25,
      onComplete,
    });
    advance(1.9);
    expect(onComplete).not.toHaveBeenCalled();
    expect(element.micro.anchorY).toBe(0);
    advance(0.2);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(element.micro.anchorY).toBe(0.75);
    expect(element.micro.y).toBeCloseTo(0);
  });

  it("repeats endlessly by default", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UIJumpCallAnimator.jump(element, { onComplete });
    advance(40);
    expect(onComplete).not.toHaveBeenCalled();
    expect(sample(4, () => element.micro.y).maximum).toBeCloseTo(35);
  });

  it("jumps at once and waits the cooldown after when not starting with it", () => {
    const element = createElement();
    UIJumpCallAnimator.jump(element, { startWithCooldown: false, cooldown: 2 });
    expect(sample(1, () => element.micro.y).maximum).toBeCloseTo(35);
    expect(sample(1.9, () => element.micro.y).maximum).toBeCloseTo(0);
    expect(sample(1, () => element.micro.y).maximum).toBeCloseTo(35);
  });

  it("returns to rest on stop, restores the anchor once there and calls onComplete", () => {
    const element = createElement();
    element.micro.y = 5;
    element.micro.anchorY = 1;
    const onComplete = vi.fn();
    UIJumpCallAnimator.jump(element, { startWithCooldown: false, onComplete });
    advance(0.7);
    UIJumpCallAnimator.stopJump(element, { duration: 0.5 });
    expect(onComplete).toHaveBeenCalledTimes(1);
    advance(0.5);
    expect(element.micro.y).toBeCloseTo(5);
    expect(element.micro.scaleX).toBeCloseTo(1);
    expect(element.micro.scaleY).toBeCloseTo(1);
    expect(element.micro.anchorY).toBe(1);
    advance(5);
    expect(element.micro.y).toBeCloseTo(5);
  });

  it("returns to rest within the default stop duration", () => {
    const element = createElement();
    UIJumpCallAnimator.jump(element, { startWithCooldown: false });
    advance(0.7);
    UIJumpCallAnimator.stopJump(element);
    advance(0.25);
    expect(element.micro.y).toBeCloseTo(0);
    expect(element.micro.anchorY).toBe(0.5);
  });

  it("restores the anchor after a stop without duration", () => {
    const element = createElement();
    UIJumpCallAnimator.jump(element, { startWithCooldown: false });
    advance(0.7);
    UIJumpCallAnimator.stopJump(element, { duration: 0 });
    advance(0.1);
    expect(element.micro.y).toBe(0);
    expect(element.micro.anchorY).toBe(0.5);
  });

  it("keeps the rest values when a jump replaces the running one", () => {
    const element = createElement();
    element.micro.anchorY = 0.25;
    UIJumpCallAnimator.jump(element, { startWithCooldown: false });
    advance(0.7);
    UIJumpCallAnimator.jump(element, { startWithCooldown: false, iterations: 1, cooldown: 0 });
    const range = sample(1, () => element.micro.y);
    expect(range.maximum).toBeCloseTo(35);
    expect(element.micro.y).toBeCloseTo(0);
    expect(element.micro.scaleX).toBeCloseTo(1);
    expect(element.micro.anchorY).toBe(0.25);
  });

  it("jumps and stops every element of an array", () => {
    const elements = [{ micro: new UIMicro() }, { micro: new UIMicro({ y: 100 }) }];
    UIJumpCallAnimator.jump(elements, { startWithCooldown: false });
    advance(0.7);
    UIJumpCallAnimator.stopJump(elements);
    advance(0.25);
    expect(elements[0].micro.y).toBeCloseTo(0);
    expect(elements[1].micro.y).toBeCloseTo(100);
  });

  it("keeps jumping on an element destroyed while it jumps", () => {
    const element = createElement();
    UIJumpCallAnimator.jump(element, { startWithCooldown: false });
    advance(0.3);
    element.destroy();
    expect(() => advance(2)).not.toThrow();
    UIJumpCallAnimator.stopJump(element);
    expect(() => advance(0.25)).not.toThrow();
  });
});
