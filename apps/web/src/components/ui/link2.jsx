"use client";
import { motion, useAnimation } from "motion/react";
import { forwardRef, useCallback, useImperativeHandle, useRef } from "react";
import { cn } from "@/lib/utils";

const Link2Icon = forwardRef(({ onMouseEnter, onMouseLeave, className, size = 28, ...props }, ref) => {
  const controls = useAnimation();
  const isControlledRef = useRef(false);

  useImperativeHandle(ref, () => {
    isControlledRef.current = true;
    return {
      startAnimation: () => controls.start("animate"),
      stopAnimation: () => controls.start("normal"),
    };
  });

  const handleMouseEnter = useCallback((e) => {
    if (isControlledRef.current) {
      onMouseEnter?.(e);
    } else {
      controls.start("animate");
    }
  }, [controls, onMouseEnter]);

  const handleMouseLeave = useCallback((e) => {
    if (isControlledRef.current) {
      onMouseLeave?.(e);
    } else {
      controls.start("normal");
    }
  }, [controls, onMouseLeave]);

  return (
    <div
      className={cn(className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      {...props}>
      <svg
        fill="none"
        height={size}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        viewBox="0 0 24 24"
        width={size}
        xmlns="http://www.w3.org/2000/svg">
        <motion.path
          animate={controls}
          d="M9 17H7A5 5 0 0 1 7 7h2"
          variants={{
            normal: { x: 0 },
            animate: { x: [-2, 0] },
          }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
        />
        <motion.path
          animate={controls}
          d="M15 7h2a5 5 0 1 1 0 10h-2"
          variants={{
            normal: { x: 0 },
            animate: { x: [2, 0] },
          }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
        />
        <motion.line
          animate={controls}
          x1="8"
          x2="16"
          y1="12"
          y2="12"
          variants={{
            normal: { scaleX: 1 },
            animate: { scaleX: [0.8, 1] },
          }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
        />
      </svg>
    </div>
  );
});

Link2Icon.displayName = "Link2Icon";

export { Link2Icon };
