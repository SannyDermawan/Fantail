// Renders the Fantail mark (five cards fanned like a tail, the captain card in gold) to the PNGs Expo needs.
import { Resvg } from '@resvg/resvg-js'
import { writeFileSync } from 'node:fs'

const out = process.argv[2] ?? '../../app/assets'
function cards({ mono = false } = {}) {
  const angles = [-52, -26, 0, 26, 52]
  return angles
    .map((a, i) => {
      const gold = i === 2
      const fill = mono ? '#FFFFFF' : gold ? '#FFC53D' : ['#3A3A40', '#5A5A62', '', '#5A5A62', '#3A3A40'][i]
      return `<rect x="-62" y="-270" width="124" height="250" rx="24" fill="${fill}" ${mono && !gold ? 'opacity="0.55"' : ''} transform="rotate(${a})"/>`
    })
    .join('')
}
// order so the gold card sits on top
function mark(opts) {
  const all = cards(opts).split('/>').filter(Boolean).map((s) => s + '/>')
  return [all[0], all[4], all[1], all[3], all[2]].join('')
}
const svg = (size, scale, bg, opts) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-512 -512 1024 1024">
${bg ? `<rect x="-512" y="-512" width="1024" height="1024" fill="${bg}"/>` : ''}
<g transform="translate(0 ${120 * scale}) scale(${scale})">${mark(opts)}</g></svg>`

const render = (s, size) => new Resvg(s, { fitTo: { mode: 'width', value: size } }).render().asPng()
writeFileSync(`${out}/icon.png`, render(svg(1024, 1.55, "#000000"), 1024))
writeFileSync(`${out}/adaptive-icon.png`, render(svg(1024, 1.05, null), 1024))
writeFileSync(`${out}/splash.png`, render(svg(1024, 1.3, null), 512))
writeFileSync(`${out}/notification.png`, render(svg(96, 1.55, null, { mono: true }), 96))
writeFileSync(`${out}/favicon.png`, render(svg(196, 1.55, '#000000'), 196))
console.log('icons written to', out)
