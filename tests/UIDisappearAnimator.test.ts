import { UIColor, UIMicro, UIMode } from "laymur";
import { afterEach, describe, expect, it } from "vitest";

import { UIAppearAnimator } from "../src/UIAppearAnimator.js";
import { UIDisappearAnimator } from "../src/UIDisappearAnimator.js";
import { advance, clearAnimations, createElement, flush, watch } from "./helpers.js";

afterEach(clearAnimations);

describe("UIDisappearAnimator", () => {
  it("fades the element out and leaves its transform and mode alone by default", async () => {
    const element = createElement(undefined, { mode: UIMode.INTERACTIVE });
    element.micro.x = 15;
    element.micro.setUnifiedScale(2);
    const disappearance = UIDisappearAnimator.disappear(element);
    advance(0.25);
    await disappearance;
    expect(element.color.a).toBeCloseTo(0);
    expect(element.micro.x).toBe(15);
    expect(element.micro.scaleX).toBe(2);
    expect(element.mode).toBe(UIMode.INTERACTIVE);
  });

  it("moves, scales and fades to the given values", async () => {
    const element = createElement();
    const disappearance = UIDisappearAnimator.disappear(element, {
      xTo: 30,
      yTo: -40,
      scaleTo: 0,
      alphaTo: 0.25,
      duration: 1,
    });
    advance(1);
    await disappearance;
    expect(element.micro.x).toBeCloseTo(30);
    expect(element.micro.y).toBeCloseTo(-40);
    expect(element.micro.scaleX).toBeCloseTo(0);
    expect(element.micro.scaleY).toBeCloseTo(0);
    expect(element.color.a).toBeCloseTo(0.25);
  });

  it("starts from the current values", () => {
    const element = createElement();
    element.color.a = 0.5;
    void UIDisappearAnimator.disappear(element);
    expect(element.color.a).toBe(0.5);
  });

  it("resolves once the duration has passed", async () => {
    const element = createElement();
    const disappearance = watch(UIDisappearAnimator.disappear(element, { duration: 1 }));
    advance(0.5);
    await flush();
    expect(disappearance.settled).toBe(false);
    advance(0.5);
    await flush();
    expect(disappearance.settled).toBe(true);
  });

  it("waits for the delay and staggers consecutive elements", () => {
    const elements = [createElement(), createElement()];
    void UIDisappearAnimator.disappear(elements, {
      delay: 0.5,
      stagger: 0.5,
      duration: 0.25,
      ease: "none",
    });
    advance(0.45);
    expect(elements[0].color.a).toBe(1);
    advance(0.35);
    expect(elements[0].color.a).toBeCloseTo(0);
    expect(elements[1].color.a).toBe(1);
    advance(0.5);
    expect(elements[1].color.a).toBeCloseTo(0);
  });

  it("hides the element once it has disappeared when asked to", async () => {
    const element = createElement(undefined, { mode: UIMode.INTERACTIVE });
    const disappearance = UIDisappearAnimator.disappear(element, { hide: true });
    advance(0.1);
    expect(element.mode).toBe(UIMode.INTERACTIVE);
    advance(0.15);
    await disappearance;
    expect(element.mode).toBe(UIMode.HIDDEN);
  });

  it("does not hide an element whose disappearance was replaced", async () => {
    const element = createElement(undefined, { mode: UIMode.VISIBLE });
    const first = UIDisappearAnimator.disappear(element, { hide: true });
    advance(0.1);
    const second = UIDisappearAnimator.disappear(element, { alphaTo: 0.5 });
    await first;
    advance(0.25);
    await second;
    expect(element.mode).toBe(UIMode.VISIBLE);
    expect(element.color.a).toBeCloseTo(0.5);
  });

  it("does not hide an element that started appearing right after it disappeared", async () => {
    const element = createElement(undefined, { mode: UIMode.INTERACTIVE });
    const disappearance = UIDisappearAnimator.disappear(element, { hide: true });
    advance(0.25);
    void UIAppearAnimator.appear(element);
    await disappearance;
    expect(element.mode).toBe(UIMode.INTERACTIVE);
  });

  it("replaces an appearance running on the same element", async () => {
    const element = createElement();
    const appearance = watch(UIAppearAnimator.appear(element));
    advance(0.1);
    const disappearance = UIDisappearAnimator.disappear(element);
    await flush();
    expect(appearance.settled).toBe(true);
    advance(0.25);
    await disappearance;
    expect(element.color.a).toBeCloseTo(0);
  });

  it("hides nothing on an element without a mode", async () => {
    const element = { micro: new UIMicro(), color: new UIColor() };
    const disappearance = UIDisappearAnimator.disappear(element, { hide: true });
    advance(0.25);
    await expect(disappearance).resolves.toBeUndefined();
    expect(element.color.a).toBeCloseTo(0);
  });

  it("animates every element of an array", async () => {
    const elements = [createElement(), createElement()];
    const disappearance = UIDisappearAnimator.disappear(elements, { scaleTo: 0 });
    advance(0.25);
    await disappearance;
    for (const element of elements) {
      expect(element.micro.scaleX).toBeCloseTo(0);
      expect(element.color.a).toBeCloseTo(0);
    }
  });

  it("finishes on an element destroyed while it disappears", async () => {
    const element = createElement();
    const disappearance = UIDisappearAnimator.disappear(element);
    advance(0.1);
    element.destroy();
    expect(() => advance(0.25)).not.toThrow();
    await expect(disappearance).resolves.toBeUndefined();
  });

  it("resolves on an element destroyed while it disappears with hide", async () => {
    const element = createElement(undefined, { mode: UIMode.INTERACTIVE });
    const disappearance = UIDisappearAnimator.disappear(element, { hide: true });
    advance(0.1);
    element.destroy();
    advance(0.25);
    await expect(disappearance).resolves.toBeUndefined();
  });
});
