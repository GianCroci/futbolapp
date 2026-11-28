import { Sparkles } from 'lucide-react';
import { motion, type Variants } from 'motion/react';

const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const bar: Variants = {
  hidden: { scaleY: 0 },
  visible: { scaleY: 1, transition: { duration: 0.5, ease: 'easeOut' } },
};

const HEIGHTS = [42, 68, 52, 88, 62, 96, 74, 58];

/**
 * Mini insights preview: an SVG bar chart that grows bar-by-bar on scroll,
 * beside an AI insight marker (SC-LAND-7). Under
 * prefers-reduced-motion the bars render statically (transforms disabled by
 * MotionConfig).
 */
export function InsightsPreview() {
  return (
    <div data-testid="preview-insights" className="flex flex-col items-center gap-3 sm:flex-row sm:gap-5">
      <motion.svg
        viewBox="0 0 300 150"
        className="w-full h-36 sm:h-44"
        variants={container}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-80px' }}
        role="img"
        aria-label="Estadísticas animadas"
      >
        <line x1="10" y1="130" x2="290" y2="130" stroke="rgba(242,244,236,0.35)" strokeWidth="1.5" />
        {HEIGHTS.map((height, index) => (
          <motion.rect
            key={index}
            data-bar
            variants={bar}
            x={14 + index * 34}
            y={130 - height}
            width="18"
            height={height}
            rx="3"
            fill={index % 2 === 0 ? '#E9B949' : '#F2F4EC'}
            style={{ transformBox: 'fill-box', transformOrigin: 'bottom' }}
          />
        ))}
      </motion.svg>

      <motion.div
        className="shrink-0 w-24 h-20 rounded-xl bg-gradient-to-br from-moss-600 to-moss-950 shadow-lg flex flex-col items-center justify-center gap-2"
        role="img"
        aria-label="Análisis con IA"
      >
        <Sparkles className="w-5 h-5 text-amber" aria-hidden="true" />
        <span className="flex gap-1" aria-hidden="true">
          <span className="w-1.5 h-1.5 rounded-full bg-chalk/60" />
          <span className="w-1.5 h-1.5 rounded-full bg-chalk/60" />
          <span className="w-1.5 h-1.5 rounded-full bg-chalk/60" />
        </span>
      </motion.div>
    </div>
  );
}
