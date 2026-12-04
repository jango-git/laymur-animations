import { UIColor, UIMicro } from "laymur";
import { afterEach, describe, expect, it } from "vitest";

import { UIFlyToAnimator } from "../src/UIFlyToAnimator.js";
import {
  advance,
  clearAnimations,
  createElement,
  createLayer,
  flush,
  sample,
  watch,
} from "./helpers.js";

afterEach(clearAnimations);

describe("UIFlyToAnimator", () => {
  it("brings the center of the element to a point through its micro offset", async () => {
    const element = createElement();
    const flight = UIFlyToAnimator.flyTo(element, { x: 225, y: 125 });
    advance(0.6);
    await flight;
    expect(element.micro.x).toBeCloseTo(200);
    expect(element.micro.y).toBeCloseTo(100);
  });

  it("brings the center of the element to the center of another element", async () => {
    const layer = createLayer();
    const element = createElement(layer);
    const destination = createElement(layer, { x: 300, y: 200, width: 20, height: 20 });
    const flight = UIFlyToAnimator.flyTo(element, destination);
    advance(0.6);
    await flight;
    expect(element.micro.x).toBeCloseTo(310 - 25);
    expect(element.micro.y).toBeCloseTo(210 - 25);
  });

  it("stays at the destination once it has arrived", async () => {
    const element = createElement();
    const flight = UIFlyToAnimator.flyTo(element, { x: 125, y: 25 });
    advance(0.6);
    await flight;
    advance(2);
    expect(element.micro.x).toBeCloseTo(100);
    expect(element.micro.y).toBeCloseTo(0);
  });

  it("starts from the current micro offset", () => {
    const element = createElement();
    element.micro.x = -40;
    void UIFlyToAnimator.flyTo(element, { x: 125, y: 25 }, { arcHeight: 0, ease: "none" });
    advance(0.3);
    expect(element.micro.x).toBeCloseTo(30);
  });

  it("rises by the arc height above the straight path at its middle", () => {
    const element = createElement();
    void UIFlyToAnimator.flyTo(
      element,
      { x: 225, y: 25 },
      { arcHeight: 50, duration: 1, ease: "none" },
    );
    expect(sample(1, () => element.micro.y).maximum).toBeCloseTo(50, 1);
  });

  it("rises by 100 by default", () => {
    const element = createElement();
    void UIFlyToAnimator.flyTo(element, { x: 225, y: 25 }, { ease: "none" });
    expect(sample(0.6, () => element.micro.y).maximum).toBeCloseTo(100, 0);
  });

  it("flies in a straight line with no arc", () => {
    const element = createElement();
    void UIFlyToAnimator.flyTo(element, { x: 225, y: 25 }, { arcHeight: 0 });
    const range = sample(0.6, () => element.micro.y);
    expect(range.maximum).toBeCloseTo(0);
    expect(range.minimum).toBeCloseTo(0);
  });

  it("keeps the scale and alpha unless given", async () => {
    const element = createElement();
    element.micro.setUnifiedScale(2);
    element.color.a = 0.5;
    const flight = UIFlyToAnimator.flyTo(element, { x: 225, y: 25 });
    advance(0.6);
    await flight;
    expect(element.micro.scaleX).toBe(2);
    expect(element.color.a).toBe(0.5);
  });

  it("arrives at the given scale and alpha", async () => {
    const element = createElement();
    const flight = UIFlyToAnimator.flyTo(element, { x: 225, y: 25 }, { scaleTo: 0.25, alphaTo: 0 });
    advance(0.6);
    await flight;
    expect(element.micro.scaleX).toBeCloseTo(0.25);
    expect(element.micro.scaleY).toBeCloseTo(0.25);
    expect(element.color.a).toBeCloseTo(0);
  });

  it("flies an element without a color with an alpha given", async () => {
    const element = { micro: new UIMicro(), centerX: 0, centerY: 0 };
    const flight = UIFlyToAnimator.flyTo(element, { x: 10, y: 10 }, { alphaTo: 0 });
    advance(0.6);
    await flight;
    expect(element.micro.x).toBeCloseTo(10);
  });

  it("resolves once the duration and delay have passed", async () => {
    const element = createElement();
    const flight = watch(
      UIFlyToAnimator.flyTo(element, { x: 0, y: 0 }, { delay: 0.5, duration: 1 }),
    );
    advance(1.45);
    await flush();
    expect(flight.settled).toBe(false);
    advance(0.1);
    await flush();
    expect(flight.settled).toBe(true);
  });

  it("staggers the starts of consecutive elements", async () => {
    const elements = [
      { micro: new UIMicro(), centerX: 0, centerY: 0, color: new UIColor() },
      { micro: new UIMicro(), centerX: 0, centerY: 0, color: new UIColor() },
    ];
    const flight = watch(
      UIFlyToAnimator.flyTo(elements, { x: 100, y: 0 }, { duration: 0.5, stagger: 0.5 }),
    );
    advance(0.5);
    expect(elements[0].micro.x).toBeCloseTo(100);
    expect(elements[1].micro.x).toBe(0);
    await flush();
    expect(flight.settled).toBe(false);
    advance(0.5);
    await flush();
    expect(flight.settled).toBe(true);
    expect(elements[1].micro.x).toBeCloseTo(100);
  });

  it("staggers by 0.05 s by default", () => {
    const elements = [
      { micro: new UIMicro(), centerX: 0, centerY: 0 },
      { micro: new UIMicro(), centerX: 0, centerY: 0 },
    ];
    void UIFlyToAnimator.flyTo(elements, { x: 100, y: 0 });
    advance(0.6);
    expect(elements[0].micro.x).toBeCloseTo(100);
    expect(elements[1].micro.x).toBeLessThan(100);
    advance(0.05);
    expect(elements[1].micro.x).toBeCloseTo(100);
  });

  it("replaces a flight running on the same element, starting from where it is", async () => {
    const element = createElement();
    const first = watch(UIFlyToAnimator.flyTo(element, { x: 225, y: 25 }));
    advance(0.3);
    const second = UIFlyToAnimator.flyTo(element, { x: 25, y: 225 });
    await flush();
    expect(first.settled).toBe(true);
    advance(0.6);
    await second;
    expect(element.micro.x).toBeCloseTo(0);
    expect(element.micro.y).toBeCloseTo(200);
  });

  it("finishes on an element destroyed in flight", async () => {
    const element = createElement();
    const flight = UIFlyToAnimator.flyTo(element, { x: 225, y: 25 }, { alphaTo: 0 });
    advance(0.3);
    element.destroy();
    expect(() => advance(0.6)).not.toThrow();
    await expect(flight).resolves.toBeUndefined();
  });
});
