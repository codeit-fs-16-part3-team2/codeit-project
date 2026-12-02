# codeit-project

## 개발 언어

- 프론트엔드와 백엔드 모두 JavaScript를 사용한다.

## 기술 스택

### 프론트엔드
- React
- Next.js
- SCSS
- TanStack Query
- Zustand
- Vercel

### 백엔드
- Express
- PostgreSQL
- Swagger

### 인프라
- Docker
- Render

# 실행

```sh
cp .env.example .env
docker compose build backend
docker compose up -d db
docker compose run --rm backend npm run db:deploy
docker compose run --rm backend npm run db:seed
docker compose up -d backend
# docker compose down
```

# 환경 변수

```dotenv
POSTGRES_DB=codeit
POSTGRES_USER=codeit
POSTGRES_PASSWORD=local_dev_password
DATABASE_URL=postgresql://codeit:local_dev_password@db:5432/codeit?schema=public
PORT=10000
WEB_ORIGIN=http://localhost:3000
```

`WEB_ORIGIN`은 `POST`·`PATCH` 요청에서 허용할 프런트엔드 출처를 지정한다. 백엔드는 요청의 `Origin`이 이 값과 일치하는지 검사하며, 다르면 `403 ORIGIN_NOT_ALLOWED`를 반환한다. 이 설정은 CORS 구성이 아니다. 로컬 개발에서는 `http://localhost:3000`을 사용하고, 배포 환경에서는 실제 프런트엔드 주소를 설정한다. Render에 배포할 때는 백엔드 서비스의 환경 변수에도 같은 프런트엔드 주소를 등록해야 한다.

## 폴더 구조 (임시)

아래는 프론트엔드 기능별 구조와 백엔드 Layered Architecture를 적용한 제안 구조입니다.

```text
.
├── frontend/                    # 프론트엔드
│   ├── app/                     # Next.js 라우팅 및 페이지
│   ├── features/                # 기능별 모듈
│   │   ├── auth/
│   │   │   ├── api/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── stores/
│   │   │   └── types/
│   │   └── [feature]/
│   └── shared/                  # 공통 컴포넌트, 유틸리티, 스타일
│
├── backend/                     # 백엔드
│   ├── src/
│   │   ├── routes/              # 라우팅 계층
│   │   ├── controllers/         # 요청/응답 처리 계층
│   │   ├── services/            # 비즈니스 로직 계층
│   │   ├── repositories/        # 데이터 접근 계층
│   │   ├── middlewares/
│   │   ├── config/
│   │   ├── app.js
│   │   └── server.js
│   └── prisma/
│       └── schema.prisma
│
├── docs/                        # 프로젝트 및 API 문서
└── mock/                        # 개발용 목 데이터
```
