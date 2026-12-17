import assert from 'node:assert/strict'
import test from 'node:test'
import { getWeatherCityId } from './src/weatherCity.ts'

for (const [name, latitude, longitude, expected] of [
  ['東京駅', 35.6812, 139.7671, '130010'],
  ['札幌', 43.06, 141.35, '016010'],
  ['久留米', 33.32, 130.51, '400040'],
  ['那覇', 26.21, 127.68, '471010'],
  ['父島', 27.08, 142.21, '130040'],
  ['区域の頂点', 45.5215, 141.9412, '011000'],
  ['区域外', 0, 0, null],
]) {
  test(name, () => assert.equal(getWeatherCityId({ latitude, longitude }), expected))
}
test('不正な緯度', () => {
  assert.throws(() => getWeatherCityId({ latitude: NaN, longitude: 140 }), RangeError)
})
