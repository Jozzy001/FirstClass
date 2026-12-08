import React, { useEffect, useRef, useState } from 'react'

// Fades an element in the first time it scrolls into view. Without IntersectionObserver, or when
// animations are off (the stylesheet only hides it under data-motion="full"), it is simply visible.
export default function Reveal({ as: Tag = 'div', from = 'up', delay = 0, className = '', children, ...rest }) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(() => typeof window === 'undefined' || !('IntersectionObserver' in window))

  useEffect(() => {
    if (seen || !ref.current) return undefined
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true)
          io.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [seen])

  return (
    <Tag ref={ref} className={`reveal ${seen ? 'in' : ''} ${className}`} data-from={from} style={{ '--d': `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  )
}
