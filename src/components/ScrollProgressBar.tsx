import { motion, useScroll, useSpring } from 'framer-motion';

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="h-[2px] w-full bg-gradient-to-r from-[#2d7a6d] via-[#d9822b] to-[#e9a959] absolute bottom-0 left-0 right-0 pointer-events-none"
    />
  );
}
