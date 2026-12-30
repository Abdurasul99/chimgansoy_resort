"use client";

import { useRef } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";
import { useProgress } from "./use-progress";

function Word({ w, p, range }: { w: string; p: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(p, range, [0.16, 1]);
  return (
    <motion.span className="sc-mword" style={{ opacity }}>
      {w}{" "}
    </motion.span>
  );
}

/** Рассказ о месте: слова загораются по мере прокрутки. */
export function Manifest({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const p = useProgress(ref, ["start 0.88", "end 0.5"]);
  const words = text.split(" ");
  return (
    <div className="sc-manifest-wrap" ref={ref}>
      <p className="sc-manifest">
        <span className="sr-only">{text}</span>
        <span aria-hidden="true">
          {words.map((w, i) => {
            const a = (i / words.length) * 0.86;
            return <Word key={`${i}-${w}`} w={w} p={p} range={[a, a + 0.12]} />;
          })}
        </span>
      </p>
    </div>
  );
}
