import http from 'k6/http';
import encoding from 'k6/encoding';
import exec from 'k6/execution';
import { check } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const BASE_URL = (__ENV.BASE_URL || 'http://localhost:10000').replace(/\/$/, '');
const WEB_ORIGIN = __ENV.WEB_ORIGIN || 'http://localhost:3000';
const SELLER_EMAIL = 'seed-seller@example.com';
const SELLER_PASSWORD =
  __ENV.PHOTO_SEED_SELLER_PASSWORD || 'SeedPassword1!';
const TEST_PASSWORD = 'PurchaseLoadTest123!';
const VUS = 100;
const RESOURCE_COUNT = 10;
const CONTENTION_USER_COUNT = 10;
const VUS_PER_RESOURCE = VUS / RESOURCE_COUNT;
const VUS_PER_CONTENTION_USER = VUS / CONTENTION_USER_COUNT;
const STOCK_FOR_CONTENTION = 10;
const TEST_PNG = encoding.b64decode(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r9sAAAAASUVORK5CYII=',
);

const contentionSuccesses = new Counter('purchase_contention_successes');
const contentionConflicts = new Counter('purchase_contention_conflicts');
const contentionPostconditions = new Rate(
  'purchase_contention_postconditions',
);
const tenListingSuccesses = new Counter('purchase_ten_listing_successes');
const tenListingConflicts = new Counter('purchase_ten_listing_conflicts');
const tenListingResponseTime = new Trend(
  'purchase_ten_listing_response_time',
  true,
);
const tenListingPostconditions = new Rate(
  'purchase_ten_listing_postconditions',
);
const singleListingSuccesses = new Counter('purchase_single_listing_successes');
const singleListingConflicts = new Counter('purchase_single_listing_conflicts');
const singleListingResponseTime = new Trend(
  'purchase_single_listing_response_time',
  true,
);
const singleListingPostconditions = new Rate(
  'purchase_single_listing_postconditions',
);

http.setResponseCallback(http.expectedStatuses(200, 201, 409));

export const options = {
  scenarios: {
    lock_contention: {
      exec: 'lockContention',
      executor: 'per-vu-iterations',
      vus: VUS,
      iterations: 1,
      maxDuration: '30s',
      gracefulStop: '0s',
      startTime: '0s',
    },
    normal_load_ten_listings: {
      exec: 'normalLoadTenListings',
      executor: 'per-vu-iterations',
      vus: VUS,
      iterations: 1,
      maxDuration: '30s',
      gracefulStop: '0s',
      startTime: '31s',
    },
    normal_load_single_listing: {
      exec: 'normalLoadSingleListing',
      executor: 'per-vu-iterations',
      vus: VUS,
      iterations: 1,
      maxDuration: '30s',
      gracefulStop: '0s',
      startTime: '62s',
    },
  },
  summaryTrendStats: ['min', 'avg', 'max', 'p(50)', 'p(95)', 'p(99)'],
  thresholds: {
    http_req_failed: ['rate == 0'],
    purchase_contention_successes: ['count == 10'],
    purchase_contention_conflicts: ['count == 90'],
    purchase_contention_postconditions: ['rate == 1'],
    purchase_ten_listing_successes: ['count == 10'],
    purchase_ten_listing_conflicts: ['count == 90'],
    purchase_ten_listing_postconditions: ['rate == 1'],
    purchase_single_listing_successes: ['count == 10'],
    purchase_single_listing_conflicts: ['count == 90'],
    purchase_single_listing_postconditions: ['rate == 1'],
  },
};

function cookieHeaders(sessionToken, includeOrigin = false) {
  const headers = { Cookie: `session=${sessionToken}` };
  if (includeOrigin) {
    headers.Origin = WEB_ORIGIN;
  }
  return headers;
}

function signupAccount(prefix, index) {
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const jar = new http.CookieJar();
  const response = http.post(
    `${BASE_URL}/api/auth/signup`,
    JSON.stringify({
      email: `${prefix}-${index}-${nonce}@example.com`,
      nickname: `k${nonce.replace(/[^a-z0-9]/gi, '').slice(-11)}`,
      password: TEST_PASSWORD,
      passwordConfirmation: TEST_PASSWORD,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        Origin: WEB_ORIGIN,
      },
      jar,
    },
  );

  const sessionToken = response.cookies.session?.[0]?.value;
  if (response.status !== 201 || !sessionToken) {
    throw new Error(
      `Test account signup failed with status ${response.status}: ${response.body}`,
    );
  }

  return sessionToken;
}

function login(email, password) {
  const jar = new http.CookieJar();
  const response = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email, password }),
    {
      headers: {
        'Content-Type': 'application/json',
        Origin: WEB_ORIGIN,
      },
      jar,
    },
  );

  const sessionToken = response.cookies.session?.[0]?.value;
  if (response.status !== 200 || !sessionToken) {
    throw new Error(
      `Login failed with status ${response.status}: ${response.body}`,
    );
  }

  return sessionToken;
}

function getMyInventory(sessionToken) {
  const response = http.get(
    `${BASE_URL}/api/me/inventory?page=1&pageSize=50`,
    { headers: cookieHeaders(sessionToken) },
  );
  if (response.status !== 200) {
    throw new Error(
      `Inventory lookup failed with status ${response.status}: ${response.body}`,
    );
  }
  return response.json('data.items');
}

function createListing(sessionToken, inventoryId, quantity, unitPrice) {
  const response = http.post(
    `${BASE_URL}/api/listings`,
    JSON.stringify({ inventoryId, quantity, unitPrice }),
    {
      headers: {
        ...cookieHeaders(sessionToken, true),
        'Content-Type': 'application/json',
      },
    },
  );

  if (response.status !== 201) {
    throw new Error(
      `Listing creation failed with status ${response.status}: ${response.body}`,
    );
  }
  return response.json('data.id');
}

function createContentionCard(sessionToken, name) {
  const response = http.post(
    `${BASE_URL}/api/me/photocards`,
    {
      image: http.file(TEST_PNG, `${name}.png`, 'image/png'),
      name,
      minimumPrice: '1',
      grade: 'COMMON',
      issuedQuantity: String(STOCK_FOR_CONTENTION),
      genre: '기타',
      description: 'Temporary card for purchase load testing.',
    },
    { headers: cookieHeaders(sessionToken, true) },
  );

  if (response.status !== 201) {
    throw new Error(
      `Test card creation failed with status ${response.status}: ${response.body}`,
    );
  }
  return response.json('data.inventory.inventoryId');
}

export function setup() {
  const contentionSeller = signupAccount('k6-contention-seller', 0);
  const cardName = `k6-purchase-${Date.now()}`;
  const contentionInventoryId = createContentionCard(
    contentionSeller,
    cardName,
  );
  const contentionListingId = createListing(
    contentionSeller,
    contentionInventoryId,
    STOCK_FOR_CONTENTION,
    1,
  );
  const singleListingInventoryId = createContentionCard(
    contentionSeller,
    `k6-purchase-single-${Date.now()}`,
  );
  const singleListingId = createListing(
    contentionSeller,
    singleListingInventoryId,
    STOCK_FOR_CONTENTION,
    1,
  );

  const seedSeller = login(SELLER_EMAIL, SELLER_PASSWORD);
  const sellerInventories = getMyInventory(seedSeller);
  const inventoryUnits = [];

  for (const item of sellerInventories) {
    if (item.card.minimumPrice > 9) {
      continue;
    }
    for (
      let count = 0;
      count < item.availableQuantity && inventoryUnits.length < RESOURCE_COUNT;
      count += 1
    ) {
      inventoryUnits.push(item);
    }
    if (inventoryUnits.length === RESOURCE_COUNT) {
      break;
    }
  }

  if (inventoryUnits.length < RESOURCE_COUNT) {
    throw new Error(
      'Prepare at least ten available seed-seller cards priced at 9 points or less.',
    );
  }

  const normalListings = inventoryUnits.map((item) => ({
    listingId: createListing(
      seedSeller,
      item.inventoryId,
      1,
      item.card.minimumPrice,
    ),
    unitPrice: item.card.minimumPrice,
  }));
  const contentionBuyers = [];
  for (let index = 0; index < CONTENTION_USER_COUNT; index += 1) {
    contentionBuyers.push(signupAccount('k6-contention-buyer', index));
  }
  const normalBuyers = [];
  for (let index = 0; index < VUS; index += 1) {
    normalBuyers.push(signupAccount('k6-normal-buyer', index));
  }

  return {
    contentionSeller,
    contentionListingId,
    singleListingId,
    contentionBuyers,
    seedSeller,
    normalListings,
    normalBuyers,
  };
}

function postPurchase(listingId, sessionToken, expectedUnitPrice) {
  return http.post(
    `${BASE_URL}/api/listings/${listingId}/purchases`,
    JSON.stringify({ quantity: 1, expectedUnitPrice }),
    {
      headers: {
        ...cookieHeaders(sessionToken, true),
        'Content-Type': 'application/json',
      },
    },
  );
}

function recordOutcome(response, successes, conflicts, expectedUnitPrice) {
  const succeeded = response.status === 201;
  const soldOutConflict =
    response.status === 409 &&
    response.json('error.code') === 'LISTING_UNAVAILABLE';

  successes.add(succeeded ? 1 : 0);
  conflicts.add(soldOutConflict ? 1 : 0);

  check(response, {
    'purchase succeeds or reports sold out': () =>
      succeeded || soldOutConflict,
    'successful purchase records one unit at the expected price': () =>
      !succeeded ||
      (response.json('data.quantity') === 1 &&
        response.json('data.unitPrice') === expectedUnitPrice &&
        response.json('data.totalPrice') === expectedUnitPrice),
  });
}

export function lockContention(data) {
  const vuIndex = (exec.vu.idInTest - 1) % VUS;
  const buyerIndex = Math.floor(vuIndex / VUS_PER_CONTENTION_USER);
  const response = postPurchase(
    data.contentionListingId,
    data.contentionBuyers[buyerIndex],
    1,
  );

  recordOutcome(response, contentionSuccesses, contentionConflicts, 1);
}

export function normalLoadTenListings(data) {
  const vuIndex = (exec.vu.idInTest - 1) % VUS;
  const listingIndex = Math.floor(vuIndex / VUS_PER_RESOURCE);
  const response = postPurchase(
    data.normalListings[listingIndex].listingId,
    data.normalBuyers[vuIndex],
    data.normalListings[listingIndex].unitPrice,
  );
  recordOutcome(
    response,
    tenListingSuccesses,
    tenListingConflicts,
    data.normalListings[listingIndex].unitPrice,
  );

  tenListingResponseTime.add(response.timings.duration);
}

export function normalLoadSingleListing(data) {
  const vuIndex = (exec.vu.idInTest - 1) % VUS;
  const response = postPurchase(
    data.singleListingId,
    data.normalBuyers[vuIndex],
    1,
  );

  recordOutcome(
    response,
    singleListingSuccesses,
    singleListingConflicts,
    1,
  );
  singleListingResponseTime.add(response.timings.duration);
}

export function teardown(data) {
  const contentionListing = http.get(
    `${BASE_URL}/api/listings/${data.contentionListingId}`,
    { headers: cookieHeaders(data.contentionSeller) },
  );
  const contentionSoldOut =
    contentionListing.status === 200 &&
    contentionListing.json('data.status') === 'SOLD_OUT' &&
    contentionListing.json('data.remainingQuantity') === 0;
  contentionPostconditions.add(contentionSoldOut);
  check(contentionListing, {
    'contention listing is sold out with no remaining stock': () =>
      contentionSoldOut,
  });

  const normalListingResponses = data.normalListings.map((listing) =>
    http.get(`${BASE_URL}/api/listings/${listing.listingId}`, {
      headers: cookieHeaders(data.seedSeller),
    }),
  );
  const normalListingsSoldOut = normalListingResponses.every(
    (response) =>
      response.status === 200 &&
      response.json('data.status') === 'SOLD_OUT' &&
      response.json('data.remainingQuantity') === 0,
  );
  tenListingPostconditions.add(normalListingsSoldOut);
  check(normalListingResponses, {
    'all ten normal-load listings are sold out': () => normalListingsSoldOut,
  });

  const singleListingResponse = http.get(
    `${BASE_URL}/api/listings/${data.singleListingId}`,
    { headers: cookieHeaders(data.contentionSeller) },
  );
  const singleListingSoldOut =
    singleListingResponse.status === 200 &&
    singleListingResponse.json('data.status') === 'SOLD_OUT' &&
    singleListingResponse.json('data.remainingQuantity') === 0;
  singleListingPostconditions.add(singleListingSoldOut);
  check(singleListingResponse, {
    'single normal-load listing is sold out': () => singleListingSoldOut,
  });
}
