import { UIMicro } from "laymur";
import { afterEach, describe, expect, it } from "vitest";

import { UIShakeAnimator } from "../src/UIShakeAnimator.js";
import { advance, clearAnimations, createElement, flush, sample, watch } from "./helpers.js";

afterEach(clearAnimations);

function countSwings(seconds: number, read: () => number): number {
  let swings = 0;
  let direction = 0;
  let previous = read();
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    advance(1 / 60);
    const value = read();
    const current = Math.sign(value - previous);
    if (current !== 0 && current !== direction) {
      swings++;
      direction = current;
    }
    previous = value;
  }
  return swings;
}

describe("UIShakeAnimator", () => {
  it("shakes by the default amplitude around the rest position and settles there", async () => {
    const element = createElement();
    element.micro.x = 10;
    element.micro.rotation = 0.3;
    const shake = UIShakeAnimator.shake(element);
    const range = sample(0.45, () => element.micro.x);
    expect(range.maximum).toBeCloseTo(22);
    expect(range.minimum).toBeLessThan(10);
    await shake;
    expect(element.micro.x).toBeCloseTo(10);
    expect(element.micro.rotation).toBeCloseTo(0.3);
  });

  it("decays the swings", () => {
    const element = createElement();
    void UIShakeAnimator.shake(element, { shakes: 4, duration: 1, ease: "none" });
    const first = sample(0.45, () => Math.abs(element.micro.x)).maximum;
    const later = sample(0.6, () => Math.abs(element.micro.x)).maximum;
    expect(later).toBeLessThan(first);
  });

  it("swings the given number of times before settling", () => {
    const element = createElement();
    void UIShakeAnimator.shake(element, { shakes: 3, duration: 1 });
    expect(countSwings(1.2, () => element.micro.x)).toBe(4);
  });

  it("swings the rotation along with the displacement when given", async () => {
    const element = createElement();
    const shake = UIShakeAnimator.shake(element, { rotation: 0.2 });
    expect(sample(0.45, () => element.micro.rotation).maximum).toBeCloseTo(0.2);
    await shake;
    expect(element.micro.rotation).toBeCloseTo(0);
  });

  it("leaves the rotation alone by default", () => {
    const element = createElement();
    element.micro.rotation = 0.5;
    void UIShakeAnimator.shake(element);
    const range = sample(0.45, () => element.micro.rotation);
    expect(range.minimum).toBeCloseTo(0.5);
    expect(range.maximum).toBeCloseTo(0.5);
  });

  it("resolves once the duration has passed", async () => {
    const element = createElement();
    const shake = watch(UIShakeAnimator.shake(element, { duration: 1 }));
    advance(0.95);
    await flush();
    expect(shake.settled).toBe(false);
    advance(0.1);
    await flush();
    expect(shake.settled).toBe(true);
  });

  it("waits for the delay", () => {
    const element = createElement();
    void UIShakeAnimator.shake(element, { delay: 1 });
    advance(0.95);
    expect(element.micro.x).toBe(0);
    advance(0.1);
    expect(element.micro.x).toBeGreaterThan(0);
  });

  it("shakes at least once", async () => {
    const element = createElement();
    const shake = UIShakeAnimator.shake(element, { shakes: 0 });
    expect(sample(0.45, () => element.micro.x).maximum).toBeCloseTo(12);
    await shake;
  });

  it("keeps the rest position when a shake replaces the running one", async () => {
    const element = createElement();
    element.micro.x = 5;
    const first = watch(UIShakeAnimator.shake(element));
    advance(0.05);
    const second = UIShakeAnimator.shake(element);
    await flush();
    expect(first.settled).toBe(true);
    expect(sample(0.45, () => element.micro.x).maximum).toBeCloseTo(17);
    await second;
    expect(element.micro.x).toBeCloseTo(5);
  });

  it("shakes every element of an array", async () => {
    const elements = [{ micro: new UIMicro() }, { micro: new UIMicro({ x: 100 }) }];
    const shake = UIShakeAnimator.shake(elements);
    advance(0.45);
    await shake;
    expect(elements[0].micro.x).toBeCloseTo(0);
    expect(elements[1].micro.x).toBeCloseTo(100);
  });

  it("finishes on an element destroyed while it shakes", async () => {
    const element = createElement();
    const shake = UIShakeAnimator.shake(element);
    advance(0.1);
    element.destroy();
    expect(() => advance(0.4)).not.toThrow();
    await expect(shake).resolves.toBeUndefined();
  });
});
