import { UIMicro } from "laymur";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UIFloatCallAnimator } from "../src/UIFloatCallAnimator.js";
import { advance, clearAnimations, createElement, sample } from "./helpers.js";

afterEach(clearAnimations);

describe("UIFloatCallAnimator", () => {
  it("sways up and down by the default amplitude around the rest position", () => {
    const element = createElement();
    element.micro.y = 100;
    UIFloatCallAnimator.float(element);
    advance(2);
    const range = sample(4, () => element.micro.y);
    expect(range.maximum).toBeCloseTo(110, 1);
    expect(range.minimum).toBeCloseTo(90, 1);
  });

  it("rocks by the default rotation around the rest rotation", () => {
    const element = createElement();
    element.micro.rotation = 1;
    UIFloatCallAnimator.float(element);
    advance(3);
    const range = sample(6, () => element.micro.rotation);
    expect(range.maximum).toBeCloseTo(1.03, 3);
    expect(range.minimum).toBeCloseTo(0.97, 3);
  });

  it("uses the given amplitude, period and rotation", () => {
    const element = createElement();
    UIFloatCallAnimator.float(element, { amplitude: 4, period: 1, rotation: 0.5 });
    advance(3);
    const range = sample(1, () => element.micro.y);
    expect(range.maximum).toBeCloseTo(4, 1);
    expect(range.minimum).toBeCloseTo(-4, 1);
    expect(sample(3, () => element.micro.rotation).maximum).toBeCloseTo(0.5, 2);
  });

  it("leaves the rotation alone when it is 0", () => {
    const element = createElement();
    element.micro.rotation = 0.25;
    UIFloatCallAnimator.float(element, { rotation: 0 });
    const range = sample(5, () => element.micro.rotation);
    expect(range.minimum).toBe(0.25);
    expect(range.maximum).toBe(0.25);
  });

  it("leaves the position across and the scale alone", () => {
    const element = createElement();
    element.micro.x = 7;
    element.micro.setUnifiedScale(2);
    UIFloatCallAnimator.float(element);
    advance(3);
    expect(element.micro.x).toBe(7);
    expect(element.micro.scaleX).toBe(2);
  });

  it("floats until stopped", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UIFloatCallAnimator.float(element, { onComplete });
    advance(30);
    expect(onComplete).not.toHaveBeenCalled();
    expect(sample(2, () => element.micro.y).maximum).toBeGreaterThan(9);
  });

  it("returns to rest on stop and calls onComplete", () => {
    const element = createElement();
    element.micro.y = 50;
    const onComplete = vi.fn();
    UIFloatCallAnimator.float(element, { onComplete });
    advance(1.3);
    UIFloatCallAnimator.stopFloat(element, { duration: 1 });
    expect(onComplete).toHaveBeenCalledTimes(1);
    advance(0.9);
    expect(element.micro.y).not.toBeCloseTo(50);
    advance(0.1);
    expect(element.micro.y).toBeCloseTo(50);
    expect(element.micro.rotation).toBeCloseTo(0);
    advance(5);
    expect(element.micro.y).toBeCloseTo(50);
  });

  it("returns to rest within the default stop duration", () => {
    const element = createElement();
    UIFloatCallAnimator.float(element);
    advance(1.3);
    UIFloatCallAnimator.stopFloat(element);
    advance(0.4);
    expect(element.micro.y).toBeCloseTo(0);
    expect(element.micro.rotation).toBeCloseTo(0);
  });

  it("keeps the rest position when a float replaces the running one", () => {
    const element = createElement();
    element.micro.y = 20;
    const onComplete = vi.fn();
    UIFloatCallAnimator.float(element, { onComplete });
    advance(0.7);
    UIFloatCallAnimator.float(element, { amplitude: 5 });
    expect(onComplete).toHaveBeenCalledTimes(1);
    advance(2);
    const range = sample(4, () => element.micro.y);
    expect(range.maximum).toBeCloseTo(25, 1);
    expect(range.minimum).toBeCloseTo(15, 1);
    UIFloatCallAnimator.stopFloat(element);
    advance(0.4);
    expect(element.micro.y).toBeCloseTo(20);
  });

  it("does nothing when stopping an element that does not float", () => {
    const element = createElement();
    element.micro.y = 3;
    UIFloatCallAnimator.stopFloat(element);
    advance(1);
    expect(element.micro.y).toBe(3);
  });

  it("floats and stops every element of an array", () => {
    const elements = [{ micro: new UIMicro({ y: 0 }) }, { micro: new UIMicro({ y: 100 }) }];
    UIFloatCallAnimator.float(elements);
    advance(1.3);
    UIFloatCallAnimator.stopFloat(elements);
    advance(0.4);
    expect(elements[0].micro.y).toBeCloseTo(0);
    expect(elements[1].micro.y).toBeCloseTo(100);
  });

  it("keeps floating on an element destroyed while it floats", () => {
    const element = createElement();
    UIFloatCallAnimator.float(element);
    advance(0.3);
    element.destroy();
    expect(() => advance(2)).not.toThrow();
    UIFloatCallAnimator.stopFloat(element);
    expect(() => advance(0.4)).not.toThrow();
  });
});
