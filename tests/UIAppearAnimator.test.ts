import { UIColor, UIMicro, UIMode } from "laymur";
import { afterEach, describe, expect, it } from "vitest";

import { UIAppearAnimator } from "../src/UIAppearAnimator.js";
import { UIDisappearAnimator } from "../src/UIDisappearAnimator.js";
import { advance, clearAnimations, createElement, flush, watch } from "./helpers.js";

afterEach(clearAnimations);

describe("UIAppearAnimator", () => {
  it("scales the element up from half and fades it in by default", async () => {
    const element = createElement();
    const appearance = UIAppearAnimator.appear(element);
    expect(element.micro.scaleX).toBe(0.5);
    expect(element.micro.scaleY).toBe(0.5);
    expect(element.color.a).toBe(0);
    advance(0.25);
    await appearance;
    expect(element.micro.scaleX).toBeCloseTo(1);
    expect(element.micro.scaleY).toBeCloseTo(1);
    expect(element.color.a).toBeCloseTo(1);
  });

  it("leaves the position alone by default", async () => {
    const element = createElement();
    element.micro.x = 15;
    element.micro.y = -5;
    const appearance = UIAppearAnimator.appear(element);
    advance(0.25);
    await appearance;
    expect(element.micro.x).toBe(15);
    expect(element.micro.y).toBe(-5);
  });

  it("moves the element from the start position to the target position", async () => {
    const element = createElement();
    const appearance = UIAppearAnimator.appear(element, { xFrom: -100, xTo: 10, yFrom: 50 });
    expect(element.micro.x).toBe(-100);
    expect(element.micro.y).toBe(50);
    advance(0.25);
    await appearance;
    expect(element.micro.x).toBeCloseTo(10);
    expect(element.micro.y).toBeCloseTo(0);
  });

  it("leaves a property alone when its start and target values are equal", async () => {
    const element = createElement();
    element.micro.setUnifiedScale(3);
    element.color.a = 0.5;
    const appearance = UIAppearAnimator.appear(element, {
      scaleFrom: 2,
      scaleTo: 2,
      alphaFrom: 1,
      alphaTo: 1,
    });
    advance(0.25);
    await appearance;
    expect(element.micro.scaleX).toBe(3);
    expect(element.color.a).toBe(0.5);
  });

  it("reaches the custom scale and alpha in the given duration", async () => {
    const element = createElement();
    const appearance = watch(
      UIAppearAnimator.appear(element, {
        scaleFrom: 0,
        scaleTo: 2,
        alphaFrom: 0.2,
        alphaTo: 0.8,
        duration: 1,
      }),
    );
    advance(0.5);
    await flush();
    expect(appearance.settled).toBe(false);
    advance(0.5);
    await flush();
    expect(appearance.settled).toBe(true);
    expect(element.micro.scaleX).toBeCloseTo(2);
    expect(element.color.a).toBeCloseTo(0.8);
  });

  it("waits for the delay before animating", () => {
    const element = createElement();
    void UIAppearAnimator.appear(element, { delay: 1, ease: "none" });
    advance(0.9);
    expect(element.micro.scaleX).toBe(0.5);
    expect(element.color.a).toBe(0);
    advance(0.35);
    expect(element.micro.scaleX).toBeCloseTo(1);
  });

  it("staggers the starts of consecutive elements", async () => {
    const elements = [createElement(), createElement(), createElement()];
    const appearance = watch(
      UIAppearAnimator.appear(elements, { stagger: 0.5, duration: 0.25, ease: "none" }),
    );
    advance(0.25);
    expect(elements[0].color.a).toBeCloseTo(1);
    expect(elements[1].color.a).toBe(0);
    advance(0.5);
    expect(elements[1].color.a).toBeCloseTo(1);
    expect(elements[2].color.a).toBeLessThan(1);
    await flush();
    expect(appearance.settled).toBe(false);
    advance(0.5);
    await flush();
    expect(appearance.settled).toBe(true);
    expect(elements[2].color.a).toBeCloseTo(1);
  });

  it("animates every element of an array", async () => {
    const elements = [createElement(), createElement()];
    const appearance = UIAppearAnimator.appear(elements);
    advance(0.25);
    await appearance;
    for (const element of elements) {
      expect(element.micro.scaleX).toBeCloseTo(1);
      expect(element.color.a).toBeCloseTo(1);
    }
  });

  it("replaces an appearance running on the same element", async () => {
    const element = createElement();
    const first = watch(UIAppearAnimator.appear(element, { duration: 1 }));
    advance(0.5);
    const second = UIAppearAnimator.appear(element, { scaleTo: 2, duration: 1 });
    await flush();
    expect(first.settled).toBe(true);
    expect(element.micro.scaleX).toBe(0.5);
    advance(1);
    await second;
    expect(element.micro.scaleX).toBeCloseTo(2);
  });

  it("replaces a disappearance running on the same element", async () => {
    const element = createElement(undefined, { mode: UIMode.INTERACTIVE });
    const disappearance = watch(UIDisappearAnimator.disappear(element, { hide: true }));
    advance(0.1);
    const appearance = UIAppearAnimator.appear(element);
    await flush();
    expect(disappearance.settled).toBe(true);
    advance(1);
    await appearance;
    expect(element.color.a).toBeCloseTo(1);
    expect(element.mode).toBe(UIMode.INTERACTIVE);
  });

  it("gives an element hidden by the disappear animator its mode back", async () => {
    const element = createElement(undefined, { mode: UIMode.INTERACTIVE });
    const disappearance = UIDisappearAnimator.disappear(element, { hide: true });
    advance(0.25);
    await disappearance;
    expect(element.mode).toBe(UIMode.HIDDEN);
    void UIAppearAnimator.appear(element);
    expect(element.mode).toBe(UIMode.INTERACTIVE);
  });

  it("leaves the mode of an element hidden by other means alone", () => {
    const element = createElement(undefined, { mode: UIMode.HIDDEN });
    void UIAppearAnimator.appear(element);
    advance(0.25);
    expect(element.mode).toBe(UIMode.HIDDEN);
  });

  it("animates an element without a mode", async () => {
    const element = { micro: new UIMicro(), color: new UIColor() };
    const appearance = UIAppearAnimator.appear(element);
    advance(0.25);
    await appearance;
    expect(element.micro.scaleX).toBeCloseTo(1);
    expect(element.color.a).toBeCloseTo(1);
  });

  it("finishes on an element destroyed while it appears", async () => {
    const element = createElement();
    const appearance = UIAppearAnimator.appear(element);
    advance(0.1);
    element.destroy();
    expect(() => advance(0.25)).not.toThrow();
    await expect(appearance).resolves.toBeUndefined();
  });
});
