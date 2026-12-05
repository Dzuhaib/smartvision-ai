'use client'

import { useEffect, useRef } from 'react'

type LivingFatimaHologramProps = {
  active?: boolean
  micActive?: boolean
}

export function FatimaHologramVisual({ active = false, micActive = false }: LivingFatimaHologramProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (!canvas || !context) return

    let frame = 0
    let animation = 0
    let width = 0
    let height = 0
    let pixelRatio = 1
    const particles = Array.from({ length: 220 }, (_, index) => ({
      angle: Math.random() * Math.PI * 2,
      radius: 76 + Math.random() * 245,
      depth: 0.35 + Math.random() * 0.65,
      size: Math.random() * 1.7 + 0.35,
      speed: (Math.random() * 0.0014 + 0.00025) * (index % 2 ? 1 : -1),
      gold: Math.random() > 0.86,
      phase: Math.random() * Math.PI * 2,
    }))

    const resize = () => {
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    }

    const paint = () => {
      if (!width || !height) resize()
      const centerX = width * 0.59
      const centerY = height * 0.53
      const scale = Math.min(width / 650, height / 470, 1.15)
      const speedBoost = active || micActive ? 1.8 : 1
      context.clearRect(0, 0, width, height)
      context.save()
      context.globalCompositeOperation = 'lighter'

      const halo = context.createRadialGradient(centerX, centerY, 5, centerX, centerY, 330 * scale)
      halo.addColorStop(0, 'rgba(0,240,255,.20)')
      halo.addColorStop(0.4, 'rgba(37,99,235,.12)')
      halo.addColorStop(1, 'rgba(0,20,60,0)')
      context.fillStyle = halo
      context.fillRect(0, 0, width, height)

      for (let ring = 0; ring < 5; ring++) {
        const rx = (128 + ring * 24) * scale
        const ry = (37 + ring * 12) * scale
        context.save()
        context.translate(centerX, centerY + 17 * scale)
        context.rotate(frame * (ring % 2 ? -0.003 : 0.0022) * speedBoost + ring * 0.78)
        context.beginPath()
        context.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
        const gold = ring === 4
        context.strokeStyle = `rgba(${gold ? '255,184,0' : '0,240,255'},${0.24 + Math.sin(frame * 0.035 + ring) * 0.08})`
        context.lineWidth = ring === 1 ? 1.3 : 0.8
        context.shadowBlur = 22
        context.shadowColor = gold ? '#ffb800' : '#00f0ff'
        context.stroke()
        for (let bead = 0; bead < 3; bead++) {
          const angle = frame * 0.012 * speedBoost * (ring % 2 ? -1 : 1) + bead * Math.PI * 2 / 3 + ring
          context.beginPath()
          context.arc(Math.cos(angle) * rx, Math.sin(angle) * ry, bead === 0 ? 2.2 : 1.3, 0, Math.PI * 2)
          context.fillStyle = gold && bead === 0 ? '#ffc84a' : '#8efaff'
          context.fill()
        }
        context.restore()
      }

      for (const particle of particles) {
        particle.angle += particle.speed * speedBoost
        const x = centerX + Math.cos(particle.angle) * particle.radius * scale
        const y = centerY + Math.sin(particle.angle) * particle.radius * particle.depth * 0.53 * scale
        const twinkle = 0.35 + (Math.sin(frame * 0.055 + particle.phase) + 1) * 0.28
        context.beginPath()
        context.arc(x, y, particle.size * (particle.gold ? 1.1 : 1) * scale, 0, Math.PI * 2)
        context.fillStyle = particle.gold ? `rgba(255,184,0,${twinkle})` : `rgba(82,224,255,${twinkle})`
        context.shadowBlur = particle.size > 1.5 ? 23 : 11
        context.shadowColor = particle.gold ? '#ffb800' : '#00dfff'
        context.fill()
      }
      context.restore()
      frame++
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) animation = requestAnimationFrame(paint)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()
    paint()
    return () => {
      cancelAnimationFrame(animation)
      observer.disconnect()
    }
  }, [active, micActive])

  return (
    <div className={`fatima-hologram ${active || micActive ? 'is-speaking' : ''}`} aria-hidden="true">
      <canvas ref={canvasRef} className="holo-canvas" />
      <div className="holo-portrait-wrap">
        <img className="fatima-portrait" src="/fatima-hologram.jpg" alt="" />
        <span className="eye-glow eye-left" />
        <span className="eye-glow eye-right" />
        <span className="hair-fiber fiber-left" />
        <span className="hair-fiber fiber-right" />
      </div>
    </div>
  )
}
