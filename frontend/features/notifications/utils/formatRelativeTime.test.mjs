import assert from 'node:assert/strict'
import test from 'node:test'
import { formatRelativeTime } from './formatRelativeTime.js'

const now = Date.parse('2026-12-09T03:00:00.000Z')
const minute = 60 * 1000
const hour = 60 * minute
const day = 24 * hour
const week = 7 * day
const year = 365 * day
const month = year / 12

const cases = [
  ['현재', 0, '방금 전'],
  ['30초', 30 * 1000, '방금 전'],
  ['1분 직전', minute - 1, '방금 전'],
  ['1분', minute, '1분 전'],
  ['1분 직후', minute + 1, '1분 전'],
  ['2분 직전', 2 * minute - 1, '1분 전'],
  ['10분', 10 * minute, '10분 전'],
  ['59분', 59 * minute, '59분 전'],
  ['1시간 직전', hour - 1, '59분 전'],
  ['1시간', hour, '1시간 전'],
  ['1시간 직후', hour + 1, '1시간 전'],
  ['23시간', 23 * hour, '23시간 전'],
  ['1일 직전', day - 1, '23시간 전'],
  ['1일', day, '1일 전'],
  ['1일 직후', day + 1, '1일 전'],
  ['6일', 6 * day, '6일 전'],
  ['1주 직전', week - 1, '6일 전'],
  ['1주', week, '1주일 전'],
  ['1주 직후', week + 1, '1주일 전'],
  ['2주 직전', 2 * week - 1, '1주일 전'],
  ['2주', 2 * week, '2주일 전'],
  ['3주', 3 * week, '3주일 전'],
  ['4주 직전', 4 * week - 1, '3주일 전'],
  ['4주', 4 * week, '1개월 전'],
  ['4주 직후', 4 * week + 1, '1개월 전'],
  ['2개월 직전', 2 * month - 1, '1개월 전'],
  ['2개월', 2 * month, '2개월 전'],
  ['11개월', 11 * month, '11개월 전'],
  ['1년 직전', year - 1, '11개월 전'],
  ['1년', year, '1년 전'],
  ['1년 직후', year + 1, '1년 전'],
  ['2년 직전', 2 * year - 1, '1년 전'],
  ['2년', 2 * year, '2년 전'],
]

for (const [label, elapsed, expected] of cases) {
  test(`${label}: ${expected}`, () => {
    const createdAt = new Date(now - elapsed).toISOString()
    assert.equal(formatRelativeTime(createdAt, now), expected)
  })
}

for (const createdAt of [null, undefined, '', '   ', 'not-a-date', '2026-13-09T03:00:00Z', 0]) {
  test(`유효하지 않은 입력 ${JSON.stringify(createdAt)}: 빈 문자열`, () => {
    assert.equal(formatRelativeTime(createdAt, now), '')
  })
}

for (const offset of [1, minute, year]) {
  test(`미래 날짜 (+${offset}ms): 방금 전`, () => {
    assert.equal(formatRelativeTime(new Date(now + offset).toISOString(), now), '방금 전')
  })
}

test('유효하지 않은 기준 시각: 빈 문자열', () => {
  assert.equal(formatRelativeTime(new Date(now).toISOString(), 'not-a-date'), '')
})
