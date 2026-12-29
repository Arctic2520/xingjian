// Each center point uses the same 100-unit horizontal scale as the drawing.
// Alternative reading traditions can replace the coordinates without changing the draw order.
type Point = [number, number]
export type Layout = {
  height: number
  size: number
  points: Point[]
  lines?: number[][]
  circle?: boolean
  crossed?: boolean
}
const fourArms: Layout = {
  height: 84,
  size: 16,
  points: [
    [50, 42],
    [20, 42],
    [80, 42],
    [50, 14],
    [50, 70],
  ],
  lines: [
    [1, 0, 2],
    [3, 0, 4],
  ],
}
function wheel(year = false): Layout {
  const points: Array<Point> = Array.from({ length: 12 }, (_, i) => {
    const a = year ? ((-3 + i) * Math.PI) / 6 : ((6 - i) * Math.PI) / 6
    return [50 + 40 * Math.cos(a), 50 + 39 * Math.sin(a)]
  })
  return { height: 100, size: 11.7, points: year ? [[50, 50], ...points] : points, circle: true }
}
export const layouts: Record<string, Layout> = {
  'tarot/celtic_cross': {
    height: 94,
    size: 13.2,
    crossed: true,
    points: [
      [34, 41.4],
      [34, 53.2],
      [34, 74],
      [12, 47],
      [34, 18.6],
      [56, 47],
      [85, 81],
      [85, 58],
      [85, 35],
      [85, 12],
    ],
    lines: [
      [3, 5],
      [4, 2],
      [6, 7, 8, 9],
    ],
  },
  'tarot/horseshoe': {
    height: 68,
    size: 14,
    points: [
      [9, 55],
      [14, 31],
      [29, 13],
      [50, 12],
      [71, 13],
      [86, 31],
      [91, 55],
    ],
    lines: [[0, 1, 2, 3, 4, 5, 6]],
  },
  'tarot/relationship_cross': {
    height: 85,
    size: 15,
    points: [
      [13, 42],
      [87, 42],
      [50, 42],
      [32, 21],
      [68, 21],
      [33, 65],
      [67, 65],
    ],
    lines: [
      [0, 2, 1],
      [0, 3, 4, 1, 6, 5, 0],
      [3, 2, 6],
      [4, 2, 5],
    ],
  },
  'tarot/decision_making': fourArms,
  'tarot/year_ahead': wheel(true),
  'tarot/tree_of_life': {
    height: 109,
    size: 12,
    points: [
      [50, 11],
      [74, 24],
      [26, 24],
      [74, 45],
      [26, 45],
      [50, 52],
      [74, 66],
      [26, 66],
      [50, 76],
      [50, 98],
    ],
    lines: [
      [0, 1, 3, 6, 9, 7, 4, 2, 0],
      [1, 2],
      [1, 5, 2],
      [3, 4],
      [3, 5, 4],
      [6, 5, 7],
      [6, 7],
      [6, 8, 7],
      [0, 5, 8, 9],
    ],
  },
  'tarot/astrological_houses': wheel(),
  'tarot/mandala': {
    height: 95,
    size: 15,
    points: [
      [50, 47.5],
      [50, 14],
      [80, 18],
      [88, 47.5],
      [80, 77],
      [50, 81],
      [20, 77],
      [12, 47.5],
      [20, 18],
    ],
    lines: [
      [1, 2, 3, 4, 5, 6, 7, 8, 1],
      [1, 5],
      [3, 7],
      [2, 6],
      [4, 8],
    ],
  },
  'tarot/pentagram': {
    height: 89,
    size: 16,
    points: [
      [50, 15],
      [87, 36],
      [73, 74],
      [27, 74],
      [13, 36],
    ],
    lines: [[0, 2, 4, 1, 3, 0]],
  },
  'tarot/elemental_balance': {
    height: 77,
    size: 16,
    points: [
      [50, 14],
      [78, 38.5],
      [22, 38.5],
      [50, 63],
    ],
    lines: [
      [0, 1, 3, 2, 0],
      [1, 2],
      [0, 3],
    ],
  },
  'runes/five': {
    ...fourArms,
    points: [
      [20, 42],
      [50, 42],
      [80, 42],
      [50, 14],
      [50, 70],
    ],
    lines: [
      [0, 1, 2],
      [3, 1, 4],
    ],
  },
  'ziwei-cards/twelve': wheel(),
  'ziwei-cards/five': fourArms,
}
