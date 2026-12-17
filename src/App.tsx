import { useEffect, useState } from 'react'
import { getWeather, type Coordinates, type WeatherForecast } from './getWeather'
import './App.css'

const TOKYO: Coordinates = { latitude: 35.6812, longitude: 139.7671 }
const NIIGATA: Coordinates = { latitude: 37.9161, longitude: 139.0364 }

function App() {
  const [location, setLocation] = useState<Coordinates | null>(null)
  const [weather, setWeather] = useState<WeatherForecast | null>(null)
  const [nigata, setNigata] = useState<WeatherForecast | null>(null)
  const [error, setError] = useState(false)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(() => {
      if (!navigator.geolocation) {
        setFallback(true)
        setLocation(TOKYO)
        return
      }
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (active) setLocation({ latitude: coords.latitude, longitude: coords.longitude })
        },
        () => {
          if (!active) return
          setFallback(true)
          setLocation(TOKYO)
        },
        { timeout: 15000 },
      )
    }, 0)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (!location) return
    const controller = new AbortController()
    getWeather(location, controller.signal)
      .then(setWeather)
      .catch((error) => {
        if (!controller.signal.aborted) {
          setWeather(null)
          setError(true)
          console.error('現在地の天気を取得できませんでした', error)
        }
      })
    return () => controller.abort()
  }, [location])

  useEffect(() => {
    if (!location) return
    const controller = new AbortController()
    getWeather(NIIGATA, controller.signal)
      .then(setNigata)
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(true)
          console.error('新潟の天気を取得できませんでした', error)
        }
      })
    return () => controller.abort()
  }, [location])

  return (
    <>
      <div className="main">
        {weather?.[0]?.temperature != null && nigata?.[0]?.temperature != null ?
          <div className="include">
            <div className="center">
              <h1>今日の気候は新潟県よりも
                {weather[0].temperature > nigata[0].temperature ? '温暖' : '寒冷'}
                です
              </h1>
              {fallback && <p>位置情報を取得できなかったため、東京の予報を表示しています。</p>}
            </div>
            <div className="temperatures">
              <div className="block1">
                <h2>あなたの地域</h2>
                <p className="temperature">{weather?.[0]?.temperature}℃</p>
              </div>
              <div className="block2">
                <h2>新潟県</h2>
                <p className="temperature">{nigata?.[0]?.temperature}℃</p>
              </div>
            </div>
            <div className='grid'>
              {weather.map((w) => {
                const localTemperature = w.temperature
                const niigataTemperature = nigata?.find((entry) => entry.time === w.time)?.temperature
                const isWarmer = localTemperature != null && niigataTemperature != null
                  && localTemperature > niigataTemperature
                const comparison = localTemperature == null || niigataTemperature == null ? '比較できません' : isWarmer ? '新潟県よりも温暖' : '新潟県よりも寒冷'

                return (
                  <div key={w.time} className={`grid-item ${isWarmer ? 'warmer' : 'colder'}`}>
                    <p className='time'>{w.time.slice(5, 10).replace('-', '/')} {w.time.slice(11, 16)}</p>
                    <p>{comparison}</p>
                  </div>
                )
              })}
            </div>
          </div>
          : <div className="center" role="status">{error || (weather !== null && nigata !== null) ? '気温を取得できませんでした。時間をおいて再読み込みしてください。' : !location ? '位置情報を取得しています…' : '気温を取得しています…'}</div>}

      </div>
    </>
  )
}

export default App
