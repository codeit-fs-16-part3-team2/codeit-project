import http from 'k6/http';
import { check } from 'k6';
import { Counter, Rate } from 'k6/metrics';

const BASE_URL = (__ENV.BASE_URL || 'http://localhost:10000').replace(/\/$/, '');
const WEB_ORIGIN = __ENV.WEB_ORIGIN || 'http://localhost:3000';
const SELLER_EMAIL = 'seed-seller@example.com';
const SELLER_PASSWORD =
  __ENV.PHOTO_SEED_SELLER_PASSWORD || 'SeedPassword1!';
const PASSWORD = 'ExchangeTest123!';

const exchangeApprovalWinners = new Counter('exchange_approval_winners');
const purchaseWinners = new Counter('purchase_winners');
const listingUnavailableConflicts = new Counter(
  'listing_unavailable_conflicts',
);
const alreadyResolvedConflicts = new Counter('exchange_already_resolved_conflicts');
const successfulRequests = new Counter('exchange_purchase_successes');
const rejectedRequests = new Counter('exchange_purchase_rejections');
const conflictRequests = new Counter('exchange_purchase_conflicts');
const postconditions = new Rate('exchange_purchase_postconditions');

http.setResponseCallback(http.expectedStatuses(200, 201, 409));

export const options = {
  scenarios: {
    last_unit_purchase_vs_exchange_approval: {
      executor: 'per-vu-iterations',
      vus: 2,
      iterations: 1,
      maxDuration: '30s',
    },
  },
  thresholds: {
    exchange_approval_winners: ['count <= 1'],
    purchase_winners: ['count <= 1'],
    exchange_purchase_successes: ['count == 1'],
    exchange_purchase_rejections: ['count == 1'],
    exchange_purchase_conflicts: ['count == 1'],
    listing_unavailable_conflicts: ['count <= 1'],
    exchange_already_resolved_conflicts: ['count <= 1'],
    exchange_purchase_postconditions: ['rate == 1'],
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

  if (response.status !== 200) {
    throw new Error(`Login failed with status ${response.status}: ${response.body}`);
  }

  const sessionToken = response.cookies.session?.[0]?.value;
  if (!sessionToken) {
    throw new Error('Login succeeded without a session cookie.');
  }

  return sessionToken;
}

function signup(prefix) {
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `${prefix}-${nonce}@example.com`;
  const nicknameSuffix = nonce.replace(/[^a-z0-9]/gi, '').slice(-8);
  const nickname = `${prefix.slice(0, 4)}${nicknameSuffix}`.slice(0, 12);
  const jar = new http.CookieJar();
  const response = http.post(
    `${BASE_URL}/api/auth/signup`,
    JSON.stringify({
      email,
      nickname,
      password: PASSWORD,
      passwordConfirmation: PASSWORD,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        Origin: WEB_ORIGIN,
      },
      jar,
    },
  );

  if (response.status !== 201) {
    throw new Error(`Signup failed with status ${response.status}: ${response.body}`);
  }

  const sessionToken = response.cookies.session?.[0]?.value;
  if (!sessionToken) {
    throw new Error('Signup succeeded without a session cookie.');
  }

  return { email, sessionToken };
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

function createListing(sessionToken, inventoryId, unitPrice) {
  const response = http.post(
    `${BASE_URL}/api/listings`,
    JSON.stringify({
      inventoryId,
      quantity: 1,
      unitPrice,
    }),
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

  return JSON.parse(response.body).data;
}

export function setup() {
  const sellerSession = login(SELLER_EMAIL, SELLER_PASSWORD);
  const sellerInventories = getMyInventory(sellerSession);

  const firstInventory = sellerInventories.find(
    (item) => item.availableQuantity > 0,
  );
  if (!firstInventory) {
    throw new Error('No available seed-seller inventory for the test listing.');
  }

  const secondInventory = sellerInventories.find(
    (item) =>
      item.availableQuantity > 0 &&
      item.card.id !== firstInventory.card.id,
  );
  if (!secondInventory) {
    throw new Error(
      'No different seed-seller card inventory is available for the exchange offer.',
    );
  }

  const listingA = createListing(
    sellerSession,
    firstInventory.inventoryId,
    firstInventory.card.minimumPrice,
  );
  const listingB = createListing(
    sellerSession,
    secondInventory.inventoryId,
    secondInventory.card.minimumPrice,
  );

  const proposer = signup('k6exchange');
  const purchaser = signup('k6buyer');

  const proposerBuyResponse = http.post(
    `${BASE_URL}/api/listings/${listingB.id}/purchases`,
    JSON.stringify({
      quantity: 1,
      expectedUnitPrice: listingB.unitPrice,
    }),
    {
      headers: {
        ...cookieHeaders(proposer.sessionToken, true),
        'Content-Type': 'application/json',
      },
    },
  );
  if (proposerBuyResponse.status !== 201) {
    throw new Error(
      `Could not prepare the proposer card (${proposerBuyResponse.status}): ${proposerBuyResponse.body}`,
    );
  }

  const proposerInventory = getMyInventory(proposer.sessionToken).find(
    (item) => item.card.id === listingB.card.id,
  );
  if (!proposerInventory || proposerInventory.availableQuantity < 1) {
    throw new Error(
      'The proposer does not have an available offered card for the exchange.',
    );
  }

  const offerResponse = http.post(
    `${BASE_URL}/api/listings/${listingA.id}/exchange-offers`,
    JSON.stringify({ offeredInventoryId: proposerInventory.inventoryId }),
    {
      headers: {
        ...cookieHeaders(proposer.sessionToken, true),
        'Content-Type': 'application/json',
      },
    },
  );
  if (offerResponse.status !== 201) {
    throw new Error(
      `Could not create the test exchange offer (${offerResponse.status}): ${offerResponse.body}`,
    );
  }

  const offer = JSON.parse(offerResponse.body).data;

  return {
    sellerSession,
    proposerSession: proposer.sessionToken,
    purchaserSession: purchaser.sessionToken,
    listingId: listingA.id,
    listingCardId: listingA.card.id,
    offeredCardId: listingB.card.id,
    offerId: offer.id,
    unitPrice: listingA.unitPrice,
    sellerListingInventoryId: firstInventory.inventoryId,
    sellerOfferedInventoryInitial: secondInventory.visibleQuantity,
  };
}

export default function (data) {
  let response;

  if (__VU === 1) {
    response = http.post(
      `${BASE_URL}/api/listings/${data.listingId}/purchases`,
      JSON.stringify({
        quantity: 1,
        expectedUnitPrice: data.unitPrice,
      }),
      {
        headers: {
          ...cookieHeaders(data.purchaserSession, true),
          'Content-Type': 'application/json',
        },
      },
    );

    purchaseWinners.add(response.status === 201 ? 1 : 0);
  } else {
    response = http.post(
      `${BASE_URL}/api/exchange-offers/${data.offerId}/approve`,
      null,
      {
        headers: cookieHeaders(data.sellerSession, true),
      },
    );

    exchangeApprovalWinners.add(response.status === 200 ? 1 : 0);
  }

  let errorCode;
  if (response.status === 409) {
    errorCode = JSON.parse(response.body).error?.code;
  }

  if (response.status === 200 || response.status === 201) {
    successfulRequests.add(1);
  } else if (response.status === 409) {
    rejectedRequests.add(1);
    conflictRequests.add(1);
  }

  listingUnavailableConflicts.add(
    response.status === 409 && errorCode === 'LISTING_UNAVAILABLE' ? 1 : 0,
  );
  alreadyResolvedConflicts.add(
    response.status === 409 && errorCode === 'EXCHANGE_ALREADY_RESOLVED'
      ? 1
      : 0,
  );

  check(response, {
    'concurrent winner succeeds or loser reports a listing conflict': () =>
      response.status === 201 ||
      response.status === 200 ||
      (response.status === 409 &&
        (errorCode === 'LISTING_UNAVAILABLE' ||
          errorCode === 'EXCHANGE_ALREADY_RESOLVED')),
  });
}

export function teardown(data) {
  const listingResponse = http.get(
    `${BASE_URL}/api/listings/${data.listingId}`,
    { headers: cookieHeaders(data.sellerSession) },
  );
  const sellerInventories = getMyInventory(data.sellerSession);
  const purchaserInventories = getMyInventory(data.purchaserSession);
  const proposerInventories = getMyInventory(data.proposerSession);

  let listingSoldOut = false;
  if (listingResponse.status === 200) {
    const listing = JSON.parse(listingResponse.body).data;
    listingSoldOut =
      listing.status === 'SOLD_OUT' && listing.remainingQuantity === 0;
  }

  const purchaserHasListingCard =
    purchaserInventories.some(
      (item) =>
        item.card.id === data.listingCardId &&
        item.visibleQuantity >= 1,
    );
  const sellerHasOfferedCard = sellerInventories.some(
    (item) =>
      item.card.id === data.offeredCardId &&
      item.visibleQuantity >= 1,
  );
  const proposerHasListingCard = proposerInventories.some(
    (item) =>
      item.card.id === data.listingCardId &&
      item.visibleQuantity >= 1,
  );

  const purchaseWon = purchaserHasListingCard &&
    !sellerHasOfferedCard &&
    !proposerHasListingCard;
  const approvalWon = sellerHasOfferedCard &&
    proposerHasListingCard &&
    !purchaserHasListingCard;
  const exactlyOneWinnerState = purchaseWon || approvalWon;

  const allPostconditionsMet =
    listingSoldOut && exactlyOneWinnerState;

  postconditions.add(allPostconditionsMet);

  check(null, {
    'listing is sold out after one concurrent winner': () => listingSoldOut,
    'exactly one purchase or exchange approval state is observable': () =>
      exactlyOneWinnerState,
  });
}
