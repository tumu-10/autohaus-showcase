import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PRELOADER_EXIT_SECONDS, useOpeningVisible } from "@/lib/preloader";
import defenderFront from "@/assets/defender-front.webp.asset.json";

const ease = [0.65, 0, 0.35, 1] as const;

/** Headlight cores measured on /defender-front.webp, as a share of the image box. */
const LAMPS = [
  { dir: -1, x: 23.7, y: 37.5 },
  { dir: 1, x: 76.3, y: 37.5 },
] as const;

/** Brand-safe light tint: white from the ink-foreground token, never a hardcoded colour. */
const light = (pct: number) => `color-mix(in oklab, var(--color-ink-foreground) ${pct}%, transparent)`;

/** Bloom, a short anamorphic streak and a soft haze pinned to one headlight in the photo. */
function LampFlare({ lamp, t }: { lamp: (typeof LAMPS)[number]; t: (d: number) => number }) {
  const { dir, x, y } = lamp;
  return (
    <>
      {/* haze drifting out of the lamp */}
      <div className="absolute h-[110vh] w-[80vw] -translate-x-1/2 -translate-y-full" style={{ left: `${x}%`, top: `${y}%` }}>
        <motion.div
          className="h-full w-full origin-bottom"
          style={{
            background: `conic-gradient(from -34deg at 50% 100%, transparent 0deg, ${light(13)} 30deg, transparent 68deg)`,
            filter: "blur(20px)",
          }}
          initial={{ opacity: 0, rotate: dir * 24 }}
          animate={{ opacity: [0, 0.9, 0.9, 0.4], rotate: [dir * 24, dir * 18, dir * 2, dir * 6] }}
          transition={{ duration: t(2.2), times: [0, 0.25, 0.8, 1], delay: t(0.45), ease }}
        />
      </div>

      {/* the lamp striking: bloom + short flare */}
      <motion.div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${x}%`, top: `${y}%`, width: "30%", aspectRatio: "1" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0.4, 1, 1] }}
        transition={{ duration: t(0.8), times: [0, 0.25, 0.42, 0.58, 1], delay: t(0.2), ease }}
      >
        <div
          className="h-full w-full rounded-full"
          style={{ background: `radial-gradient(circle, ${light(80)} 0%, ${light(26)} 34%, transparent 70%)`, filter: "blur(10px)" }}
        />
        <div
          className="absolute left-1/2 top-1/2 h-[7%] w-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: `linear-gradient(90deg, transparent, ${light(65)} 45%, ${light(65)} 55%, transparent)`, filter: "blur(4px)" }}
        />
      </motion.div>
    </>
  );
}

/** Headlight reveal: the Defender's lamps strike in the dark, their light washes over the logo, then the screen splits open. */
export function Preloader({ onReady }: { onReady: () => void }) {
  const visible = useOpeningVisible();
  const rm = Boolean(useReducedMotion());
  useEffect(() => onReady(), [onReady]);
  const t = (d: number) => (rm ? 0 : d);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div role="status" aria-label="Loading Shamran Motors" className="fixed inset-0 z-50 overflow-hidden" initial={false} exit={{ opacity: 1 }} transition={{ duration: t(PRELOADER_EXIT_SECONDS + 0.4) }}>
          {/* split doors */}
          {(["left", "right"] as const).map((side) => (
            <motion.div
              key={side}
              aria-hidden="true"
              className={`absolute inset-y-0 w-1/2 bg-ink ${side === "left" ? "left-0" : "right-0"}`}
              initial={false}
              exit={{ x: side === "left" ? "-100%" : "100%" }}
              transition={{ duration: t(0.9), ease }}
            />
          ))}

          <motion.div className="absolute inset-0 flex flex-col items-center justify-end" initial={false} exit={{ opacity: 0 }} transition={{ duration: t(0.35) }}>
            {/* logo, washed into view by the lamps */}
            <div className="relative flex w-full flex-1 items-center justify-center pb-[6vh]">
              <motion.div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 h-[170%] w-[150%] -translate-x-1/2 -translate-y-1/2 rounded-[50%]"
                style={{ background: `radial-gradient(ellipse at 50% 50%, ${light(13)} 0%, ${light(4)} 50%, transparent 75%)`, filter: "blur(40px)" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0.8] }}
                transition={{ duration: t(1.6), times: [0, 0.6, 1], delay: t(0.9), ease }}
              />
              <motion.img
                src="/logo-transparent.png"
                alt="Shamran Motors"
                width={757}
                height={392}
                className="relative h-auto w-56 max-w-[calc(100vw-4rem)] object-contain sm:w-72"
                initial={{ opacity: 0, filter: "brightness(0.7)" }}
                animate={{ opacity: 1, filter: "brightness(1.25) contrast(1.05)" }}
                transition={{ duration: t(1), delay: t(0.95), ease: "easeOut" }}
              />
            </div>

            {/* the front end, sized so it always fills the lower screen */}
            <div className="relative w-full" style={{ width: "min(1150px, max(100%, 78vh))" }}>
              <motion.img
                src={defenderFront.url}
                fetchPriority="high"
                alt=""
                aria-hidden="true"
                width={1150}
                height={1150}
                className="block w-full"
                initial={{ opacity: 0, filter: "brightness(0.3)" }}
                animate={{ opacity: 1, filter: ["brightness(0.3)", "brightness(1.18)", "brightness(0.62)", "brightness(1.06)", "brightness(1)"] }}
                transition={{ duration: t(1.05), times: [0, 0.28, 0.44, 0.64, 1], delay: t(0.15), ease }}
              />
              {/* blend the roofline into the black */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[22%]" style={{ background: "linear-gradient(to bottom, var(--color-ink), transparent)" }} />
              {LAMPS.map((lamp) => (
                <LampFlare key={lamp.dir} lamp={lamp} t={t} />
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
