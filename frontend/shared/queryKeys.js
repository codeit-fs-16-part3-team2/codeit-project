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
    detail: (listingId) => [...listings, 'detail', listingId],
  },
  inventory: {
    all: inventory,
    list: (params = {}) => [...inventory, params],
    sell: [...inventory, 'sell'],
    exchange: [...inventory, 'exchange'],
  },
  sales: {
    all: sales,
    list: (params = {}) => [...sales, params],
  },
  exchangeOffers: (listingId) => [...member, 'exchangeOffers', listingId],
  notifications: {
    all: notifications,
    // 페이지 번호는 pageParam으로 전달하고 단일 페이지 캐시와 구분한다.
    infinite: ({ userId, pageSize = 20 } = {}) => [
      ...notifications,
      'infinite',
      { userId, pageSize },
    ],
    list: ({ page = 1, pageSize = 20 } = {}) => [
      ...notifications,
      { page, pageSize },
    ],
  },
  pointBox: [...member, 'pointBox'],
}
