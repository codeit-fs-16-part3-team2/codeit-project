import http from 'k6/http';
import exec from 'k6/execution';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

const USER_COUNT = 100;
const REQUESTS_PER_USER = 3;
const VU_COUNT = USER_COUNT * REQUESTS_PER_USER;
const COOLDOWN_SECONDS = 60 * 60;

const BASE_URL = (__ENV.BASE_URL || 'http://localhost:10000').replace(/\/$/, '');
const WEB_ORIGIN = __ENV.WEB_ORIGIN || 'http://localhost:3000';
const PASSWORD = 'PointBoxTest123!';

const round1Successes = new Counter('point_box_round_1_successes');
const round1CooldownRejections = new Counter('point_box_round_1_cooldown_rejections');
const round2Successes = new Counter('point_box_round_2_successes');
const round2CooldownRejections = new Counter('point_box_round_2_cooldown_rejections');
const round1ResponseTime = new Trend('point_box_round_1_response_time', true);
const round2ResponseTime = new Trend('point_box_round_2_response_time', true);

export const options = {
  scenarios: {
    point_box_two_round_contention: {
      executor: 'per-vu-iterations',
      vus: VU_COUNT,
      iterations: 1,
      maxDuration: '2h',
    },
  },
  summaryTrendStats: ['p(50)', 'p(95)', 'p(99)'],
  thresholds: {
    point_box_round_1_successes: ['count == 100'],
    point_box_round_1_cooldown_rejections: ['count == 200'],
    // point_box_round_2_successes: ['count == 100'],
    // point_box_round_2_cooldown_rejections: ['count == 200'],
  },
};

export function setup() {
  const nonce = `${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
  const sessions = [];

  for (let index = 0; index < USER_COUNT; index += 1) {
    const signupJar = new http.CookieJar();
    const signup = http.post(
      `${BASE_URL}/api/auth/signup`,
      JSON.stringify({
        email: `point-box-300vu-${nonce}-${index + 1}@example.com`,
        nickname: `Box${nonce.slice(-5)}${String(index + 1).padStart(3, '0')}`,
        password: PASSWORD,
        passwordConfirmation: PASSWORD,
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          Origin: WEB_ORIGIN,
        },
        jar: signupJar,
      },
    );

    const sessionToken = signup.cookies.session?.[0]?.value;
    if (signup.status !== 201 || !sessionToken) {
      throw new Error(
        `Test account ${index + 1} signup failed with status ${signup.status}: ${signup.body}`,
      );
    }

    sessions.push(sessionToken);
  }

  console.log(`Prepared ${sessions.length} point-box test accounts.`);
  return { sessions };
}

function openPointBox(sessionToken, round) {
  const response = http.post(
    `${BASE_URL}/api/me/point-box/open`,
    null,
    {
      cookies: {
        session: {
          value: sessionToken,
          replace: true,
        },
      },
      headers: {
        Origin: WEB_ORIGIN,
      },
      responseCallback: http.expectedStatuses(200, 409),
    },
  );
  const body = response.status === 200 || response.status === 409
    ? response.json()
    : null;
  const succeeded = response.status === 200;
  const cooldownRejected = (
    response.status === 409
    && body?.error?.code === 'POINT_BOX_COOLDOWN'
  );

  if (round === 1) {
    round1ResponseTime.add(response.timings.duration);
    if (succeeded) round1Successes.add(1);
    if (cooldownRejected) round1CooldownRejections.add(1);
  } else {
    round2ResponseTime.add(response.timings.duration);
    if (succeeded) round2Successes.add(1);
    if (cooldownRejected) round2CooldownRejections.add(1);
  }

  check(response, {
    [`round ${round}: returns success or cooldown conflict`]: () => (
      succeeded || cooldownRejected
    ),
    [`round ${round}: successful reward is between 1 and 5 points`]: () => (
      !succeeded
      || (body.data.awardedPoints >= 1 && body.data.awardedPoints <= 5)
    ),
  });
}

export default function ({ sessions }) {
  const userIndex = Math.floor((exec.vu.idInTest - 1) / REQUESTS_PER_USER);
  const sessionToken = sessions[userIndex];

  if (!sessionToken) {
    throw new Error(`No test session mapped to VU ${exec.vu.idInTest}`);
  }

  openPointBox(sessionToken, 1);
  // sleep(COOLDOWN_SECONDS);
  // openPointBox(sessionToken, 2);
}
