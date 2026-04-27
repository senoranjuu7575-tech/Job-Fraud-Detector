import { useEffect, useState } from "react";
import { motion, useSpring, useTransform } from "framer-motion";

interface CountUpProps {
  end: number;
  duration?: number;
  className?: string;
  suffix?: string;
  prefix?: string;
}

export function CountUp({ end, duration = 2, className, suffix = "", prefix = "" }: CountUpProps) {
  const [hasStarted, setHasStarted] = useState(false);
  const spring = useSpring(0, { duration: duration * 1000, bounce: 0 });
  const display = useTransform(spring, (current) => 
    `${prefix}${Math.round(current)}${suffix}`
  );

  useEffect(() => {
    setHasStarted(true);
  }, []);

  useEffect(() => {
    if (hasStarted) {
      spring.set(end);
    }
  }, [end, hasStarted, spring]);

  return <motion.span className={className}>{display}</motion.span>;
}
