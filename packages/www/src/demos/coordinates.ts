// SVG coordinates for the sales example, shared by the static plot and live marker.
export const x = (visitors: number) => 32 + (visitors - 20) * 22
export const y = (sales: number) => +(224 - 17 * sales).toFixed(2)
