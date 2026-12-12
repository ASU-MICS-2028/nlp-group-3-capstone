// Mesora bridge (WP1). The gateway adds this script to every HTML page it serves under /p/.
//
// The preview runs in a sandboxed iframe, so the workspace can't look inside it. Instead it asks
// this script, by postMessage, and the script answers:
//
//   workspace -> preview   {type: "mesora:hello"}                          start talking
//                          {type: "mesora:select", requestId, box}         which elements are in this box?
//                          {type: "mesora:pin", requestId, point}          which element is at this point?
//   preview -> workspace   {type: "mesora:selected", requestId, elementIds, box, page}
//                          {type: "mesora:viewport", view}                 sent on hello, scroll and resize
//
// Boxes and points the workspace sends are fractions (0 to 1) of the visible part of the preview.
// Boxes the bridge sends back are fractions of the whole page, as the Box contract says.
// Only messages from the parent window are answered, and only with the types above.
(function (root) {
  "use strict";

  // An element counts as "in the box" when at least this share of its area is inside it.
  var MIN_SHARE_INSIDE = 0.5;

  // Turn a box in fractions of the visible area into fractions of the whole page.
  // view: {scrollX, scrollY, pageWidth, pageHeight, viewWidth, viewHeight} in pixels.
  function viewportBoxToPage(box, view) {
    var left = view.scrollX + box.x * view.viewWidth;
    var top = view.scrollY + box.y * view.viewHeight;
    var width = box.width * view.viewWidth;
    var height = box.height * view.viewHeight;
    return clampBox({
      x: left / view.pageWidth,
      y: top / view.pageHeight,
      width: width / view.pageWidth,
      height: height / view.pageHeight
    });
  }

  // Turn a box in fractions of the whole page into fractions of the visible area (to draw it).
  function pageBoxToViewport(box, view) {
    return {
      x: (box.x * view.pageWidth - view.scrollX) / view.viewWidth,
      y: (box.y * view.pageHeight - view.scrollY) / view.viewHeight,
      width: (box.width * view.pageWidth) / view.viewWidth,
      height: (box.height * view.pageHeight) / view.viewHeight
    };
  }

  // Keep a box inside the page: 0 to 1, and x + width and y + height at most 1.
  function clampBox(box) {
    var x = Math.min(Math.max(box.x, 0), 1);
    var y = Math.min(Math.max(box.y, 0), 1);
    var width = Math.min(Math.max(box.width, 0.0001), 1 - x);
    var height = Math.min(Math.max(box.height, 0.0001), 1 - y);
    if (width <= 0) {
      width = 0.0001;
      x = 1 - width;
    }
    if (height <= 0) {
      height = 0.0001;
      y = 1 - height;
    }
    return { x: x, y: y, width: width, height: height };
  }

  // Which elements are in a box. elements: [{id, left, top, width, height}], box: {left, top, width, height},
  // all in the same pixels. An element is in if at least half of its area is inside the box.
  // Returns each id once, in the order given.
  function idsInBox(elements, box) {
    var ids = [];
    for (var i = 0; i < elements.length; i++) {
      var el = elements[i];
      var area = el.width * el.height;
      if (area <= 0) {
        continue;
      }
      var overlapWidth = Math.min(el.left + el.width, box.left + box.width) - Math.max(el.left, box.left);
      var overlapHeight = Math.min(el.top + el.height, box.top + box.height) - Math.max(el.top, box.top);
      if (overlapWidth <= 0 || overlapHeight <= 0) {
        continue;
      }
      var share = (overlapWidth * overlapHeight) / area;
      if (share >= MIN_SHARE_INSIDE && ids.indexOf(el.id) === -1) {
        ids.push(el.id);
      }
    }
    return ids;
  }

  // The page an element id belongs to: "book.submit-button.1" -> "book".
  function pageOf(id) {
    return id.split(".")[0];
  }

  var api = {
    viewportBoxToPage: viewportBoxToPage,
    pageBoxToViewport: pageBoxToViewport,
    clampBox: clampBox,
    idsInBox: idsInBox,
    pageOf: pageOf
  };
  root.MesoraBridge = api;

  // Below runs only inside a preview iframe (not in tests, and not when a page is opened on its own).
  if (typeof window === "undefined" || window.parent === window) {
    return;
  }

  var parentOrigin = null; // learned from the workspace's first message

  function currentView() {
    var doc = document.documentElement;
    return {
      scrollX: window.scrollX,
      scrollY: window.scrollY,
      pageWidth: Math.max(doc.scrollWidth, window.innerWidth),
      pageHeight: Math.max(doc.scrollHeight, window.innerHeight),
      viewWidth: window.innerWidth,
      viewHeight: window.innerHeight
    };
  }

  // Every marked element on the page, with its position in viewport pixels.
  function measureElements() {
    var found = document.querySelectorAll("[data-mesora-id]");
    var elements = [];
    for (var i = 0; i < found.length; i++) {
      var rect = found[i].getBoundingClientRect();
      elements.push({
        id: found[i].getAttribute("data-mesora-id"),
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height
      });
    }
    return elements;
  }

  // The marked element at a point in viewport pixels, or null.
  function idAt(x, y) {
    var hit = document.elementFromPoint(x, y);
    if (!hit) {
      return null;
    }
    var marked = hit.closest("[data-mesora-id]");
    if (!marked) {
      return null;
    }
    return marked.getAttribute("data-mesora-id");
  }

  // The page this document shows, from its first element id ("" if it has none).
  function thisPage() {
    var first = document.querySelector("[data-mesora-id]");
    if (!first) {
      return "";
    }
    return pageOf(first.getAttribute("data-mesora-id"));
  }

  function send(message) {
    if (parentOrigin === null) {
      return;
    }
    window.parent.postMessage(message, parentOrigin);
  }

  function sendView() {
    send({ type: "mesora:viewport", view: currentView() });
  }

  function isFraction(n) {
    return typeof n === "number" && n >= 0 && n <= 1;
  }

  function handleSelect(data) {
    var box = data.box;
    if (!box || !isFraction(box.x) || !isFraction(box.y) || !isFraction(box.width) || !isFraction(box.height)) {
      return;
    }
    var view = currentView();
    var boxPx = {
      left: box.x * view.viewWidth,
      top: box.y * view.viewHeight,
      width: box.width * view.viewWidth,
      height: box.height * view.viewHeight
    };
    var ids = idsInBox(measureElements(), boxPx);
    // Nothing is half inside: take the element under the middle of the box.
    if (ids.length === 0) {
      var middle = idAt(boxPx.left + boxPx.width / 2, boxPx.top + boxPx.height / 2);
      if (middle) {
        ids.push(middle);
      }
    }
    send({
      type: "mesora:selected",
      requestId: data.requestId,
      elementIds: ids,
      box: viewportBoxToPage(box, view),
      page: thisPage()
    });
  }

  function handlePin(data) {
    var point = data.point;
    if (!point || !isFraction(point.x) || !isFraction(point.y)) {
      return;
    }
    var view = currentView();
    var x = point.x * view.viewWidth;
    var y = point.y * view.viewHeight;
    var ids = [];
    var id = idAt(x, y);
    if (id) {
      ids.push(id);
    }
    // A small box around the point, so the pin can be drawn and still means something without an id.
    var size = 0.02;
    var around = { x: Math.max(point.x - size / 2, 0), y: Math.max(point.y - size / 2, 0), width: size, height: size };
    send({
      type: "mesora:selected",
      requestId: data.requestId,
      elementIds: ids,
      box: viewportBoxToPage(around, view),
      page: thisPage()
    });
  }

  window.addEventListener("message", function (event) {
    // Only the workspace that holds this preview may ask, and only these questions.
    if (event.source !== window.parent) {
      return;
    }
    var data = event.data;
    if (!data || typeof data.type !== "string") {
      return;
    }
    parentOrigin = event.origin;
    if (data.type === "mesora:hello") {
      sendView();
    } else if (data.type === "mesora:select") {
      handleSelect(data);
    } else if (data.type === "mesora:pin") {
      handlePin(data);
    }
  });

  window.addEventListener("scroll", sendView, { passive: true });
  window.addEventListener("resize", sendView);
})(typeof window !== "undefined" ? window : globalThis);
