const member = ['member']
const listings = [...member, 'listings']
const listingLists = [...listings, 'list']
const inventory = [...member, 'inventory']
const sales = [...member, 'sales']
const notifications = [...member, 'notifications']

export const queryKeys = {
  member,
  me: [...member, 'me'],
  listings: {
    lists: listingLists,
    registration: [...listings, 'registration'],
    // 무한 스크롤의 cursor는 pageParam으로 전달한다.
    list: ({ q, filterBy, filterValue, sort, limit } = {}) => [
      ...listingLists,
      { q, filterBy, filterValue, sort, limit },
    ],
    suggestions: (params) => [...listingLists, 'suggestions', params],
    detail: (listingId) => [...listings, 'detail', listingId],
  },
  inventory: {
    all: inventory,
    list: (params = {}) => [...inventory, params],
    suggestions: (params) => [...inventory, 'suggestions', params],
    summary: [...inventory, 'summary'],
    sell: [...inventory, 'sell'],
    exchange: [...inventory, 'exchange'],
  },
  sales: {
    all: sales,
    list: (params = {}) => [...sales, params],
    summary: [...sales, 'summary'],
  },
  exchangeOffers: (listingId) => [...member, 'exchangeOffers', listingId],
  notifications: {
    all: notifications,
    list: ({ userId, page = 1, pageSize = 20 } = {}) => [
      ...notifications,
      { userId, page, pageSize },
    ],
  },
  pointBox: [...member, 'pointBox'],
}
