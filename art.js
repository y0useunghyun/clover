export function random(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function layField(width, height, size, rnd) {
  const step = size * 0.8
  const cols = Math.ceil(width / step) + 1
  const rows = Math.ceil(height / step) + 1
  const spot = (x, y) => ({ x, y, size: size * (0.86 + rnd() * 0.26), turn: rnd() * Math.PI * 2, look: Math.floor(rnd() * 12), leaves: 3 })
  const items = Array.from({ length: cols * rows }, (_, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const shift = row % 2 ? step / 2 : 0
    return spot(col * step - shift + (rnd() - 0.5) * step * 0.6, row * step + (rnd() - 0.5) * step * 0.6)
  })
  const order = items.map(item => ({ item, key: rnd() })).sort((a, b) => a.key - b.key).map(o => o.item)
  const edge = size * 0.8
  const top = Math.min(size * 1.3, height * 0.25)
  const inside = order.filter(i => i.x > edge && i.x < width - edge && i.y > top && i.y < height - edge)
  const pick = inside.length ? inside[Math.floor(rnd() * inside.length)] : { ...spot(width / 2, height / 2) }
  const target = { ...pick, size, leaves: 4 }
  return { clovers: order.filter(i => i !== pick), target }
}

export function hit(field, x, y) {
  const near = c => Math.hypot(c.x - x, c.y - y)
  if (near(field.target) < Math.max(22, field.target.size * 0.5)) return field.target
  const [first] = field.clovers.filter(c => near(c) < c.size * 0.5).sort((a, b) => near(a) - near(b))
  return first ?? null
}

function leafPath(w) {
  const p = new Path2D()
  p.moveTo(0, 0)
  p.bezierCurveTo(-0.14 * w, -0.16, -0.6 * w, -0.42, -0.56 * w, -0.76)
  p.bezierCurveTo(-0.52 * w, -1.06, -0.12 * w, -1.08, 0, -0.8)
  p.bezierCurveTo(0.12 * w, -1.08, 0.52 * w, -1.06, 0.56 * w, -0.76)
  p.bezierCurveTo(0.6 * w, -0.42, 0.14 * w, -0.16, 0, 0)
  return p
}

const TONES = ['#2f9145', '#3fa24d', '#55b358']
const DARK = '#0c3519'

export function cloverSprite(leaves, look, px, tone = TONES[look % TONES.length]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.ceil(px)
  const ctx = canvas.getContext('2d')
  const path = leafPath(leaves === 4 ? 1 : 1.2)
  ctx.translate(px / 2, px / 2)
  ctx.scale(px / 2.16, px / 2.16)
  ctx.fillStyle = tone
  ctx.strokeStyle = DARK
  ctx.lineWidth = 0.055
  ctx.lineJoin = 'round'
  Array.from({ length: leaves }).forEach(() => {
    ctx.rotate((Math.PI * 2) / leaves)
    ctx.fill(path)
    ctx.stroke(path)
  })
  return canvas
}

const sprites = new Map()
function sprite(leaves, look, px) {
  const key = `${leaves}-${look}-${Math.round(px)}`
  if (!sprites.has(key)) sprites.set(key, cloverSprite(leaves, look, px))
  return sprites.get(key)
}

export function drawClover(ctx, c, scale = 1, sway = 0) {
  const px = Math.ceil((c.size * 1.25 * scale) / 16) * 16
  ctx.save()
  ctx.translate(c.x, c.y)
  ctx.rotate(c.turn + sway)
  ctx.drawImage(sprite(c.leaves, c.look, px), -c.size / 2, -c.size / 2, c.size, c.size)
  ctx.restore()
}

export function drawGround(ctx, width, height) {
  ctx.fillStyle = DARK
  ctx.fillRect(0, 0, width, height)
}

export const GREEN = '#12843f'
export const PALE = '#d3ecb4'
const CLOTH = '#0f4d27'

const band = (x, flip) => `<path transform="translate(${x} 0)${flip ? ' scale(-1 1)' : ''}" d="M0 118C70 128 140 158 200 206V240C140 192 70 164 0 156Z" fill="${PALE}"/>`

const SHAPE = 'M0 0H170Q200 0 200 30V270Q200 300 170 300H0Z'
const CLIP = '<clipPath id="cover"><path d="M0 0H170Q200 0 200 30V270Q200 300 170 300H0Z"/></clipPath>'
const SKEW = 27

const face = `<path d="${SHAPE}" fill="${GREEN}"/><g clip-path="url(#cover)">${band(0)}</g>
<text x="16" y="50" font-size="35" letter-spacing="-1.5">클로버</text><text x="17" y="284" font-size="10.5">장편소설</text>`

export function bookFront() {
  return `<svg class="book" viewBox="0 0 206 306" role="img" aria-label="책 클로버 표지" fill="#fff">
<path transform="translate(6 6)" d="${SHAPE}" fill="${DARK}"/><path transform="translate(4 4)" d="${SHAPE}"/><path d="${SHAPE}" fill="${CLOTH}"/>
<text x="18" y="52" font-size="37" letter-spacing="-1.5">클로버</text><text x="19" y="282" font-size="11">장편소설</text></svg>`
}

const half = (flip, cover) => `<g transform="skewY(${flip ? SKEW : -SKEW})${flip ? ' scale(-1 1)' : ''}"><path transform="translate(4 -5)" d="${SHAPE}" fill="#f7f6ef" stroke="#c4c3b8" stroke-width=".6"/>${cover}</g>`

const back = `<path d="${SHAPE}" fill="${GREEN}"/><g clip-path="url(#cover)">${band(0)}</g><path d="${SHAPE}" fill="#00300f" opacity=".24"/>`

const bookLeaf = (turn, gap) => `<g transform="rotate(${turn}) translate(0 ${-300 - gap})">
${half(false, face)}${half(true, back)}<path d="M-5 3L0 0L5 -3V297L0 300L-5 297Z" fill="#0b5a2a"/></g>`

export function bookClover(count, start) {
  const leaves = Array.from({ length: count }, (_, i) => bookLeaf(start + (i * 360) / count, count === 4 ? 108 : 26)).join('')
  return `<svg class="leafbooks" viewBox="-520 -520 1040 1040" role="img" aria-label="펼쳐 엎은 책 ${count}권으로 만든 클로버" fill="#fff"><defs>${CLIP}</defs>${leaves}</svg>`
}
