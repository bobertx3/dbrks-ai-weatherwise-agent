/**
 * Walkthrough as a product-tour overlay: dims the page, spotlights the element
 * being discussed, and shows one short point beside it. Opens the demo-bar
 * modals and the assistant drawer as it goes. Next/Back (or → ←), Esc or
 * "End tour" to dismiss. The page stays clickable underneath.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { CHAPTER, TOUR, type TourModal } from "../tour";

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 8;
const POP_W = 340;
const FALLBACK_MS = 12000;

const q = (id: string) => document.querySelector<HTMLElement>(`[data-tour="${id}"]`);

export default function Walkthrough({
  open,
  onClose: close,
  modal,
  setModal,
  setAssist,
}: {
  open: boolean;
  onClose: () => void;
  /** The demo-bar modal currently open, if any. */
  modal: string | null;
  setModal: (m: TourModal | null) => void;
  /** Open the assistant drawer on a tab, or close it (null). */
  setAssist: (tab: "agent" | "genie" | null) => void;
}) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [popH, setPopH] = useState(180);
  const step = TOUR[Math.min(i, TOUR.length - 1)];
  // Hide while the presenter has some other modal open; show on the tour's own modals.
  const visible = open && (!modal || modal === step.modal);

  useEffect(() => {
    if (open) setI(0);
  }, [open]);

  // Open the step's modal and drawer; close the ones the tour opened once it moves past them.
  const fx = useRef({ setModal, setAssist });
  fx.current = { setModal, setAssist };
  const tourModal = useRef<TourModal | null>(null);
  const tourAssist = useRef(false);
  useEffect(() => {
    if (!open) return;
    if (step.modal) {
      tourModal.current = step.modal;
      fx.current.setModal(step.modal);
    } else if (tourModal.current) {
      tourModal.current = null;
      fx.current.setModal(null);
    }
    if (step.assist) {
      tourAssist.current = true;
      fx.current.setAssist(step.assist);
    } else if (tourAssist.current) {
      tourAssist.current = false;
      fx.current.setAssist(null);
    }
  }, [open, step]);

  const onClose = useCallback(() => {
    if (tourModal.current) fx.current.setModal(null);
    if (tourAssist.current) fx.current.setAssist(null);
    tourModal.current = null;
    tourAssist.current = false;
    close();
  }, [close]);

  // Find the target (it may appear later, e.g. Genie's answer) and track its box every frame.
  useLayoutEffect(() => {
    if (!visible) return;
    let scrolled = false;
    let raf = 0;
    const started = performance.now();
    const tick = () => {
      let el = q(step.target);
      if (!el && step.fallback && performance.now() - started > FALLBACK_MS) el = q(step.fallback);
      if (el && el.getClientRects().length) {
        if (!scrolled && !step.modal && !step.assist) {
          el.scrollIntoView({ block: "center", behavior: "smooth" });
          scrolled = true;
        }
        const r = el.getBoundingClientRect();
        setBox((b) =>
          b && b.top === r.top && b.left === r.left && b.width === r.width && b.height === r.height
            ? b
            : { top: r.top, left: r.left, width: r.width, height: r.height },
        );
      } else {
        setBox(null);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visible, step]);

  useLayoutEffect(() => {
    const h = popRef.current?.offsetHeight;
    if (h) setPopH(h);
  }, [visible, i, box]);

  const next = useCallback(() => {
    if (step.clickOnNext) q(step.clickOnNext)?.click();
    if (i < TOUR.length - 1) setI(i + 1);
    else onClose();
  }, [i, step, onClose]);
  const back = useCallback(() => setI((n) => Math.max(0, n - 1)), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select")) return;
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && box) next();
      else if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, box, next, back, onClose]);

  if (!visible) return null;

  // Popover placement: docked, left of the target, below it, above it, or centered.
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const clampTop = (t: number) => Math.min(Math.max(12, t), vh - popH - 12);
  let pop: CSSProperties;
  if (step.dock) {
    pop = { top: step.dock === "bottom" ? vh - popH - 12 : 12, left: vw - POP_W - 12 };
  } else if (box && step.side === "left" && box.left - PAD - 14 - POP_W > 12) {
    pop = { top: clampTop(box.top + Math.min(box.height / 2, 160) - popH / 2), left: box.left - PAD - 14 - POP_W };
  } else if (box) {
    const below = box.top + box.height + PAD + 14;
    const left = Math.min(Math.max(12, box.left + box.width / 2 - POP_W / 2), vw - POP_W - 12);
    pop = below + popH + 12 < vh ? { top: below, left } : { top: clampTop(box.top - PAD - 14 - popH), left };
  } else {
    pop = { top: vh / 2 - 90, left: vw / 2 - POP_W / 2 };
  }

  return (
    <>
      {box ? (
        <div
          className="tour-spot"
          style={{ top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 }}
        />
      ) : (
        <div className="tour-dim" />
      )}

      <div ref={popRef} role="dialog" aria-label="Walkthrough" className="tour-pop" data-keep-assist style={{ ...pop, width: POP_W }}>
        <div className="tour-top">
          <span className="tour-count">
            {i + 1} / {TOUR.length}
          </span>
          <button type="button" className="tour-end" onClick={onClose}>
            End tour ✕
          </button>
        </div>
        <div className="tour-chapter">{CHAPTER[step.chapter]}</div>
        <div className="tour-title">{step.title}</div>
        <p className="tour-line">{box ? step.line : step.waiting ?? "Loading…"}</p>
        <div className="tour-nav">
          <button type="button" className="tour-back" onClick={back} disabled={i === 0}>
            ‹ Back
          </button>
          <button type="button" className="tour-next" onClick={next} disabled={!box}>
            {i === TOUR.length - 1 ? "Finish" : step.nextLabel ?? "Next ›"}
          </button>
        </div>
      </div>
    </>
  );
}
