import { motion } from 'framer-motion';

export interface DraqenorLogoProps {
  variant?: 'horizontal' | 'symbol';
  theme?: 'dark' | 'light';
  showDescriptor?: boolean;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  className?: string;
}

/**
 * Geometric V-inspired intelligence insignia with subtle angular shield framing.
 * Precision architectural strokes only — no gradients, glow spam, or cliché emblems.
 */
function InsigniaMark({
  theme,
  className,
  animated = false,
}: {
  theme: 'dark' | 'light';
  className: string;
  animated?: boolean;
}) {
  const primary = theme === 'dark' ? '#F2F6F9' : '#15232D';
  const accent = theme === 'dark' ? '#8BC7D8' : '#477F9B';
  const frame = theme === 'dark' ? '#A9BAC7' : '#586B79';

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle outer angular shield perimeter */}
      <motion.path
        d="M24 3L42 10.5V24.5C42 33.8 34.4 40.9 24 45C13.6 40.9 6 33.8 6 24.5V10.5L24 3Z"
        stroke={frame}
        strokeWidth="1.25"
        strokeOpacity="0.65"
        initial={animated ? { pathLength: 0, opacity: 0.2 } : false}
        animate={animated ? { pathLength: 1, opacity: 0.65 } : undefined}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Symmetrical upper intelligence brow bar */}
      <motion.path
        d="M12.5 14.2L24 9.5L35.5 14.2"
        stroke={accent}
        strokeWidth="1.6"
        strokeLinecap="square"
        initial={animated ? { opacity: 0, y: -2 } : false}
        animate={animated ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 0.55, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Primary V-chevron structural wings */}
      <motion.path
        d="M13 17.5L24 37.5L35 17.5"
        stroke={primary}
        strokeWidth="2.8"
        strokeLinejoin="miter"
        strokeLinecap="square"
        initial={animated ? { pathLength: 0, opacity: 0.3 } : false}
        animate={animated ? { pathLength: 1, opacity: 1 } : undefined}
        transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Inner recessed precision blade */}
      <motion.path
        d="M18.5 17.5L24 27.8L29.5 17.5"
        stroke={accent}
        strokeWidth="1.6"
        strokeLinejoin="miter"
        strokeLinecap="square"
        initial={animated ? { opacity: 0 } : false}
        animate={animated ? { opacity: 1 } : undefined}
        transition={{ duration: 0.45, delay: 0.35 }}
      />

      {/* Central intelligence diamond vertex */}
      <motion.path
        d="M24 14L26.2 16.5L24 19L21.8 16.5L24 14Z"
        fill={accent}
        initial={animated ? { scale: 0, opacity: 0 } : false}
        animate={animated ? { scale: 1, opacity: 1 } : undefined}
        transition={{ duration: 0.35, delay: 0.4 }}
        style={{ transformOrigin: '24px 16.5px' }}
      />
    </svg>
  );
}

const SYMBOL_SIZES = {
  sm: 'w-7 h-7',
  md: 'w-8 h-8',
  lg: 'w-12 h-12',
} as const;

const WORDMARK_SIZES = {
  sm: 'text-[17px] tracking-[0.22em]',
  md: 'text-[19px] tracking-[0.24em]',
  lg: 'text-2xl tracking-[0.26em]',
} as const;

export function DraqenorLogo({
  variant = 'horizontal',
  theme = 'dark',
  showDescriptor = false,
  size = 'md',
  animated = false,
  className = '',
}: DraqenorLogoProps) {
  const textColor = theme === 'dark' ? 'text-[#F2F6F9]' : 'text-[#15232D]';
  const descriptorColor = theme === 'dark' ? 'text-[#8BC7D8]' : 'text-[#477F9B]';

  if (variant === 'symbol') {
    return (
      <span
        className={`inline-flex items-center justify-center shrink-0 ${className}`}
        role="img"
        aria-label="DRAQENOR insignia"
      >
        <InsigniaMark theme={theme} className={SYMBOL_SIZES[size]} animated={animated} />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <InsigniaMark theme={theme} className={SYMBOL_SIZES[size]} animated={animated} />
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-semibold uppercase ${textColor} ${WORDMARK_SIZES[size]}`}
        >
          DRAQENOR
        </span>
        {showDescriptor && (
          <span
            className={`font-mono text-[8.5px] sm:text-[9px] uppercase tracking-[0.22em] mt-1 ${descriptorColor}`}
          >
            Cyber Intelligence Academy
          </span>
        )}
      </span>
    </span>
  );
}
