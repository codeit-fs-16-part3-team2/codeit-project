import http from 'k6/http';
import { check } from 'k6';
import { Counter, Rate } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:10000';
const WEB_ORIGIN = __ENV.WEB_ORIGIN || 'http://localhost:3000';
const SELLER_EMAIL = 'seed-seller@example.com';
const SELLER_PASSWORD =
  __ENV.PHOTO_SEED_SELLER_PASSWORD || 'SeedPassword1!';
const BUYER_EMAIL = __ENV.TEST_EMAIL || 'seed-buyer@example.com';
const BUYER_PASSWORD = __ENV.TEST_PASSWORD || 'SeedPassword1!';

const purchaseWinners = new Counter('purchase_winners');
const soldOutConflicts = new Counter('purchase_sold_out_conflicts');
const postconditions = new Rate('purchase_postconditions');

http.setResponseCallback(http.expectedStatuses(200, 201, 409));

export const options = {
  scenarios: {
    concurrent_last_unit_purchase: {
      executor: 'per-vu-iterations',
      vus: 2,
      iterations: 1,
      maxDuration: '30s',
    },
  },
  thresholds: {
    purchase_winners: ['count == 1'],
    purchase_sold_out_conflicts: ['count == 1'],
    purchase_postconditions: ['rate == 1'],
  },
};

function cookieHeaders(sessionToken, includeOrigin = false) {
  const headers = { Cookie: `session=${sessionToken}` };
  if (includeOrigin) {
    headers.Origin = WEB_ORIGIN;
  }
  return headers;
}

function login(email, password) {
  const loginJar = new http.CookieJar();
  const response = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email, password }),
    {
      headers: {
        'Content-Type': 'application/json',
        Origin: WEB_ORIGIN,
      },
      jar: loginJar,
    },
  );

  if (response.status !== 200) {
    throw new Error(`Login failed with status ${response.status}: ${response.body}`);
  }

  const sessionToken = response.cookies.session?.[0]?.value;
  if (!sessionToken) {
    throw new Error('Login succeeded without a session cookie.');
  }

  return sessionToken;
}

function getMyInventory(sessionToken) {
  const response = http.get(
    `${BASE_URL}/api/me/inventory?page=1&pageSize=50`,
    { headers: cookieHeaders(sessionToken) },
  );
  if (response.status !== 200) {
    throw new Error(`Inventory lookup failed with status ${response.status}: ${response.body}`);
  }
  return JSON.parse(response.body).data.items;
}

export function setup() {
  if (BUYER_EMAIL.toLowerCase() === SELLER_EMAIL.toLowerCase()) {
    throw new Error('The buyer account must be different from the seed seller.');
  }

  const buyerSession = login(BUYER_EMAIL, BUYER_PASSWORD);
  const buyerResponse = http.get(`${BASE_URL}/api/me`, {
    headers: cookieHeaders(buyerSession),
  });
  if (buyerResponse.status !== 200) {
    throw new Error(`Buyer account lookup failed with status ${buyerResponse.status}: ${buyerResponse.body}`);
  }
  const buyerPointBalance = JSON.parse(buyerResponse.body).data.pointBalance;

  const sellerSession = login(SELLER_EMAIL, SELLER_PASSWORD);
  const sellerResponse = http.get(`${BASE_URL}/api/me`, {
    headers: cookieHeaders(sellerSession),
  });
  if (sellerResponse.status !== 200) {
    throw new Error(`Seller account lookup failed with status ${sellerResponse.status}: ${sellerResponse.body}`);
  }
  const sellerPointBalance = JSON.parse(sellerResponse.body).data.pointBalance;

  const sellerInventories = getMyInventory(sellerSession);
  const inventory = sellerInventories.find(
    (item) =>
      item.availableQuantity > 0 &&
      item.card.minimumPrice <= buyerPointBalance,
  );
  if (!inventory) {
    throw new Error(
      'No seller inventory is available at a price the buyer can afford. Prepare a local test seller inventory and buyer balance.',
    );
  }

  const buyerInventories = getMyInventory(buyerSession);
  const buyerVisibleQuantity =
    buyerInventories.find((item) => item.card.id === inventory.card.id)?.visibleQuantity ?? 0;

  const createListingResponse = http.post(
    `${BASE_URL}/api/listings`,
    JSON.stringify({
      inventoryId: inventory.inventoryId,
      quantity: 1,
      unitPrice: inventory.card.minimumPrice,
    }),
    {
      headers: {
        ...cookieHeaders(sellerSession, true),
        'Content-Type': 'application/json',
      },
    },
  );
  if (createListingResponse.status !== 201) {
    throw new Error(
      `Could not create the one-item test listing (${createListingResponse.status}): ${createListingResponse.body}`,
    );
  }

  const listingId = JSON.parse(createListingResponse.body).data.id;
  console.log(
    `Prepared one-item listing ${listingId} at ${inventory.card.minimumPrice} points.`,
  );

  return {
    buyerSession,
    buyerPointBalance,
    buyerVisibleQuantity,
    sellerSession,
    sellerPointBalance,
    sellerVisibleQuantity: inventory.visibleQuantity,
    inventoryId: inventory.inventoryId,
    photoCardId: inventory.card.id,
    listingId,
    unitPrice: inventory.card.minimumPrice,
  };
}

export default function (data) {
  const response = http.post(
    `${BASE_URL}/api/listings/${data.listingId}/purchases`,
    JSON.stringify({ quantity: 1, expectedUnitPrice: data.unitPrice }),
    {
      headers: {
        ...cookieHeaders(data.buyerSession, true),
        'Content-Type': 'application/json',
      },
    },
  );

  purchaseWinners.add(response.status === 201 ? 1 : 0);

  let responseBody;
  if (response.status === 201 || response.status === 409) {
    responseBody = JSON.parse(response.body);
  }

  const wonPurchase = response.status === 201;
  const lostToSoldOut =
    response.status === 409 &&
    responseBody?.error?.code === 'LISTING_UNAVAILABLE';
  soldOutConflicts.add(lostToSoldOut ? 1 : 0);

  check(response, {
    'request either buys the last item or sees it sold out': () =>
      wonPurchase || lostToSoldOut,
  });

  if (wonPurchase) {
    check(responseBody.data, {
      'successful receipt records one item and zero remaining': (receipt) =>
        receipt.quantity === 1 &&
        receipt.unitPrice === data.unitPrice &&
        receipt.totalPrice === data.unitPrice &&
        receipt.listingRemainingQuantity === 0,
    });
  }
}

export function teardown(data) {
  const listingResponse = http.get(
    `${BASE_URL}/api/listings/${data.listingId}`,
    { headers: cookieHeaders(data.buyerSession) },
  );
  const buyerResponse = http.get(`${BASE_URL}/api/me`, {
    headers: cookieHeaders(data.buyerSession),
  });
  const sellerResponse = http.get(`${BASE_URL}/api/me`, {
    headers: cookieHeaders(data.sellerSession),
  });
  const sellerInventories = getMyInventory(data.sellerSession);
  const buyerInventories = getMyInventory(data.buyerSession);

  if (
    listingResponse.status !== 200 ||
    buyerResponse.status !== 200 ||
    sellerResponse.status !== 200
  ) {
    postconditions.add(false);
    check(null, {
      'final state endpoints return 200': () =>
        listingResponse.status === 200 &&
        buyerResponse.status === 200 &&
        sellerResponse.status === 200,
    });
    return;
  }

  const listing = JSON.parse(listingResponse.body).data;
  const buyerPointBalance = JSON.parse(buyerResponse.body).data.pointBalance;
  const sellerPointBalance = JSON.parse(sellerResponse.body).data.pointBalance;
  const sellerVisibleQuantity =
    sellerInventories.find((item) => item.inventoryId === data.inventoryId)?.visibleQuantity ?? 0;
  const buyerVisibleQuantity =
    buyerInventories.find((item) => item.card.id === data.photoCardId)?.visibleQuantity ?? 0;

  const listingSoldOut =
    listing.status === 'SOLD_OUT' && listing.remainingQuantity === 0;
  const buyerChargedOnce =
    buyerPointBalance === data.buyerPointBalance - data.unitPrice;
  const sellerCreditedOnce =
    sellerPointBalance === data.sellerPointBalance + data.unitPrice;
  const sellerInventoryReducedOnce =
    sellerVisibleQuantity === data.sellerVisibleQuantity - 1;
  const buyerInventoryIncreasedOnce =
    buyerVisibleQuantity === data.buyerVisibleQuantity + 1;
  const allPostconditionsMet =
    listingSoldOut &&
    buyerChargedOnce &&
    sellerCreditedOnce &&
    sellerInventoryReducedOnce &&
    buyerInventoryIncreasedOnce;

  postconditions.add(allPostconditionsMet);
  check(listing, {
    'listing is sold out with no remaining stock': () => listingSoldOut,
  });
  check(buyerPointBalance, {
    'buyer was charged exactly once': () => buyerChargedOnce,
  });
  check(sellerPointBalance, {
    'seller was credited exactly once': () => sellerCreditedOnce,
  });
  check(sellerVisibleQuantity, {
    'seller inventory decreased exactly once': () => sellerInventoryReducedOnce,
  });
  check(buyerVisibleQuantity, {
    'buyer inventory increased exactly once': () => buyerInventoryIncreasedOnce,
  });
}
