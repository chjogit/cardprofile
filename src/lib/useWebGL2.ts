"use client";

import { useSyncExternalStore } from "react";

// Liquid Glass의 Switch·RangeSlider(controls/)는 WebGL2 캔버스로만 그려져서,
// WebGL2가 없는 브라우저에서는 보이지 않는다. 그때는 우리 쪽 평범한 컨트롤을 대신 보여준다.
let cached: boolean | undefined;
function supported() {
  if (cached === undefined) {
    try {
      cached = !!document.createElement("canvas").getContext("webgl2");
    } catch {
      cached = false;
    }
  }
  return cached;
}
const noop = () => () => {};

export function useWebGL2() {
  return useSyncExternalStore(noop, supported, () => true);
}
