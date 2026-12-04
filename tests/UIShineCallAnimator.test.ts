import { UIMicro } from "laymur";
import { afterEach, describe, expect, it, vi } from "vitest";

import { UIShineCallAnimator } from "../src/UIShineCallAnimator.js";
import { advance, clearAnimations, createElement, sample } from "./helpers.js";

afterEach(clearAnimations);

describe("UIShineCallAnimator", () => {
  it("waits at the start of the default sweep, centered on the rest position", () => {
    const element = createElement();
    element.micro.x = 50;
    element.micro.y = 20;
    UIShineCallAnimator.shine(element);
    expect(element.micro.x).toBe(-100);
    expect(element.micro.y).toBe(20);
    advance(2.45);
    expect(element.micro.x).toBe(-100);
  });

  it("sweeps to the other end after the default cooldown and comes back to the start", () => {
    const element = createElement();
    UIShineCallAnimator.shine(element);
    advance(2.5);
    const range = sample(0.65, () => element.micro.x);
    expect(range.maximum).toBeCloseTo(150, -1);
    expect(element.micro.x).toBe(-150);
  });

  it("sweeps along the given vector in the given duration", () => {
    const element = createElement();
    UIShineCallAnimator.shine(element, {
      dx: 100,
      dy: -40,
      duration: 1,
      startWithCooldown: false,
      ease: "none",
    });
    expect(element.micro.x).toBe(-50);
    expect(element.micro.y).toBe(20);
    advance(0.5);
    expect(element.micro.x).toBeCloseTo(0);
    expect(element.micro.y).toBeCloseTo(0);
  });

  it("repeats endlessly by default", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UIShineCallAnimator.shine(element, { onComplete });
    advance(30);
    expect(onComplete).not.toHaveBeenCalled();
    expect(sample(3.1, () => element.micro.x).maximum).toBeCloseTo(150, -1);
  });

  it("completes after the given iterations at the start and calls onComplete", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UIShineCallAnimator.shine(element, { iterations: 2, cooldown: 1, onComplete });
    advance(3.1);
    expect(onComplete).not.toHaveBeenCalled();
    advance(0.2);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(element.micro.x).toBe(-150);
  });

  it("sweeps at once and waits the cooldown after when not starting with it", () => {
    const element = createElement();
    UIShineCallAnimator.shine(element, { startWithCooldown: false, cooldown: 2 });
    expect(sample(0.65, () => element.micro.x).maximum).toBeCloseTo(150, -1);
    expect(sample(1.9, () => element.micro.x).maximum).toBe(-150);
    expect(sample(0.7, () => element.micro.x).maximum).toBeCloseTo(150, -1);
  });

  it("leaves the shine at the start of the sweep at once on stop and calls onComplete", () => {
    const element = createElement();
    const onComplete = vi.fn();
    UIShineCallAnimator.shine(element, { startWithCooldown: false, onComplete });
    advance(0.3);
    UIShineCallAnimator.stopShine(element);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(element.micro.x).toBe(-150);
    advance(5);
    expect(element.micro.x).toBe(-150);
  });

  it("does nothing when stopping an element that never shone", () => {
    const element = createElement();
    element.micro.x = 3;
    UIShineCallAnimator.stopShine(element);
    advance(1);
    expect(element.micro.x).toBe(3);
  });

  it("keeps the center when a shine replaces the running one", () => {
    const element = createElement();
    element.micro.x = 50;
    const onComplete = vi.fn();
    UIShineCallAnimator.shine(element, { startWithCooldown: false, onComplete });
    advance(0.3);
    UIShineCallAnimator.shine(element, { dx: 100, startWithCooldown: false });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(element.micro.x).toBe(0);
    expect(sample(0.65, () => element.micro.x).maximum).toBeCloseTo(100, -1);
  });

  it("keeps the center when a shine starts again after a stop", () => {
    const element = createElement();
    UIShineCallAnimator.shine(element, { startWithCooldown: false });
    advance(0.3);
    UIShineCallAnimator.stopShine(element);
    advance(1);
    UIShineCallAnimator.shine(element, { startWithCooldown: false });
    expect(element.micro.x).toBe(-150);
    expect(sample(0.65, () => element.micro.x).maximum).toBeCloseTo(150, -1);
  });

  it("shines and stops every element of an array", () => {
    const elements = [{ micro: new UIMicro() }, { micro: new UIMicro({ x: 1000 }) }];
    UIShineCallAnimator.shine(elements, { startWithCooldown: false });
    advance(0.3);
    UIShineCallAnimator.stopShine(elements);
    expect(elements[0].micro.x).toBe(-150);
    expect(elements[1].micro.x).toBe(850);
  });

  it("keeps shining on an element destroyed while it shines", () => {
    const element = createElement();
    UIShineCallAnimator.shine(element, { startWithCooldown: false });
    advance(0.3);
    element.destroy();
    expect(() => advance(5)).not.toThrow();
    expect(() => UIShineCallAnimator.stopShine(element)).not.toThrow();
  });
});
