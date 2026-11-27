// Dipakai GSAP, yang tidak membaca MotionConfig dari Framer Motion.
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
