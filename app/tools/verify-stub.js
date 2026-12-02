// Stubs for jsdom: no canvas, no IntersectionObserver, no layout.
(function () {
  const noop = () => {};
  const ctx = new Proxy(
    {
      canvas: null,
      getImageData: () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 }),
      createImageData: () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 }),
      measureText: () => ({ width: 10 }),
      setTransform: noop,
      getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      createPattern: () => null,
    },
    { get: (t, k) => (k in t ? t[k] : typeof k === "string" ? noop : undefined), set: noop },
  );
  HTMLCanvasElement.prototype.getContext = function () {
    ctx.canvas = this;
    return ctx;
  };
  HTMLCanvasElement.prototype.toDataURL = () => "data:image/png;base64,";
  if (!window.ResizeObserver) {
    window.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (!window.matchMedia) {
    window.matchMedia = () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    });
  }
  if (!window.IntersectionObserver) {
    window.IntersectionObserver = class {
      constructor(cb) {
        this.cb = cb;
      }
      observe(el) {
        this.cb([{ isIntersecting: true, target: el }], this);
      }
      unobserve() {}
      disconnect() {}
    };
  }
  window.scrollTo = () => {};
  window.HTMLElement.prototype.scrollIntoView = () => {};
})();
