// 出典：気象庁 https://www.jma.go.jp/bosai/common/const/geojson/class10s.json
import areas from './class10s.json' with { type: 'json' }

type Position = { latitude: number; longitude: number }

// 地点定義表にない hoppo は除外。同一コードの飛び地も個別に保持する。
const polygons = areas.features.flatMap(({ properties: { code }, geometry }) => {
  if (!/^\d{6}$/.test(code)) return []
  return geometry.coordinates.map(rings => {
    const xs = rings[0].map(p => p[0])
    const ys = rings[0].map(p => p[1])
    return { code, rings, west: Math.min(...xs), east: Math.max(...xs),
      south: Math.min(...ys), north: Math.max(...ys) }
  })
})

function locate(x: number, y: number, ring: number[][]) {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    if (y < Math.min(ay, by) || y > Math.max(ay, by)) continue
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
    if (Math.abs(cross) <= 1e-12 * Math.hypot(bx - ax, by - ay)
        && x >= Math.min(ax, bx) && x <= Math.max(ax, bx)) return 'boundary'
    // 東向きの半直線との交差を数え、頂点の二重計上を避ける。
    if ((ay > y) !== (by > y) && (cross > 0) === (by > ay)) inside = !inside
  }
  return inside ? 'inside' : 'outside'
}

/** 区域外は null。共有境界では GeoJSON で先に出現する区域を返す。 */
export function getWeatherCityId({ latitude: y, longitude: x }: Position): string | null {
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 180 || Math.abs(y) > 90) {
    throw new RangeError('緯度または経度が不正です')
  }
  for (const { code, rings, west, east, south, north } of polygons) {
    if (x < west || x > east || y < south || y > north) continue
    if (locate(x, y, rings[0]) === 'outside') continue
    if (!rings.slice(1).some(hole => locate(x, y, hole) === 'inside')) return code
  }
  return null
}
