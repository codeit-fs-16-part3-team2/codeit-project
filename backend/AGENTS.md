# backend/AGENTS.md

루트 `AGENTS.md`와 `docs/api.md`를 기본으로 따르며, 아래는 `backend/` 전용 추가 규칙이다.

- `frontend/` 내 파일은 건드리지 않는다.

---

## 1. 폴더 구조

Node.js(`>=18`), JavaScript(CommonJS), Express 5, Prisma 7 기준. Router → Controller → Service → Repository 계층 책임을 지키며, 거래·포인트 등 비즈니스 규칙은 Service에 둔다.

```text
backend/src/
├── server.js                  # HTTP 서버 엔트리포인트
├── app.js                     # 전역 미들웨어·라우터 조합
├── config/                    # DB 등 환경 설정 (prisma.js)
├── routes/                    # 단일 apiRouter(index.js) 및 도메인 라우트 (*.routes.js)
├── controllers/               # 요청/응답 변환 (*.controller.js)
├── services/                  # 비즈니스 규칙·트랜잭션 (*.service.js)
├── repositories/              # Prisma 쿼리 (*.repository.js)
├── middlewares/               # 인증, Origin 검사, 검증, errorHandler
├── errors/                    # 커스텀 에러 클래스 (AppError 등)
├── validators/                # Zod 요청 스키마 (*.validator.js)
└── utils/                     # http-response.js, session-cookie.js, logger.js 등
```

---

## 2. Express 미들웨어 순서 (고정)

`src/app.js`는 아래 7단계 순서를 고정한다. `X-Powered-By` 제거는 `helmet()`이 처리한다. 별도 `notFoundHandler` 없이 모든 에러 처리는 `errorHandler`가 담당한다.

1. `morgan`
2. `helmet`
3. `cors`
4. `express.json`
5. `cookie-parser`
6. `route`
7. `error handler`

```js
// src/app.js
app.use(morgan(...));
app.use(helmet());
app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));
app.use('/api', apiRouter);
app.use(errorHandler);
```

---

## 3. API 라우트 설계

- `src/app.js`에는 **단일 `apiRouter`만 `/api`에 마운트**한다(`app.use('/api', healthRouter); app.use('/api', authRouter);` 같은 중복 마운트 금지).
- 라우터 내부에서 `router.use('/auth', authRouter)` 형태로 하위 라우터를 중첩하지 않고, 전체 상대 경로(`/health`, `/auth/login`, `/me` 등)를 평면적으로 선언한다.
- 동일한 `HTTP 메서드 + 경로` 중복 등록을 금지한다.

---

## 4. 로깅 구성

- **HTTP 로그**: `morgan`으로 모든 요청/응답을 기록한다.
- **비정상 행위 경고 로그**:
  - 로그인 예외 등 내부적으로 `500`이 발생할 수 있는 비정상 상황이 감지되어도 클라이언트에는 `docs/api.md`에 맞는 일관된 응답(예: `401 INVALID_CREDENTIALS`)을 반환하고, 서버에는 `warn` 레벨 상세 로그(이벤트명, 요청 경로/IP/User-Agent, 마스킹된 대상 식별자, 내부 에러 원인·스택)를 남긴다.
  - `403 ORIGIN_NOT_ALLOWED`, `403 FORBIDDEN`, 반복 인증 실패 등도 경고 로그로 남기고, 미처리 `500` 오류는 `errorHandler`에서 `error` 로그를 기록한다.
- **민감 정보 제외**: 비밀번호, 세션 토큰/`session` 쿠키 원문, `Authorization` 헤더는 로그에 남기지 않는다.

---

## 5. 커스텀 에러 및 에러 응답

`src/errors/`에 공통 `AppError`와 HTTP 상태별 서브클래스를 정의해 사용한다(파일별 `createError` 중복 정의 금지).

- `BadRequestError` (`400`), `UnauthorizedError` (`401`), `ForbiddenError` (`403`), `NotFoundError` (`404`), `ConflictError` (`409`), `UnsupportedMediaTypeError` (`415`)

```js
throw new NotFoundError('게시글이 존재하지 않아요');
throw new NotFoundError('판매글을 찾을 수 없습니다.', 'LISTING_NOT_FOUND');
```

- 공통 실패 응답 포맷(`{ "error": { "code", "message" } }`)과 HTTP 상태·`error.code` 목록은 `docs/api.md`(공통 규칙, 실패 목록)를 따른다.
- 응답 직렬화는 `src/utils/http-response.js`의 `failure`와 `errorHandler`에서 일관 처리한다.

---

## 6. 입력 검증 (`zod`)

- `req.body`, `req.query`, `req.params` 검증은 `zod`를 사용한다.
- 스키마는 `src/validators/*.validator.js`에 두고, 검증 실패(`ZodError`)는 `400 VALIDATION_ERROR`로 변환해 `errorHandler`로 넘긴다.
- 필드별 세부 형식·범위·페이지네이션 제약은 `docs/api.md`(입력과 목록)를 따른다.

---

## 7. API 확인 (`.http`) 및 동시성·부하 테스트 (`k6`)

루트 `AGENTS.md`에 따라 일반 단위·통합 테스트 코드는 작성하지 않지만, 아래 항목은 예외로 작성·저장을 허용한다.

- **API 확인 요청 (`.http`)**: 이슈·기능별 수동 검증 요청 파일(예: `backend/http/*.http`)
- **동시성·부하 테스트 (`k6`)**: 동시성 제어 및 성능 검증용 `k6` 스크립트([docs/load-test.md](../docs/load-test.md)의 실행 가이드라인 참고)

작성한 스크립트·요청의 실행은 직접 수행하지 않고, 테스트 DB 기준으로 사용자에게 실행 절차와 명령을 안내한다.
