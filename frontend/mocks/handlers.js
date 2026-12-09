import { http, HttpResponse, delay, passthrough } from 'msw'
import { mockConfig } from './config'
import { mockListings, mockInventory } from './data'
import { mockNotifications } from './notifications'

// docs/api.md 및 백엔드 목록 validator/repository의 허용 값과 정렬 규칙.
const grades = ['COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY']
const genres = ['앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타']
const listingSorts = ['newest', 'oldest', 'priceAsc', 'priceDesc']
const filterFields = ['grade', 'genre', 'description', 'soldOut']
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function errorResponse(status, code, message) {
  return HttpResponse.json({ error: { code, message } }, { status })
}

function badRequest(message) {
  return errorResponse(400, 'VALIDATION_ERROR', message)
}

function isMockId(value) {
  // data.js의 카드·판매글·보유 ID 전용 형식. 데이터 규모 변경 전 ID도 차단한다.
  return typeof value === 'string' &&
    /^(?:10000000|20000000|30000000)-0000-4000-8000-\d{12}$/i.test(value.trim())
}

async function guardMockTransaction({ request, params }) {
  const ids = [params.listingId, params.offerId]

  if (!ids.some(isMockId) && request.body !== null) {
    try {
      // 실제 요청을 전달할 때 본문을 그대로 읽을 수 있도록 복제본만 확인한다.
      const body = await request.clone().json()
      ids.push(body?.inventoryId, body?.offeredInventoryId)
    } catch {
      // JSON 형식 등 실제 요청의 검증은 기존 백엔드에 맡긴다.
      return passthrough()
    }
  }

  if (ids.some(isMockId)) {
    return badRequest('Mock 데이터로는 거래할 수 없습니다. MSW를 비활성화한 뒤 실제 카드로 다시 시도해 주세요.')
  }

  return passthrough()
}

function positiveInteger(params, name, defaultValue, max = Number.MAX_SAFE_INTEGER) {
  const value = params.get(name)
  if (value === null) return defaultValue
  if (!/^\d+$/.test(value)) return null

  const number = Number(value)
  return Number.isSafeInteger(number) && number >= 1 && number <= max ? number : null
}

function hasRepeatedParameter(params, names) {
  return names.some((name) => params.getAll(name).length > 1)
}

function searchItems(items, keyword) {
  return items.filter((item) => item.card.name.toLowerCase().includes(keyword))
}

function compareIds(left, right) {
  return left < right ? -1 : left > right ? 1 : 0
}

function listingSortConfig(sort) {
  return {
    field: sort === 'priceAsc' || sort === 'priceDesc' ? 'unitPrice' : 'createdAt',
    direction: sort === 'oldest' || sort === 'priceAsc' ? 1 : -1,
  }
}

function compareListings(left, right, sort) {
  const { field, direction } = listingSortConfig(sort)
  const primary = field === 'unitPrice'
    ? left.unitPrice - right.unitPrice
    : new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()

  // 판매 목록은 주 정렬과 ID의 정렬 방향이 같다.
  return direction * (primary || compareIds(left.id, right.id))
}

function encodeCursor(item, sort) {
  const { field } = listingSortConfig(sort)
  // 커서에는 ASCII 값만 들어가므로 브라우저의 btoa/atob를 사용한다.
  return btoa(JSON.stringify({ sort, [field]: item[field], id: item.id }))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function decodeCursor(value, sort) {
  try {
    const parsed = JSON.parse(atob(value.replace(/-/g, '+').replace(/_/g, '/')))
    if (!parsed || parsed.sort !== sort || typeof parsed.id !== 'string' || !uuidPattern.test(parsed.id)) {
      return null
    }

    const { field } = listingSortConfig(sort)
    if (field === 'unitPrice') {
      if (!Number.isInteger(parsed.unitPrice) || parsed.unitPrice < 0 || parsed.unitPrice > 10000) return null
    } else if (typeof parsed.createdAt !== 'string' || Number.isNaN(new Date(parsed.createdAt).getTime())) {
      return null
    }

    return parsed
  } catch {
    return null
  }
}

export const handlers = [
  http.patch('/api/me/notifications/:notificationId/read', async ({ params }) => {
    await delay(mockConfig.delay)
    if (mockConfig.scenario === 'error') {
      return errorResponse(500, 'INTERNAL_ERROR', '서버 오류가 발생했습니다.')
    }

    const notification = mockConfig.scenario === 'empty'
      ? undefined
      : mockNotifications.find((item) => item.id === params.notificationId)

    if (!notification) {
      return errorResponse(404, 'NOTIFICATION_NOT_FOUND', '알림을 찾을 수 없습니다.')
    }

    // 같은 알림을 반복 처리해도 최초 읽은 시각과 전체 안 읽은 개수를 유지한다.
    if (notification.readAt === null) {
      notification.readAt = new Date().toISOString()
    }

    return HttpResponse.json({ data: notification }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  }),

  http.get('/api/me/notifications', async ({ request }) => {
    await delay(mockConfig.delay)
    if (mockConfig.scenario === 'error') {
      return errorResponse(500, 'INTERNAL_ERROR', '서버 오류가 발생했습니다.')
    }

    const params = new URL(request.url).searchParams
    const page = positiveInteger(params, 'page', 1)
    const pageSize = positiveInteger(params, 'pageSize', 20, 50)

    if (hasRepeatedParameter(params, ['page', 'pageSize'])) {
      return badRequest('목록 쿼리는 항목별로 하나만 제공해 주세요.')
    }
    if (page === null || pageSize === null) {
      return badRequest('유효하지 않은 page 또는 pageSize입니다.')
    }

    const items = mockConfig.scenario === 'empty' ? [] : [...mockNotifications]
    // 백엔드와 동일하게 createdAt 내림차순, 동률이면 ID 내림차순이다.
    items.sort((left, right) => (
      new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime() ||
      compareIds(right.id, left.id)
    ))

    const startIndex = (page - 1) * pageSize
    return HttpResponse.json({
      data: {
        items: items.slice(startIndex, startIndex + pageSize),
        page,
        pageSize,
        totalItems: items.length,
        // 빈 페이지를 조회해도 전체 알림의 안 읽은 개수는 유지한다.
        unreadCount: items.filter((item) => item.readAt === null).length,
      },
    }, { headers: { 'Cache-Control': 'no-store' } })
  }),

  http.post('/api/listings', guardMockTransaction),
  http.patch('/api/listings/:listingId', guardMockTransaction),
  http.post('/api/listings/:listingId/cancel', guardMockTransaction),
  http.post('/api/listings/:listingId/purchases', guardMockTransaction),
  http.post('/api/listings/:listingId/exchange-offers', guardMockTransaction),
  http.post('/api/exchange-offers/:offerId/approve', guardMockTransaction),
  http.post('/api/exchange-offers/:offerId/reject', guardMockTransaction),
  http.post('/api/exchange-offers/:offerId/cancel', guardMockTransaction),

  http.get('/api/listings', async ({ request }) => {
    await delay(mockConfig.delay)
    if (mockConfig.scenario === 'error') {
      return errorResponse(500, 'INTERNAL_ERROR', '서버 오류가 발생했습니다.')
    }

    const params = new URL(request.url).searchParams
    const keyword = (params.get('q') ?? '').trim().toLowerCase()
    const sort = params.get('sort') ?? 'newest'
    const limit = positiveInteger(params, 'limit', 20, 50)
    const filterBy = params.get('filterBy')
    const filterValue = params.get('filterValue')?.trim() ?? null
    const cursorValue = params.get('cursor')?.trim() ?? null

    if (hasRepeatedParameter(params, ['q', 'sort', 'limit', 'filterBy', 'filterValue', 'cursor'])) {
      return badRequest('목록 쿼리는 항목별로 하나만 제공해 주세요.')
    }
    if (limit === null || !listingSorts.includes(sort)) {
      return badRequest('유효하지 않은 limit 또는 sort입니다.')
    }
    if ((filterBy === null) !== (filterValue === null)) {
      return badRequest('filterBy와 filterValue는 함께 제공해야 합니다.')
    }
    if (filterBy !== null && (
      !filterFields.includes(filterBy) ||
      (filterBy === 'grade' && !grades.includes(filterValue)) ||
      (filterBy === 'genre' && !genres.includes(filterValue)) ||
      (filterBy === 'description' && filterValue.length === 0) ||
      (filterBy === 'soldOut' && !['true', 'false'].includes(filterValue))
    )) {
      return badRequest('유효하지 않은 필터입니다.')
    }

    const cursor = cursorValue === null ? null : decodeCursor(cursorValue, sort)
    // 빈 결과 시나리오에서도 잘못된 커서는 400이다.
    if (cursorValue !== null && !cursor) return badRequest('유효하지 않은 커서입니다.')

    let items = searchItems(mockListings, keyword)
    if (filterBy === 'grade' || filterBy === 'genre') {
      items = items.filter((item) => item.card[filterBy] === filterValue)
    } else if (filterBy === 'description') {
      items = items.filter((item) => item.card.description.toLowerCase().includes(filterValue.toLowerCase()))
    } else if (filterBy === 'soldOut') {
      items = items.filter((item) => (item.remainingQuantity === 0) === (filterValue === 'true'))
    }

    items.sort((left, right) => compareListings(left, right, sort))
    if (cursor) items = items.filter((item) => compareListings(item, cursor, sort) > 0)
    if (mockConfig.scenario === 'empty') items = []

    const pageItems = items.slice(0, limit)
    return HttpResponse.json({
      data: {
        items: pageItems,
        nextCursor: items.length > limit ? encodeCursor(pageItems.at(-1), sort) : null,
      },
    })
  }),

  http.get('/api/me/inventory', async ({ request }) => {
    await delay(mockConfig.delay)
    if (mockConfig.scenario === 'error') {
      return errorResponse(500, 'INTERNAL_ERROR', '서버 오류가 발생했습니다.')
    }

    const params = new URL(request.url).searchParams
    const keyword = (params.get('q') ?? '').trim().toLowerCase()
    const grade = params.get('grade')
    const genre = params.get('genre')
    const sort = params.get('sort') ?? 'newest'
    const page = positiveInteger(params, 'page', 1)
    const pageSize = positiveInteger(params, 'pageSize', 20, 50)

    if (hasRepeatedParameter(params, ['q', 'grade', 'genre', 'sort', 'page', 'pageSize'])) {
      return badRequest('목록 쿼리는 항목별로 하나만 제공해 주세요.')
    }
    if (page === null || pageSize === null || !['newest', 'oldest'].includes(sort)) {
      return badRequest('유효하지 않은 page, pageSize 또는 sort입니다.')
    }
    if ((grade !== null && !grades.includes(grade)) || (genre !== null && !genres.includes(genre))) {
      return badRequest('유효하지 않은 등급 또는 장르입니다.')
    }

    let items = searchItems(mockInventory, keyword).filter((item) => item.visibleQuantity > 0)
    if (grade !== null) items = items.filter((item) => item.card.grade === grade)
    if (genre !== null) items = items.filter((item) => item.card.genre === genre)

    items.sort((left, right) => {
      const primary = new Date(left.lastAcquiredAt).getTime() - new Date(right.lastAcquiredAt).getTime()
      // 갤러리의 동률 ID는 newest/oldest 모두 오름차순이다.
      return (sort === 'oldest' ? primary : -primary) || compareIds(left.inventoryId, right.inventoryId)
    })
    if (mockConfig.scenario === 'empty') items = []

    const startIndex = (page - 1) * pageSize
    const pageItems = items.slice(startIndex, startIndex + pageSize).map((item) => ({
      inventoryId: item.inventoryId,
      card: item.card,
      visibleQuantity: item.visibleQuantity,
      pendingExchangeQuantity: item.pendingExchangeQuantity,
      availableQuantity: item.availableQuantity,
    }))

    return HttpResponse.json({
      data: { items: pageItems, page, pageSize, totalItems: items.length },
    })
  }),
]
