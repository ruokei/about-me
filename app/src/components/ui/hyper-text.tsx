import { motion, type Variants } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useMotionEnabled } from "@/lib/motion-preference";

interface HyperTextProps {
  text: string;
  duration?: number;
  framerProps?: Variants;
  className?: string;
  animateOnLoad?: boolean;
}

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const defaultVariants: Variants = {
  initial: { opacity: 0, y: -10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 3 },
};

export function HyperText({
  text,
  duration = 700,
  framerProps = defaultVariants,
  className,
  animateOnLoad = true,
}: HyperTextProps) {
  const [displayText, setDisplayText] = useState(text);
  const root = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const reducedMotion = !useMotionEnabled();

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setDisplayText(text);
  }, [text]);

  const scramble = useCallback(() => {
    if (reducedMotion) return;
    if (timer.current) clearInterval(timer.current);
    const letters = [...text];
    const started = performance.now();
    timer.current = setInterval(() => {
      const progress = Math.min((performance.now() - started) / duration, 1);
      const settled = Math.floor(progress * letters.length);
      setDisplayText(letters.map((letter, index) => {
        if (index < settled || !/[A-Za-z]/.test(letter)) return letter;
        return alphabet[Math.floor(Math.random() * alphabet.length)];
      }).join(""));
      if (progress === 1) stop();
    }, 32);
  }, [duration, reducedMotion, stop, text]);

  useEffect(() => {
    const touchScreen = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    if ((!animateOnLoad && !touchScreen) || reducedMotion || !root.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        scramble();
        observer.disconnect();
      }
    }, { threshold: touchScreen ? 0.25 : 0.7 });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [animateOnLoad, reducedMotion, scramble]);

  useEffect(() => {
    if (reducedMotion) stop();
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [reducedMotion, stop]);

  return (
    <span
      ref={root}
      className={cn("hyper-text", className)}
      onMouseEnter={() => {
        if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) scramble();
      }}
    >
      <span className="hyper-glyphs" aria-hidden="true">
        {text.split(" ").map((word, wordIndex) => {
          const offset = text.split(" ").slice(0, wordIndex).reduce((length, part) => length + part.length + 1, 0);
          return (
            <span className="hyper-token" key={wordIndex}>
              {wordIndex > 0 && " "}
              <span className="hyper-word">
                {[...word].map((letter, letterIndex) => (
                  <span className="hyper-letter" key={letterIndex}>
                    <span className="hyper-letter-measure">{letter}</span>
                    <motion.span
                      className="hyper-letter-visible"
                      variants={framerProps}
                      initial={reducedMotion ? false : "initial"}
                      animate="animate"
                    >
                      {displayText[offset + letterIndex]}
                    </motion.span>
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
