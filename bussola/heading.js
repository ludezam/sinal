const Compass = (() => {
  const wrap = a => ((a % 360) + 360) % 360
  const delta = (from, to) => wrap(to - from + 180) - 180
  const names = ['Norte','Nordeste','Leste','Sudeste','Sul','Sudoeste','Oeste','Noroeste']
  function read(e, rotation) {
    if (Number.isFinite(e.webkitCompassHeading) && e.webkitCompassHeading >= 0)
      return wrap(e.webkitCompassHeading + rotation)
    if ((e.absolute || e.type === 'deviceorientationabsolute') && Number.isFinite(e.alpha))
      return wrap(360 - e.alpha + rotation)
    return null
  }
  // Keep an unwrapped angle for the dial so 359 → 1 travels two degrees.
  function filter() {
    let angle, last
    return (value, time, smooth) => {
      if (angle === undefined) angle = value
      else {
        const weight = smooth ? 1 - Math.exp(-Math.max(1,time-last)/85) : 1
        angle += delta(angle,value) * weight
      }
      last = time
      return angle
    }
  }
  return {wrap,delta,read,filter,name: a => names[Math.round(wrap(a)/45)%8]}
})()
if (typeof module !== 'undefined') module.exports = Compass
