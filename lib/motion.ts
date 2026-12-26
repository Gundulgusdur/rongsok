/**
 * Preset motion (tiru pola abel-portfolio, modifikasi: easing snap keras
 * ala neo-brutalis, bukan spring Apple). Dipakai island client framer-motion.
 */
import type { Transition, Variants } from "framer-motion";

/** Easing "snap" — cepat keluar, mendarat tegas. */
export const SNAP: Transition = {
  type: "tween",
  ease: [0.22, 1, 0.36, 1],
  duration: 0.45,
};

export const SNAP_SOFT: Transition = {
  type: "tween",
  ease: [0.22, 1, 0.36, 1],
  duration: 0.65,
};

/** Reveal naik + fade, untuk section/kartu. */
export const REVEAL_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: SNAP_SOFT },
};

/** Container stagger untuk grup kartu. */
export const STAGGER_VARIANTS: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

export const STAGGER_CHILD: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: SNAP_SOFT },
};

/** Tekan fisik (press) — khas neo-brutalis. */
export const PRESS_TRANSITION: Transition = {
  type: "tween",
  ease: "easeOut",
  duration: 0.08,
};
