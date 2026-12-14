import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, type MotionStyle, motion, useReducedMotion } from "motion/react";
import { OPENING_TIMELINE as cue, PRELOADER_EXIT_SECONDS, useOpeningVisible } from "@/lib/preloader";
import { playOpeningAudio, waitForOpeningMedia } from "@/lib/opening-audio";

// Public files work on both Lovable and the standalone Netlify deployment.
const DEFENDER_FRONT_URL = "/defender-front.webp";
const OPENING_AUDIO_URL = "/performance-engine-start.mp3";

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
          transition={{ duration: t(cue.beamDuration), times: [0, 0.25, 0.8, 1], delay: t(cue.beamStart), ease }}
        />
      </div>

      {/* the lamp striking: bloom + short flare */}
      <motion.div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${x}%`, top: `${y}%`, width: "30%", aspectRatio: "1" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1] }}
        transition={{ duration: t(0.35), times: [0, 0.3, 1], delay: t(cue.headlights), ease }}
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
  const [run, setRun] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const carRef = useRef<HTMLImageElement>(null);
  const logoRef = useRef<HTMLImageElement>(null);
  const stopAudio = useRef<(() => void) | null>(null);
  const begin = useCallback(() => {
    stopAudio.current?.();
    setBlocked(false);
    setSoundOn(true);
    if (audioRef.current) {
      stopAudio.current = playOpeningAudio(audioRef.current, () => {
        setBlocked(true);
        setSoundOn(false);
      });
    }
    setRun((value) => value + 1);
    onReady();
  }, [onReady]);
  useEffect(() => {
    let active = true;
    const audio = audioRef.current;
    const car = carRef.current;
    const logo = logoRef.current;
    if (audio && car && logo) {
      void waitForOpeningMedia([car, logo], audio).then(() => {
        if (active) begin();
      });
    }
    return () => { active = false; stopAudio.current?.(); };
  }, [begin]);
  useEffect(() => {
    if (!visible) stopAudio.current?.();
  }, [visible]);
  const t = (d: number) => (rm ? 0 : d);

  return (
    <>
      <audio ref={audioRef} src={OPENING_AUDIO_URL} preload="auto" />
      <img ref={carRef} src={DEFENDER_FRONT_URL} alt="" className="hidden" fetchPriority="high" />
      <img ref={logoRef} src="/logo-transparent.png" alt="" className="hidden" />
    <AnimatePresence>
      {visible && (
        <motion.div role="status" aria-label="Loading Shamran Motors" data-opening-run={run} className="fixed inset-0 z-50 overflow-hidden" initial={false} exit={{ opacity: 1 }} transition={{ duration: t(PRELOADER_EXIT_SECONDS) }}>
          {/* split doors */}
          {(["left", "right"] as const).map((side) => (
            <motion.div
              key={side}
              aria-hidden="true"
              className={`absolute inset-y-0 w-1/2 bg-ink ${side === "left" ? "left-0" : "right-0"}`}
              initial={false}
              exit={{ x: side === "left" ? "-100%" : "100%" }}
              transition={{ duration: t(PRELOADER_EXIT_SECONDS), ease }}
            />
          ))}

          {run > 0 && <motion.div key={run} className="absolute inset-0" style={{ "--front-size": "min(1000px, max(92vw, 70svh))" } as MotionStyle} initial={false} exit={{ opacity: 0 }} transition={{ duration: t(cue.contentFade) }}>
            {/* logo, washed into view by the lamps */}
            <div className="absolute inset-x-0 top-[22%] z-10 flex -translate-y-1/2 items-center justify-center">
              <motion.div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 h-[170%] w-[150%] -translate-x-1/2 -translate-y-1/2 rounded-[50%]"
                style={{ background: `radial-gradient(ellipse at 50% 50%, ${light(13)} 0%, ${light(4)} 50%, transparent 75%)`, filter: "blur(40px)" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 0.8] }}
                transition={{ duration: t(cue.logoDuration), times: [0, 0.6, 1], delay: t(cue.logoStart), ease }}
              />
              <motion.img
                src="/logo-transparent.png"
                alt="Shamran Motors"
                width={757}
                height={392}
                className="relative h-auto w-56 max-w-[calc(100vw-4rem)] object-contain sm:w-72"
                initial={{ opacity: 0, filter: "brightness(0.7)" }}
                animate={{ opacity: 1, filter: "brightness(1.25) contrast(1.05)" }}
                transition={{ duration: t(cue.logoDuration), delay: t(cue.logoStart), ease: "easeOut" }}
              />
            </div>

            {/* the front end, sized so it always fills the lower screen */}
            <div className="absolute left-1/2 -translate-x-1/2" style={{ width: "var(--front-size)", top: "calc(66svh - var(--front-size) * 0.375)" }}>
              <motion.img
                src={DEFENDER_FRONT_URL}
                fetchPriority="high"
                alt=""
                aria-hidden="true"
                width={1150}
                height={1150}
                className="block w-full"
                initial={{ opacity: 0, filter: "brightness(0.3)" }}
                animate={{ opacity: 1, filter: ["brightness(0.3)", "brightness(1.08)", "brightness(1)"] }}
                transition={{ duration: t(0.55), times: [0, 0.45, 1], delay: t(cue.headlights), ease }}
              />
              {/* blend the roofline into the black */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[22%]" style={{ background: "linear-gradient(to bottom, var(--color-ink), transparent)" }} />
              {LAMPS.map((lamp) => (
                <LampFlare key={lamp.dir} lamp={lamp} t={t} />
              ))}
            </div>
          </motion.div>}
          {run > 0 && <div className="absolute bottom-5 right-5 z-20">
            {blocked ? <button type="button" className="border border-ink-foreground/30 bg-ink/80 px-4 py-2 text-xs tracking-wider text-ink-foreground" onClick={begin}>Replay with sound</button>
              : soundOn && <button type="button" className="border border-ink-foreground/30 bg-ink/80 px-4 py-2 text-xs tracking-wider text-ink-foreground" onClick={() => { stopAudio.current?.(); setSoundOn(false); }}>Mute opening sound</button>}
          </div>}
        </motion.div>
      )}
    </AnimatePresence>
    </>
  );
}
