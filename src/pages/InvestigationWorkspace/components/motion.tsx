import { useEffect, useRef, useState } from 'react'
import { motion, useSpring, useTransform } from 'framer-motion'

export function AnimatedCounter({ value, className }: { value: number; className?: string }) {
  const spring = useSpring(0, { stiffness: 80, damping: 18 })
  const display = useTransform(spring, (v) => Math.round(v))
  const [text, setText] = useState('0')
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    spring.set(value)
  }, [value, spring])

  useEffect(() => {
    return display.on('change', (v) => setText(String(v)))
  }, [display])

  return (
    <motion.span ref={ref} className={className} key={value}>
      {text}
    </motion.span>
  )
}

export function SectionSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-6 w-48 rounded-lg shimmer" />
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="h-72 rounded-xl shimmer" />
        <div className="h-72 rounded-xl shimmer" />
      </div>
      <div className="h-48 rounded-xl shimmer" />
    </div>
  )
}

export function FadeInCard({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay, ease: 'easeOut' }}
      whileHover={{ y: -2, transition: { duration: 0.18 } }}
      className="h-full"
    >
      {children}
    </motion.div>
  )
}
