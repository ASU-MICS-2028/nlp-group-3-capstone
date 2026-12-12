// Tests the real bridge script that the gateway puts into previews (server/static/mesora-bridge.js).
import { beforeAll, describe, expect, it } from "vitest";
import { pageBoxToViewport } from "./bridge";

interface BridgeApi {
  idsInBox: (elements: { id: string; left: number; top: number; width: number; height: number }[],
    box: { left: number; top: number; width: number; height: number }) => string[];
  viewportBoxToPage: (box: Box, view: View) => Box;
  pageBoxToViewport: (box: Box, view: View) => Box;
  clampBox: (box: Box) => Box;
  pageOf: (id: string) => string;
}
interface Box { x: number; y: number; width: number; height: number }
interface View { scrollX: number; scrollY: number; pageWidth: number; pageHeight: number; viewWidth: number; viewHeight: number }

let bridge: BridgeApi;

beforeAll(async () => {
  // The script has no exports: it puts MesoraBridge on the global object (no window in tests).
  await import("../../server/static/mesora-bridge.js");
  bridge = (globalThis as unknown as { MesoraBridge: BridgeApi }).MesoraBridge;
});

// The sample booking page, roughly: a header across the top, a form, and the submit button.
const header = { id: "book.header.1", left: 0, top: 0, width: 400, height: 60 };
const title = { id: "book.form-title.1", left: 20, top: 90, width: 200, height: 40 };
const submit = { id: "book.submit-button.1", left: 20, top: 500, width: 360, height: 48 };
const elements = [header, title, submit];

describe("idsInBox", () => {
  it("finds the button a circle is drawn around", () => {
    const circle = { left: 10, top: 490, width: 380, height: 70 };
    expect(bridge.idsInBox(elements, circle)).toEqual(["book.submit-button.1"]);
  });

  it("skips elements less than half inside", () => {
    // Covers only the left quarter of the header.
    const box = { left: 0, top: 0, width: 100, height: 60 };
    expect(bridge.idsInBox(elements, box)).toEqual([]);
  });

  it("finds every element half inside a big box", () => {
    const box = { left: 0, top: 0, width: 400, height: 140 };
    expect(bridge.idsInBox(elements, box)).toEqual(["book.header.1", "book.form-title.1"]);
  });

  it("lists an id once even if it appears twice", () => {
    const box = { left: 0, top: 0, width: 400, height: 60 };
    expect(bridge.idsInBox([header, header], box)).toEqual(["book.header.1"]);
  });

  it("ignores elements with no size", () => {
    const hidden = { id: "book.hidden.1", left: 10, top: 10, width: 0, height: 0 };
    expect(bridge.idsInBox([hidden], { left: 0, top: 0, width: 100, height: 100 })).toEqual([]);
  });
});

describe("boxes between the visible part and the whole page", () => {
  // A 400 x 800 window scrolled 600 px down a 400 x 2000 page.
  const view = { scrollX: 0, scrollY: 600, pageWidth: 400, pageHeight: 2000, viewWidth: 400, viewHeight: 800 };

  it("turns a box on screen into fractions of the page", () => {
    const onScreen = { x: 0.25, y: 0.5, width: 0.5, height: 0.1 };
    const onPage = bridge.viewportBoxToPage(onScreen, view);
    expect(onPage.x).toBeCloseTo(0.25);
    expect(onPage.y).toBeCloseTo((600 + 400) / 2000);
    expect(onPage.width).toBeCloseTo(0.5);
    expect(onPage.height).toBeCloseTo(80 / 2000);
  });

  it("goes back to the same place on screen (workspace and bridge agree)", () => {
    const onScreen = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 };
    const onPage = bridge.viewportBoxToPage(onScreen, view);
    const back = pageBoxToViewport(onPage, view);
    expect(back.x).toBeCloseTo(0.1);
    expect(back.y).toBeCloseTo(0.2);
    expect(back.width).toBeCloseTo(0.3);
    expect(back.height).toBeCloseTo(0.4);
  });

  it("keeps a box inside the page", () => {
    const clamped = bridge.clampBox({ x: 0.9, y: -0.1, width: 0.5, height: 0.2 });
    expect(clamped.x + clamped.width).toBeLessThanOrEqual(1);
    expect(clamped.y).toBe(0);
  });
});

describe("pageOf", () => {
  it("reads the page from an element id", () => {
    expect(bridge.pageOf("book.submit-button.1")).toBe("book");
  });
});
