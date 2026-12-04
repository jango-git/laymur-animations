import { UIMicro } from "laymur";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UISpinCallAnimator } from "../src/UISpinCallAnimator.js";
import { advance, clearAnimations, createElement, sample } from "./helpers.js";

afterEach(clearAnimations);

describe("UISpinCallAnimator", () => {
  it("waits the default cooldown, then rocks by the default angle to both sides", () => {
    const element = createElement();
    element.micro.rotation = 1;
    UISpinCallAnimator.spin(element);
    advance(2.95);
    expect(element.micro.rotation).toBe(1);
    const range = sample(1.05, () => element.micro.rotation);
    expect(range.maximum).toBeCloseTo(1.0435);
    expect(range.minimum).toBeCloseTo(0.9565);
    expect(element.micro.rotation).toBeCloseTo(1);
  });

  it("rotates around the given anchor and restores the anchor once done", () => {
    const element = createElement();
    element.micro.anchorX = 0.1;
    element.micro.anchorY = 0.9;
    const onComplete = vi.fn();
    UISpinCallAnimator.spin(element, {
      anchorX: 0,
      anchorY: 1,
      iterations: 1,
      startWithCooldown: false,
      cooldown: 0,
      onComplete,
    });
    advance(0.5);
    expect(element.micro.anchorX).toBe(0);
    expect(element.micro.anchorY).toBe(1);
    advance(0.6);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(element.micro.anchorX).toBe(0.1);
    expect(element.micro.anchorY).toBe(0.9);
    expect(element.micro.rotation).toBeCloseTo(0);
  });

  it("uses the center as the default anchor", () => {
    const element = createElement();
    element.micro.anchorX = 0;
    UISpinCallAnimator.spin(element, { startWithCooldown: false });
    advance(0.1);
    expect(element.micro.anchorX).toBe(0.5);
    expect(element.micro.anchorY).toBe(0.5);
  });

  it("rocks by the given angle in the given duration", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UISpinCallAnimator.spin(element, {
      rotation: 0.5,
      spinCount: 1,
      iterations: 1,
      startWithCooldown: false,
      cooldown: 0,
      duration: 2,
      onComplete,
    });
    const range = sample(1.9, () => element.micro.rotation);
    expect(range.maximum).toBeCloseTo(0.5);
    expect(range.minimum).toBeCloseTo(-0.5);
    expect(onComplete).not.toHaveBeenCalled();
    advance(0.2);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("repeats endlessly by default", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UISpinCallAnimator.spin(element, { onComplete });
    advance(40);
    expect(onComplete).not.toHaveBeenCalled();
    expect(sample(4, () => element.micro.rotation).maximum).toBeCloseTo(0.0435);
  });

  it("returns to rest on stop, restores the anchor once there and calls onComplete", () => {
    const element = createElement();
    element.micro.rotation = 0.2;
    element.micro.anchorX = 0;
    const onComplete = vi.fn();
    UISpinCallAnimator.spin(element, { startWithCooldown: false, rotation: 1, onComplete });
    advance(0.3);
    UISpinCallAnimator.stopSpin(element, { duration: 0.5 });
    expect(onComplete).toHaveBeenCalledTimes(1);
    advance(0.5);
    expect(element.micro.rotation).toBeCloseTo(0.2);
    expect(element.micro.anchorX).toBe(0);
    advance(5);
    expect(element.micro.rotation).toBeCloseTo(0.2);
  });

  it("returns to rest within the default stop duration", () => {
    const element = createElement();
    UISpinCallAnimator.spin(element, { startWithCooldown: false, rotation: 1 });
    advance(0.3);
    UISpinCallAnimator.stopSpin(element);
    advance(0.25);
    expect(element.micro.rotation).toBeCloseTo(0);
  });

  it("restores the anchor after a stop without duration", () => {
    const element = createElement();
    element.micro.anchorX = 0.2;
    UISpinCallAnimator.spin(element, { startWithCooldown: false });
    advance(0.1);
    UISpinCallAnimator.stopSpin(element, { duration: 0 });
    advance(0.1);
    expect(element.micro.rotation).toBe(0);
    expect(element.micro.anchorX).toBe(0.2);
  });

  it("keeps the rest values when a spin replaces the running one", () => {
    const element = createElement();
    element.micro.anchorX = 0.3;
    UISpinCallAnimator.spin(element, { startWithCooldown: false, rotation: 1 });
    advance(0.3);
    UISpinCallAnimator.spin(element, {
      startWithCooldown: false,
      iterations: 1,
      cooldown: 0,
      rotation: 0.25,
    });
    advance(0.2);
    const range = sample(0.85, () => element.micro.rotation);
    expect(range.maximum).toBeCloseTo(0.25);
    expect(element.micro.rotation).toBeCloseTo(0);
    expect(element.micro.anchorX).toBe(0.3);
  });

  it("spins and stops every element of an array", () => {
    const elements = [{ micro: new UIMicro() }, { micro: new UIMicro({ rotation: 2 }) }];
    UISpinCallAnimator.spin(elements, { startWithCooldown: false });
    advance(0.3);
    UISpinCallAnimator.stopSpin(elements);
    advance(0.25);
    expect(elements[0].micro.rotation).toBeCloseTo(0);
    expect(elements[1].micro.rotation).toBeCloseTo(2);
  });

  it("keeps spinning on an element destroyed while it spins", () => {
    const element = createElement();
    UISpinCallAnimator.spin(element, { startWithCooldown: false });
    advance(0.3);
    element.destroy();
    expect(() => advance(2)).not.toThrow();
    UISpinCallAnimator.stopSpin(element);
    expect(() => advance(0.25)).not.toThrow();
  });
});
