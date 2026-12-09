import { NOTIFICATION_TYPES } from '../constants/notificationTypes'

const NOTIFICATION_ROUTES = {
  [NOTIFICATION_TYPES.EXCHANGE_OFFER_RECEIVED]: '/my-sales',
  [NOTIFICATION_TYPES.EXCHANGE_APPROVED]: '/my-gallery',
  [NOTIFICATION_TYPES.EXCHANGE_REJECTED]: null,
  [NOTIFICATION_TYPES.PURCHASE_COMPLETED]: '/my-gallery',
  [NOTIFICATION_TYPES.SALE_COMPLETED]: '/my-sales',
  [NOTIFICATION_TYPES.SOLD_OUT]: '/my-sales',
  [NOTIFICATION_TYPES.LISTING_CANCELED]: null,
}

export function getNotificationHref(type) {
  return Object.hasOwn(NOTIFICATION_ROUTES, type)
    ? NOTIFICATION_ROUTES[type]
    : null
}
