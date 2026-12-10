import type { EmblaCarouselType } from "embla-carousel";

export function observeTeamAutoScroll(
  carousel: EmblaCarouselType,
  memberCount: number,
  onOverflow: (overflow: boolean) => void,
) {
  const root = carousel.rootNode();
  const autoScroll = carousel.plugins().autoScroll;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = typeof IntersectionObserver === "undefined";
  let hovering = Boolean(root.querySelector("[data-team-card]:hover"));
  let dragging = false;
  let disposed = false;
  const sync = () => {
    if (disposed) return;
    const slides = carousel.slideNodes();
    const gap = Number.parseFloat(window.getComputedStyle(carousel.containerNode()).columnGap) || 0;
    const width = slides.slice(0, memberCount).reduce((sum, slide) => sum + slide.getBoundingClientRect().width, 0)
      + Math.max(0, memberCount - 1) * gap;
    const overflow = memberCount > 0 && width > root.clientWidth + 1;
    onOverflow(overflow);
    const copiesReady = slides.length >= memberCount * 2;
    const canPlay = overflow && copiesReady && visible && !document.hidden &&
      !hovering && !dragging && !reducedMotion.matches &&
      !root.matches(":focus-visible") && !root.querySelector(":focus-visible");
    if (canPlay) autoScroll?.play();
    else autoScroll?.stop();
  };
  const hover = (event: Event) => {
    const pointer = event as PointerEvent;
    if (pointer.pointerType !== "mouse") return;
    const target = pointer.type === "pointerout" ? pointer.relatedTarget : pointer.target;
    const card = (target as Element | null)?.closest?.("[data-team-card]");
    hovering = Boolean(card && root.contains(card));
    sync();
  };
  const leave = () => { hovering = false; sync(); };
  const down = () => { dragging = true; sync(); };
  const up = () => { dragging = false; };
  const listeners: Array<() => void> = [];
  const listen = (target: EventTarget, name: string, handler: EventListener) => {
    target.addEventListener(name, handler);
    listeners.push(() => target.removeEventListener(name, handler));
  };
  listen(root, "pointerover", hover);
  listen(root, "pointerout", hover);
  listen(root, "pointerleave", leave);
  listen(root, "focusin", sync);
  listen(root, "focusout", () => queueMicrotask(sync));
  listen(document, "visibilitychange", sync);
  listen(window, "resize", sync);
  reducedMotion.addEventListener("change", sync);
  const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(sync);
  resize?.observe(root);
  const intersection = typeof IntersectionObserver === "undefined" ? null
    : new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? false; sync(); }, {threshold: 0.05});
  intersection?.observe(root);
  carousel.on("reInit", sync).on("pointerDown", down).on("pointerUp", up).on("settle", sync);
  sync();
  return () => {
    disposed = true;
    autoScroll?.stop();
    listeners.forEach(remove => remove());
    reducedMotion.removeEventListener("change", sync);
    resize?.disconnect();
    intersection?.disconnect();
    carousel.off("reInit", sync).off("pointerDown", down).off("pointerUp", up).off("settle", sync);
  };
}
