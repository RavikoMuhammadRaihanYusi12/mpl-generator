"use client";

import { motion, MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

// Ganti screenKey untuk pindah layar. Konten lama diganti dan konten baru fade-in.
export default function Screen({
  screenKey,
  children,
}: {
  screenKey: string;
  children: ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        key={screenKey}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="flex flex-1 flex-col"
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
