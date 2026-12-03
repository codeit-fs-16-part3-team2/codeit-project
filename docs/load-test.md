# 동시성·부하 테스트 (`k6`)

루트 `AGENTS.md`와 `backend/AGENTS.md`에 따라 일반 단위·통합 테스트 코드는 작성하지 않지만, `k6` 동시성·부하 테스트 스크립트는 저장소에 작성·생성할 수 있다. 검증은 로컬 또는 스테이징 환경의 테스트 DB를 대상으로 실행한다.

## 예시 스크립트 (`load-test.js`)

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 10 },
    { duration: '30s', target: 30 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:10000';
const WEB_ORIGIN = __ENV.WEB_ORIGIN || 'http://localhost:3000';
const TEST_EMAIL = __ENV.TEST_EMAIL || 'buyer@example.com';
const TEST_PASSWORD = __ENV.TEST_PASSWORD || 'password1234';

export default function () {
  const healthRes = http.get(`${BASE_URL}/api/health`);
  check(healthRes, { 'health 200': (r) => r.status === 200 });

  const loginRes = http.post(
    `${BASE_URL}/api/auth/login`,
    JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
    { headers: { 'Content-Type': 'application/json', Origin: WEB_ORIGIN } },
  );
  check(loginRes, { 'login 200': (r) => r.status === 200 });

  if (loginRes.status === 200) {
    const meRes = http.get(`${BASE_URL}/api/me`);
    check(meRes, { 'me 200': (r) => r.status === 200 });
  }

  sleep(1);
}
```

## 실행 가이드라인

1. 로컬/스테이징 DB와 시드 데이터가 준비된 서버를 실행한다(운영 DB 금지).
2. `POST`/`PATCH` 요청은 `WEB_ORIGIN`과 일치하는 `Origin` 헤더를 포함한다.
3. Smoke(VU 1~2) → Load(20~50) 순으로 점진 실행하며 `morgan` 로그, 경고 로그, DB 커넥션 풀 상태를 확인한다.

```bash
k6 run -e BASE_URL=http://localhost:10000 -e WEB_ORIGIN=http://localhost:3000 \
  -e TEST_EMAIL=<이메일> -e TEST_PASSWORD=<비밀번호> load-test.js
```
