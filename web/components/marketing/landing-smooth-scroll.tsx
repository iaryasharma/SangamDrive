"use client";

import type { ReactNode } from "react";
import { ReactLenis } from "lenis/react";

type Props = {
  children: ReactNode;
};

/**
 * Smooth scrolling for the marketing landing page.
 */
export function LandingSmoothScroll({ children }: Props) {
  return (
    <ReactLenis
      root
      options={{
        autoRaf: true,
        lerp: 0.09,
        duration: 1.15,
        smoothWheel: true,
        anchors: true,
        prevent: (node) =>
          node?.closest?.("[data-lenis-prevent]") != null,
      }}
    >
      {children}
    </ReactLenis>
  );
}
