import { UIMicro } from "laymur";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UISwipeCallAnimator } from "../src/UISwipeCallAnimator.js";
import { advance, clearAnimations, createElement, sample } from "./helpers.js";

afterEach(clearAnimations);

describe("UISwipeCallAnimator", () => {
  it("swipes along the default vector from the rest position and back", () => {
    const element = createElement();
    element.micro.x = 10;
    element.micro.y = 5;
    UISwipeCallAnimator.swipe(element);
    const range = sample(0.8, () => element.micro.x);
    expect(range.maximum).toBeCloseTo(35);
    expect(range.minimum).toBeGreaterThanOrEqual(10 - 1e-6);
    expect(element.micro.x).toBeCloseTo(10);
    expect(element.micro.y).toBe(5);
  });

  it("swipes along the given vector in the given time per direction", () => {
    const element = createElement();
    UISwipeCallAnimator.swipe(element, { dx: -10, dy: 20, duration: 1 });
    advance(1);
    expect(element.micro.x).toBeCloseTo(-10);
    expect(element.micro.y).toBeCloseTo(20);
    advance(1);
    expect(element.micro.x).toBeCloseTo(0);
    expect(element.micro.y).toBeCloseTo(0);
  });

  it("repeats endlessly by default", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UISwipeCallAnimator.swipe(element, { onComplete });
    advance(20);
    expect(onComplete).not.toHaveBeenCalled();
    expect(sample(0.8, () => element.micro.x).maximum).toBeCloseTo(25);
  });

  it("completes after the given iterations at rest and calls onComplete", () => {
    const element = createElement();
    element.micro.x = 3;
    const onComplete = vi.fn();
    UISwipeCallAnimator.swipe(element, { iterations: 2, onComplete });
    advance(1.5);
    expect(onComplete).not.toHaveBeenCalled();
    advance(0.2);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(element.micro.x).toBeCloseTo(3);
    advance(2);
    expect(element.micro.x).toBeCloseTo(3);
  });

  it("waits the cooldown after each iteration", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UISwipeCallAnimator.swipe(element, { iterations: 2, cooldown: 1, onComplete });
    advance(1.2);
    expect(element.micro.x).toBeCloseTo(0);
    advance(1);
    expect(element.micro.x).toBeCloseTo(25);
    advance(1.3);
    expect(onComplete).not.toHaveBeenCalled();
    advance(0.2);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("waits the cooldown before the first iteration when asked to", () => {
    const element = createElement();
    UISwipeCallAnimator.swipe(element, { cooldown: 1, startWithCooldown: true });
    advance(0.95);
    expect(element.micro.x).toBe(0);
    advance(0.45);
    expect(element.micro.x).toBeCloseTo(25);
  });

  it("returns to rest on stop and calls onComplete", () => {
    const element = createElement();
    element.micro.x = 10;
    const onComplete = vi.fn();
    UISwipeCallAnimator.swipe(element, { onComplete });
    advance(0.3);
    UISwipeCallAnimator.stopSwipe(element, { duration: 0.5 });
    expect(onComplete).toHaveBeenCalledTimes(1);
    advance(0.5);
    expect(element.micro.x).toBeCloseTo(10);
    advance(2);
    expect(element.micro.x).toBeCloseTo(10);
  });

  it("returns to rest within the default stop duration", () => {
    const element = createElement();
    UISwipeCallAnimator.swipe(element);
    advance(0.3);
    UISwipeCallAnimator.stopSwipe(element);
    advance(0.25);
    expect(element.micro.x).toBeCloseTo(0);
  });

  it("keeps the rest position when a swipe replaces the running one", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UISwipeCallAnimator.swipe(element, { onComplete });
    advance(0.3);
    UISwipeCallAnimator.swipe(element, { dx: 10, iterations: 1 });
    expect(onComplete).toHaveBeenCalledTimes(1);
    advance(0.4);
    expect(element.micro.x).toBeCloseTo(10);
    advance(0.4);
    expect(element.micro.x).toBeCloseTo(0);
  });

  it("swipes and stops every element of an array", () => {
    const elements = [{ micro: new UIMicro() }, { micro: new UIMicro({ x: 50 }) }];
    UISwipeCallAnimator.swipe(elements);
    advance(0.4);
    expect(elements[0].micro.x).toBeCloseTo(25);
    expect(elements[1].micro.x).toBeCloseTo(75);
    UISwipeCallAnimator.stopSwipe(elements);
    advance(0.25);
    expect(elements[0].micro.x).toBeCloseTo(0);
    expect(elements[1].micro.x).toBeCloseTo(50);
  });

  it("keeps swiping on an element destroyed while it swipes", () => {
    const element = createElement();
    UISwipeCallAnimator.swipe(element);
    advance(0.2);
    element.destroy();
    expect(() => advance(1)).not.toThrow();
    UISwipeCallAnimator.stopSwipe(element);
    expect(() => advance(0.25)).not.toThrow();
  });
});
