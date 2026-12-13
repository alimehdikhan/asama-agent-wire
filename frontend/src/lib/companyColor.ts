/* One consistent colour per company, from a muted editorial palette (inks, not neons).
   The same company always gets the same colour, everywhere in the app. */

const PALETTE = [
  '#9B2C2C', // oxblood
  '#B7791F', // ochre
  '#1F6F6B', // teal ink
  '#4D6A2E', // olive
  '#2B4C7E', // navy
  '#B4532A', // rust
  '#2D6A4F', // forest
  '#6B4F35', // cocoa
  '#2F6E8E', // steel blue
  '#8A5A12', // bronze
  '#4A5568', // slate
  '#7A3B2E', // brick
]

export function companyColor(company: string): string {
  let h = 7
  for (const ch of company.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}
