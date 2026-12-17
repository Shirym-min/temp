export type Coordinates = { latitude: number; longitude: number }

export type WeatherForecast = {
  time: string
  temperature: number | null
}[]

/** 今から24時間以内の毎時の気温予報を日本時間、摂氏で取得する。 */
export async function getWeather({ latitude, longitude }: Coordinates, signal?: AbortSignal): Promise<WeatherForecast> {
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 || !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    throw new RangeError('緯度または経度が不正です')
  }
  const now = Date.now()
  const params = new URLSearchParams({
    latitude: String(latitude), longitude: String(longitude),
    hourly: 'temperature_2m', timezone: 'Asia/Tokyo', forecast_hours: '25',
  })
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal })
  if (!response.ok) throw new Error(`天気予報を取得できませんでした（HTTP ${response.status}）`)
  const data: unknown = await response.json()
  if (typeof data !== 'object' || data === null || !('hourly' in data)) throw new Error('天気予報の応答が不正です')
  const hourly = data.hourly as { time?: unknown; temperature_2m?: unknown } | null
  if (!hourly || !Array.isArray(hourly.time) || !Array.isArray(hourly.temperature_2m) || hourly.time.length === 0 || hourly.time.length !== hourly.temperature_2m.length || !hourly.time.every((v: unknown) => typeof v === 'string') || !hourly.temperature_2m.every((v: unknown) => v === null || (typeof v === 'number' && Number.isFinite(v)))) {
    throw new Error('天気予報の応答が不正です')
  }
  const temperatures = hourly.temperature_2m as (number | null)[]
  return hourly.time
    .map((time: string, i: number) => ({ time, temperature: temperatures[i] }))
    .filter(({ time }: { time: string }) => {
      const timestamp = Date.parse(time + '+09:00')
      return timestamp >= now && timestamp < now + 24 * 60 * 60 * 1000
    })
}
