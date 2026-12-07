import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 1,
  iterations: 1,
};

const BASE_URL = (__ENV.BASE_URL || 'http://localhost:10000').replace(/\/$/, '');
const WEB_ORIGIN = __ENV.WEB_ORIGIN || 'http://localhost:3000';
const PASSWORD = 'PointBoxTest123!';

export function setup() {
  const nonce = Date.now().toString();
  const signup = http.post(
    `${BASE_URL}/api/auth/signup`,
    JSON.stringify({
      email: `point-box-${nonce}@example.com`,
      nickname: `Box${nonce.slice(-9)}`,
      password: PASSWORD,
      passwordConfirmation: PASSWORD,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        Origin: WEB_ORIGIN,
      },
    },
  );

  if (signup.status !== 201 || !signup.cookies.session?.[0]?.value) {
    throw new Error(`Test account signup failed with status ${signup.status}`);
  }

  return { sessionToken: signup.cookies.session[0].value };
}

export default function ({ sessionToken }) {
  const params = {
    headers: {
      Cookie: `session=${sessionToken}`,
      Origin: WEB_ORIGIN,
    },
    responseCallback: http.expectedStatuses(200, 409),
  };
  const responses = http.batch([
    ['POST', `${BASE_URL}/api/me/point-box/open`, null, params],
    ['POST', `${BASE_URL}/api/me/point-box/open`, null, params],
  ]);
  const successfulResponses = responses.filter((response) => response.status === 200);
  const cooldownResponses = responses.filter((response) => response.status === 409);

  check(responses, {
    'one concurrent open succeeds': () => successfulResponses.length === 1,
    'one concurrent open is rejected': () => cooldownResponses.length === 1,
    'rejected open reports cooldown': () => (
      cooldownResponses.length === 1
      && cooldownResponses[0].json('error.code') === 'POINT_BOX_COOLDOWN'
    ),
  });

  if (successfulResponses.length === 1) {
    const awardedPoints = successfulResponses[0].json('data.awardedPoints');
    const member = http.get(`${BASE_URL}/api/me`, {
      headers: { Cookie: `session=${sessionToken}` },
    });

    check(successfulResponses[0], {
      'reward is within the configured range': () => awardedPoints >= 1 && awardedPoints <= 5,
    });
    check(member, {
      'balance includes exactly one reward': (response) => (
        response.status === 200
        && response.json('data.pointBalance') === 10 + awardedPoints
      ),
    });
  }
}
