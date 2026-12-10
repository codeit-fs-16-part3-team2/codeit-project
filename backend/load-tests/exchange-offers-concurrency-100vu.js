import http from 'k6/http';
import encoding from 'k6/encoding';
import exec from 'k6/execution';
import { check, sleep } from 'k6';
import { Counter, Rate, Trend } from 'k6/metrics';

const VU_COUNT = 100;
const LISTING_COUNT = 20;
const USERS_PER_LISTING = VU_COUNT / LISTING_COUNT;
const STOCK_PER_LISTING = 10;
const APPROVAL_VU_COUNT = 20;
const CANCEL_VU_COUNT = 20;
const REJECT_VU_COUNT = 20;
const PENDING_VU_COUNT =
  VU_COUNT - APPROVAL_VU_COUNT - CANCEL_VU_COUNT - REJECT_VU_COUNT;
const BASE_URL = (__ENV.BASE_URL || 'http://localhost:10000').replace(/\/$/, '');
const WEB_ORIGIN = __ENV.WEB_ORIGIN || 'http://localhost:3000';
const TEST_PASSWORD = 'ExchangeLoadTest123!';
const TEST_PNG = encoding.b64decode(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/r9sAAAAASUVORK5CYII=',
);

const offerCreateSuccesses = new Counter('exchange_offer_create_successes');
const sameCardRejections = new Counter('exchange_same_card_rejections');
const offerCancellationSuccesses = new Counter(
  'exchange_offer_cancellation_successes',
);
const offerRejectionSuccesses = new Counter('exchange_offer_rejection_successes');
const offerApprovalSuccesses = new Counter('exchange_offer_approval_successes');
const pendingOffers = new Counter('exchange_pending_offers');
const forbiddenOfferActions = new Counter('exchange_forbidden_offer_actions');
const resolvedOfferRejections = new Counter(
  'exchange_resolved_offer_rejections',
);
const raceSuccesses = new Counter('exchange_race_successes');
const raceConflicts = new Counter('exchange_race_conflicts');
const offerResponseTime = new Trend('exchange_offer_response_time', true);
const raceResponseTime = new Trend('exchange_race_response_time', true);
const postconditions = new Rate('exchange_postconditions');
const racePostconditions = new Rate('exchange_race_postconditions');

http.setResponseCallback(http.expectedStatuses(200, 201, 400, 403, 409));

export const options = {
  setupTimeout: '10m',
  teardownTimeout: '10m',
  scenarios: {
    exchange_workflows_and_last_unit_race: {
      executor: 'per-vu-iterations',
      vus: VU_COUNT,
      iterations: 1,
      maxDuration: '5m',
      gracefulStop: '0s',
    },
  },
  summaryTrendStats: ['min', 'avg', 'p(50)', 'p(95)', 'p(99)', 'max'],
  thresholds: {
    http_req_failed: ['rate == 0'],
    exchange_offer_create_successes: [`count == ${VU_COUNT}`],
    exchange_same_card_rejections: ['count == 1'],
    exchange_offer_cancellation_successes: [`count == ${CANCEL_VU_COUNT}`],
    exchange_offer_rejection_successes: [`count == ${REJECT_VU_COUNT}`],
    exchange_offer_approval_successes: [`count == ${APPROVAL_VU_COUNT}`],
    exchange_pending_offers: [`count == ${PENDING_VU_COUNT}`],
    exchange_forbidden_offer_actions: ['count == 1'],
    exchange_resolved_offer_rejections: [
      `count == ${CANCEL_VU_COUNT + REJECT_VU_COUNT + APPROVAL_VU_COUNT}`,
    ],
    exchange_race_successes: ['count == 1'],
    exchange_race_conflicts: [`count == ${VU_COUNT - 1}`],
    exchange_postconditions: ['rate == 1'],
    exchange_race_postconditions: ['rate == 1'],
  },
};

function cookieHeaders(sessionToken, includeOrigin = false) {
  const headers = { Cookie: `session=${sessionToken}` };
  if (includeOrigin) {
    headers.Origin = WEB_ORIGIN;
  }
  return headers;
}

function signupAccount(nonce, role, index) {
  const suffix = `${nonce}${String(index).padStart(3, '0')}`;
  const email = `k6-${role}-${suffix}@example.com`;
  const nickname = `K${suffix.slice(-11)}`;
  const jar = new http.CookieJar();
  const response = http.post(
    `${BASE_URL}/api/auth/signup`,
    JSON.stringify({
      email,
      nickname,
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
      `Could not create ${role} account ${index}: ${response.status} ${response.body}`,
    );
  }

  return { email, sessionToken };
}

function issueCard(sessionToken, name, issuedQuantity) {
  const response = http.post(
    `${BASE_URL}/api/me/photocards`,
    {
      image: http.file(TEST_PNG, `${name}.png`, 'image/png'),
      name,
      minimumPrice: '0',
      grade: 'COMMON',
      issuedQuantity: String(issuedQuantity),
      genre: '기타',
      description: 'Temporary card for exchange API load testing.',
    },
    { headers: cookieHeaders(sessionToken, true) },
  );

  if (response.status !== 201) {
    throw new Error(
      `Could not issue test card ${name}: ${response.status} ${response.body}`,
    );
  }

  return response.json('data');
}

function createListing(sessionToken, inventoryId, quantity) {
  const response = http.post(
    `${BASE_URL}/api/listings`,
    JSON.stringify({
      inventoryId,
      quantity,
      unitPrice: 0,
      wantedGrade: 'LEGENDARY',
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
      `Could not create test listing: ${response.status} ${response.body}`,
    );
  }

  return response.json('data');
}

function getMyInventory(sessionToken) {
  const response = http.get(
    `${BASE_URL}/api/me/inventory?page=1&pageSize=50`,
    { headers: cookieHeaders(sessionToken) },
  );
  if (response.status !== 200) {
    throw new Error(
      `Inventory lookup failed: ${response.status} ${response.body}`,
    );
  }
  return response.json('data.items');
}

function postOffer(sessionToken, listingId, offeredInventoryId) {
  return http.post(
    `${BASE_URL}/api/listings/${listingId}/exchange-offers`,
    JSON.stringify({ offeredInventoryId }),
    {
      headers: {
        ...cookieHeaders(sessionToken, true),
        'Content-Type': 'application/json',
      },
    },
  );
}

function getListingOffers(sessionToken, listingId) {
  const response = http.get(
    `${BASE_URL}/api/listings/${listingId}/exchange-offers`,
    { headers: cookieHeaders(sessionToken) },
  );
  if (response.status !== 200) {
    throw new Error(
      `Exchange offer lookup failed: ${response.status} ${response.body}`,
    );
  }
  return response.json('data.items');
}

function getMyNotifications(sessionToken) {
  const response = http.get(
    `${BASE_URL}/api/me/notifications?page=1&pageSize=50`,
    { headers: cookieHeaders(sessionToken) },
  );
  if (response.status !== 200) {
    throw new Error(
      `Notification lookup failed: ${response.status} ${response.body}`,
    );
  }
  return response.json('data.items');
}

function makeNonce() {
  return `${Date.now()}${Math.random().toString(36).slice(2, 7)}`;
}

export function setup() {
  const nonce = makeNonce();
  let accountIndex = 0;
  const nextAccount = (role) => {
    accountIndex += 1;
    return signupAccount(nonce, role, accountIndex);
  };

  const listings = [];
  for (let index = 0; index < LISTING_COUNT; index += 1) {
    const seller = nextAccount('seller');
    const card = issueCard(
      seller.sessionToken,
      `k6-exchange-main-${nonce}-${index}`,
      STOCK_PER_LISTING,
    );
    const listing = createListing(
      seller.sessionToken,
      card.inventory.inventoryId,
      STOCK_PER_LISTING,
    );
    listings.push({
      sellerSession: seller.sessionToken,
      listingId: listing.id,
      cardId: card.card.id,
    });
  }

  const users = [];
  for (let index = 0; index < VU_COUNT; index += 1) {
    const account = nextAccount('proposer');
    const card = issueCard(
      account.sessionToken,
      `k6-exchange-offer-${nonce}-${index}`,
      1,
    );
    users.push({
      sessionToken: account.sessionToken,
      inventoryId: card.inventory.inventoryId,
      cardId: card.card.id,
    });
  }

  const targetPurchase = http.post(
    `${BASE_URL}/api/listings/${listings[0].listingId}/purchases`,
    JSON.stringify({
      quantity: 1,
      expectedUnitPrice: 0,
    }),
    {
      headers: {
        ...cookieHeaders(users[0].sessionToken, true),
        'Content-Type': 'application/json',
      },
    },
  );
  if (targetPurchase.status !== 201) {
    throw new Error(
      `Could not prepare same-card validation data: ${targetPurchase.status} ${targetPurchase.body}`,
    );
  }

  const sameCardInventory = getMyInventory(users[0].sessionToken).find(
    (item) => item.card.id === listings[0].cardId,
  );
  if (!sameCardInventory || sameCardInventory.availableQuantity < 1) {
    throw new Error('The same-card validation inventory is not available.');
  }

  const raceSeller = nextAccount('race-seller');
  const raceTargetCard = issueCard(
    raceSeller.sessionToken,
    `k6-exchange-race-target-${nonce}`,
    1,
  );
  const raceListing = createListing(
    raceSeller.sessionToken,
    raceTargetCard.inventory.inventoryId,
    1,
  );

  const raceProposer = nextAccount('race-proposer');
  const raceOfferedCard = issueCard(
    raceProposer.sessionToken,
    `k6-exchange-race-offer-${nonce}`,
    1,
  );
  const raceOfferResponse = postOffer(
    raceProposer.sessionToken,
    raceListing.id,
    raceOfferedCard.inventory.inventoryId,
  );
  if (raceOfferResponse.status !== 201) {
    throw new Error(
      `Could not prepare last-unit race offer: ${raceOfferResponse.status} ${raceOfferResponse.body}`,
    );
  }

  const cancelSeller = nextAccount('cancel-seller');
  const cancelTargetCard = issueCard(
    cancelSeller.sessionToken,
    `k6-exchange-cancel-target-${nonce}`,
    1,
  );
  const cancelListing = createListing(
    cancelSeller.sessionToken,
    cancelTargetCard.inventory.inventoryId,
    1,
  );
  const cancelOfferedCard = issueCard(
    raceProposer.sessionToken,
    `k6-exchange-cancel-offer-${nonce}`,
    1,
  );
  const cancelOfferResponse = postOffer(
    raceProposer.sessionToken,
    cancelListing.id,
    cancelOfferedCard.inventory.inventoryId,
  );
  if (cancelOfferResponse.status !== 201) {
    throw new Error(
      `Could not prepare listing-cancel offer: ${cancelOfferResponse.status} ${cancelOfferResponse.body}`,
    );
  }

  console.log(
    `Prepared ${users.length} VU accounts and ${listings.length + 2} isolated exchange listings.`,
  );
  return {
    listings,
    sameCardInventoryId: sameCardInventory.inventoryId,
    users,
    raceSellerSession: raceSeller.sessionToken,
    raceListingId: raceListing.id,
    raceListingCardId: raceTargetCard.card.id,
    raceProposerSession: raceProposer.sessionToken,
    raceOfferId: raceOfferResponse.json('data.id'),
    raceOfferedCardId: raceOfferedCard.card.id,
    raceOfferedInventoryId: raceOfferedCard.inventory.inventoryId,
    cancelSellerSession: cancelSeller.sessionToken,
    cancelListingId: cancelListing.id,
    cancelProposerSession: raceProposer.sessionToken,
    cancelOfferId: cancelOfferResponse.json('data.id'),
    cancelOfferedInventoryId: cancelOfferedCard.inventory.inventoryId,
  };
}

function verifySameCardRejection(listing, inventoryId, user) {
  const response = postOffer(
    user.sessionToken,
    listing.listingId,
    inventoryId,
  );
  const rejected =
    response.status === 400 &&
    response.json('error.code') === 'SAME_CARD_EXCHANGE_NOT_ALLOWED';
  if (rejected) {
    sameCardRejections.add(1);
  }

  check(response, {
    'same-kind card is rejected with SAME_CARD_EXCHANGE_NOT_ALLOWED': () =>
      rejected,
  });
}

function verifyForbiddenOfferAction(data, user) {
  const response = http.post(
    `${BASE_URL}/api/exchange-offers/${data.raceOfferId}/reject`,
    null,
    { headers: cookieHeaders(user.sessionToken, true) },
  );
  const forbidden =
    response.status === 403 &&
    response.json('error.code') === 'FORBIDDEN';
  if (forbidden) {
    forbiddenOfferActions.add(1);
  }

  check(response, {
    'non-owner cannot reject another listing offer': () => forbidden,
  });
}

function verifyResolvedOfferRejectsRetry(response) {
  const rejected =
    response.status === 409 &&
    response.json('error.code') === 'EXCHANGE_ALREADY_RESOLVED';
  if (rejected) {
    resolvedOfferRejections.add(1);
  }
  postconditions.add(rejected);
  check(response, {
    'resolved exchange offer cannot be processed again': () => rejected,
  });
}

function verifyInventoryQuantity(sessionToken, inventoryId, expectedAvailable) {
  const items = getMyInventory(sessionToken);
  const item = items.find((entry) => entry.inventoryId === inventoryId);
  return Boolean(item && item.availableQuantity === expectedAvailable);
}

export default function (data) {
  const userIndex = exec.vu.idInTest - 1;
  const user = data.users[userIndex];
  const listingIndex = Math.floor(userIndex / USERS_PER_LISTING);
  const listing = data.listings[listingIndex];
  if (!user) {
    throw new Error(`No proposer session mapped to VU ${exec.vu.idInTest}.`);
  }
  if (!listing) {
    throw new Error(`No listing mapped to VU ${exec.vu.idInTest}.`);
  }

  if (userIndex === 0) {
    verifySameCardRejection(listing, data.sameCardInventoryId, user);
    verifyForbiddenOfferAction(data, user);
  }

  const offerResponse = postOffer(
    user.sessionToken,
    listing.listingId,
    user.inventoryId,
  );
  offerResponseTime.add(offerResponse.timings.duration);
  const offerCreated =
    offerResponse.status === 201 &&
    offerResponse.json('data.status') === 'PENDING';
  if (offerCreated) {
    offerCreateSuccesses.add(1);
  }

  check(offerResponse, {
    'different-kind card creates a pending exchange offer': () => offerCreated,
  });
  if (!offerCreated) {
    return;
  }

  const offerId = offerResponse.json('data.id');
  const proposerOffers = getListingOffers(user.sessionToken, listing.listingId);
  const proposerCanSeeOffer = proposerOffers.some(
    (item) => item.id === offerId && item.status === 'PENDING',
  );
  postconditions.add(proposerCanSeeOffer);
  check(proposerOffers, {
    'proposer sees their own pending offer': () => proposerCanSeeOffer,
  });
  const offeredCardReserved = verifyInventoryQuantity(
    user.sessionToken,
    user.inventoryId,
    0,
  );
  postconditions.add(offeredCardReserved);
  check(null, {
    'pending offer reserves one offered card': () => offeredCardReserved,
  });

  if (userIndex < CANCEL_VU_COUNT) {
    const response = http.post(
      `${BASE_URL}/api/exchange-offers/${offerId}/cancel`,
      null,
      { headers: cookieHeaders(user.sessionToken, true) },
    );
    const canceled =
      response.status === 200 &&
      response.json('data.status') === 'CANCELED_BY_PROPOSER';
    if (canceled) {
      offerCancellationSuccesses.add(1);
    }
    postconditions.add(canceled);
    check(response, {
      'proposer cancels their pending offer': () => canceled,
    });
    verifyResolvedOfferRejectsRetry(
      http.post(
        `${BASE_URL}/api/exchange-offers/${offerId}/cancel`,
        null,
        { headers: cookieHeaders(user.sessionToken, true) },
      ),
    );
    const cardReleased = verifyInventoryQuantity(
      user.sessionToken,
      user.inventoryId,
      1,
    );
    postconditions.add(cardReleased);
    check(null, {
      'canceled offer releases the offered card': () => cardReleased,
    });
  } else if (userIndex < CANCEL_VU_COUNT + REJECT_VU_COUNT) {
    const response = http.post(
      `${BASE_URL}/api/exchange-offers/${offerId}/reject`,
      null,
      { headers: cookieHeaders(listing.sellerSession, true) },
    );
    const rejected =
      response.status === 200 && response.json('data.status') === 'REJECTED';
    if (rejected) {
      offerRejectionSuccesses.add(1);
    }
    postconditions.add(rejected);
    check(response, {
      'seller rejects a pending offer': () => rejected,
    });
    verifyResolvedOfferRejectsRetry(
      http.post(
        `${BASE_URL}/api/exchange-offers/${offerId}/reject`,
        null,
        { headers: cookieHeaders(listing.sellerSession, true) },
      ),
    );
    const cardReleased = verifyInventoryQuantity(
      user.sessionToken,
      user.inventoryId,
      1,
    );
    postconditions.add(cardReleased);
    check(null, {
      'rejected offer releases the offered card': () => cardReleased,
    });
  } else if (
    userIndex < CANCEL_VU_COUNT + REJECT_VU_COUNT + APPROVAL_VU_COUNT
  ) {
    const response = http.post(
      `${BASE_URL}/api/exchange-offers/${offerId}/approve`,
      null,
      { headers: cookieHeaders(listing.sellerSession, true) },
    );
    const approved =
      response.status === 200 && response.json('data.status') === 'APPROVED';
    if (approved) {
      offerApprovalSuccesses.add(1);
    }
    postconditions.add(approved);
    check(response, {
      'seller approves a pending offer': () => approved,
    });
    verifyResolvedOfferRejectsRetry(
      http.post(
        `${BASE_URL}/api/exchange-offers/${offerId}/approve`,
        null,
        { headers: cookieHeaders(listing.sellerSession, true) },
      ),
    );
    const items = getMyInventory(user.sessionToken);
    const sellerItems = getMyInventory(listing.sellerSession);
    const ownershipTransferred =
      items.some(
        (item) =>
          item.card.id === listing.cardId && item.visibleQuantity >= 1,
      ) &&
      !items.some((item) => item.card.id === user.cardId) &&
      sellerItems.some(
        (item) =>
          item.card.id === user.cardId && item.visibleQuantity >= 1,
      );
    postconditions.add(ownershipTransferred);
    check(items, {
      'approved exchange transfers the listing card to the proposer': () =>
        ownershipTransferred,
    });
  } else {
    pendingOffers.add(1);
    const cardStillReserved = verifyInventoryQuantity(
      user.sessionToken,
      user.inventoryId,
      0,
    );
    postconditions.add(cardStillReserved);
    check(null, {
      'offer remains pending and its card remains reserved': () =>
        cardStillReserved,
    });
  }

  const raceUserIndex = userIndex;
  let raceResponse;
  if (raceUserIndex % 2 === 0) {
    raceResponse = http.post(
      `${BASE_URL}/api/listings/${data.raceListingId}/purchases`,
      JSON.stringify({
        quantity: 1,
        expectedUnitPrice: 0,
      }),
      {
        headers: {
          ...cookieHeaders(user.sessionToken, true),
          'Content-Type': 'application/json',
        },
      },
    );
  } else {
    raceResponse = http.post(
      `${BASE_URL}/api/exchange-offers/${data.raceOfferId}/approve`,
      null,
      { headers: cookieHeaders(data.raceSellerSession, true) },
    );
  }

  raceResponseTime.add(raceResponse.timings.duration);
  const raceSucceeded =
    (raceUserIndex % 2 === 0 && raceResponse.status === 201) ||
    (raceUserIndex % 2 === 1 &&
      raceResponse.status === 200 &&
      raceResponse.json('data.status') === 'APPROVED');
  const raceErrorCode =
    raceResponse.status === 409
      ? raceResponse.json('error.code')
      : undefined;
  const raceConflict =
    raceResponse.status === 409 &&
    (raceErrorCode === 'LISTING_UNAVAILABLE' ||
      raceErrorCode === 'EXCHANGE_ALREADY_RESOLVED');
  const validRaceOutcome = raceSucceeded || raceConflict;

  if (raceSucceeded) {
    raceSuccesses.add(1);
  } else if (raceConflict) {
    raceConflicts.add(1);
  }
  racePostconditions.add(validRaceOutcome);
  check(raceResponse, {
    'last-unit purchase/approval race succeeds once or returns a valid conflict':
      () => validRaceOutcome,
  });

  sleep(0.1);
}

function listingDetails(sessionToken, listingId) {
  const response = http.get(
    `${BASE_URL}/api/listings/${listingId}`,
    { headers: cookieHeaders(sessionToken) },
  );
  if (response.status !== 200) {
    throw new Error(
      `Listing lookup failed: ${response.status} ${response.body}`,
    );
  }
  return response.json('data');
}

function cancelListing(sessionToken, listingId) {
  return http.post(
    `${BASE_URL}/api/listings/${listingId}/cancel`,
    null,
    { headers: cookieHeaders(sessionToken, true) },
  );
}

export function teardown(data) {
  for (let listingIndex = 0; listingIndex < LISTING_COUNT; listingIndex += 1) {
    const listing = data.listings[listingIndex];
    const firstUserIndex = listingIndex * USERS_PER_LISTING;
    const pendingGroup =
      firstUserIndex >= CANCEL_VU_COUNT + REJECT_VU_COUNT + APPROVAL_VU_COUNT;
    let expectedOfferStatus = 'PENDING';
    if (firstUserIndex < CANCEL_VU_COUNT) {
      expectedOfferStatus = 'CANCELED_BY_PROPOSER';
    } else if (firstUserIndex < CANCEL_VU_COUNT + REJECT_VU_COUNT) {
      expectedOfferStatus = 'REJECTED';
    } else if (
      firstUserIndex <
      CANCEL_VU_COUNT + REJECT_VU_COUNT + APPROVAL_VU_COUNT
    ) {
      expectedOfferStatus = 'APPROVED';
    }
    const expectedRemaining =
      STOCK_PER_LISTING -
      (listingIndex === 0 ? 1 : 0) -
      (expectedOfferStatus === 'APPROVED' ? USERS_PER_LISTING : 0);
    const expectedListingStatus =
      expectedRemaining === 0 ? 'SOLD_OUT' : 'ACTIVE';
    const beforeSellout = listingDetails(
      listing.sellerSession,
      listing.listingId,
    );
    const offersBeforeSellout = getListingOffers(
      listing.sellerSession,
      listing.listingId,
    );
    const statusCount = offersBeforeSellout.filter(
      (offer) => offer.status === expectedOfferStatus,
    ).length;
    const lifecycleStateValid =
      beforeSellout.status === expectedListingStatus &&
      beforeSellout.remainingQuantity === expectedRemaining &&
      offersBeforeSellout.length === USERS_PER_LISTING &&
      statusCount === USERS_PER_LISTING;
    postconditions.add(lifecycleStateValid);
    check(null, {
      [`listing ${listingIndex + 1} has the expected offer states and stock`]:
        () => lifecycleStateValid,
    });

    if (!lifecycleStateValid) {
      continue;
    }

    if (expectedRemaining > 0) {
      const selloutResponse = http.post(
        `${BASE_URL}/api/listings/${listing.listingId}/purchases`,
        JSON.stringify({
          quantity: expectedRemaining,
          expectedUnitPrice: 0,
        }),
        {
          headers: {
            ...cookieHeaders(data.users[0].sessionToken, true),
            'Content-Type': 'application/json',
          },
        },
      );
      const soldOut =
        selloutResponse.status === 201 &&
        selloutResponse.json('data.quantity') === expectedRemaining;
      postconditions.add(soldOut);
      check(selloutResponse, {
        [`remaining units on listing ${listingIndex + 1} are purchased`]: () =>
          soldOut,
      });
      if (!soldOut) {
        continue;
      }
    }

    const afterSellout = listingDetails(
      listing.sellerSession,
      listing.listingId,
    );
    const offersAfterSellout = getListingOffers(
      listing.sellerSession,
      listing.listingId,
    );
    const closedPendingOffers = offersAfterSellout.filter(
      (offer) => offer.status === 'CLOSED_SOLD_OUT',
    ).length;
    const soldOutStateValid =
      afterSellout.status === 'SOLD_OUT' &&
      afterSellout.remainingQuantity === 0 &&
      offersAfterSellout.length === USERS_PER_LISTING &&
      closedPendingOffers === (pendingGroup ? USERS_PER_LISTING : 0);
    postconditions.add(soldOutStateValid);
    check(null, {
      [`listing ${listingIndex + 1} closes its pending offers when sold out`]:
        () => soldOutStateValid,
    });

    if (pendingGroup) {
      let pendingCardsReleased = true;
      for (
        let index = firstUserIndex;
        index < firstUserIndex + USERS_PER_LISTING;
        index += 1
      ) {
        pendingCardsReleased =
          verifyInventoryQuantity(
            data.users[index].sessionToken,
            data.users[index].inventoryId,
            1,
          ) && pendingCardsReleased;
      }
      postconditions.add(pendingCardsReleased);
      check(null, {
        [`listing ${listingIndex + 1} releases every pending offered card`]:
          () => pendingCardsReleased,
      });
    }
  }

  const raceListing = listingDetails(
    data.raceSellerSession,
    data.raceListingId,
  );
  const raceOffers = getListingOffers(
    data.raceSellerSession,
    data.raceListingId,
  );
  const raceOffer = raceOffers.find((offer) => offer.id === data.raceOfferId);
  const buyerCardHolders = [];
  for (let index = 0; index < VU_COUNT; index += 2) {
    const items = getMyInventory(data.users[index].sessionToken);
    if (
      items.some(
        (item) =>
          item.card.id === data.raceListingCardId &&
          item.visibleQuantity >= 1,
      )
    ) {
      buyerCardHolders.push(index);
    }
  }

  const raceWonByApproval = raceOffer?.status === 'APPROVED';
  let raceOwnershipValid = false;
  if (raceWonByApproval) {
    const sellerItems = getMyInventory(data.raceSellerSession);
    const proposerItems = getMyInventory(data.raceProposerSession);
    raceOwnershipValid =
      buyerCardHolders.length === 0 &&
      sellerItems.some(
        (item) =>
          item.card.id === data.raceOfferedCardId &&
          item.visibleQuantity >= 1,
      ) &&
      proposerItems.some(
        (item) =>
          item.card.id === data.raceListingCardId &&
          item.visibleQuantity >= 1,
      );
  } else {
    const proposerItems = getMyInventory(data.raceProposerSession);
    raceOwnershipValid =
      raceOffer?.status === 'CLOSED_SOLD_OUT' &&
      buyerCardHolders.length === 1 &&
      proposerItems.some(
        (item) =>
          item.inventoryId === data.raceOfferedInventoryId &&
          item.availableQuantity === 1,
      );
  }

  const raceStateValid =
    raceListing.status === 'SOLD_OUT' &&
    raceListing.remainingQuantity === 0 &&
    raceOwnershipValid;
  racePostconditions.add(raceStateValid);
  check(null, {
    'exactly one race winner owns the listing card and listing is sold out':
      () => raceStateValid,
  });

  const cancelResponse = cancelListing(
    data.cancelSellerSession,
    data.cancelListingId,
  );
  const listingCanceled =
    cancelResponse.status === 200 &&
    cancelResponse.json('data.status') === 'CANCELED';
  postconditions.add(listingCanceled);
  check(cancelResponse, {
    'seller cancels a listing with a pending offer': () => listingCanceled,
  });

  if (listingCanceled) {
    const canceledListing = listingDetails(
      data.cancelSellerSession,
      data.cancelListingId,
    );
    const canceledOffers = getListingOffers(
      data.cancelSellerSession,
      data.cancelListingId,
    );
    const proposerInventory = getMyInventory(data.cancelProposerSession).find(
      (item) => item.inventoryId === data.cancelOfferedInventoryId,
    );
    const cancellationNotification = getMyNotifications(
      data.cancelProposerSession,
    ).some(
      (notification) =>
        notification.listingId === data.cancelListingId &&
        notification.type === 'LISTING_CANCELED',
    );
    const cancelStateValid =
      canceledListing.status === 'CANCELED' &&
      canceledListing.remainingQuantity === 1 &&
      canceledOffers.some(
        (offer) =>
          offer.id === data.cancelOfferId &&
          offer.status === 'CLOSED_LISTING_CANCELED',
      ) &&
      proposerInventory?.availableQuantity === 1 &&
      cancellationNotification;
    postconditions.add(cancelStateValid);
    check(null, {
      'listing cancellation closes the offer and releases its offered card':
        () => cancelStateValid,
    });
  }
}
