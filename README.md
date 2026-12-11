# 📸 최애의 포토 (My Favorite Photo)

https://codeit-project-psi.vercel.app/

## 목차

- [프로젝트 소개](#프로젝트-소개)
- [기술 스택](#기술-스택)
- [Quick Start](#quick-start)
- [서비스 아키텍처](#서비스-아키텍처)
- [폴더 구조](#폴더-구조)
- [문서](#문서)

## 프로젝트 소개

<div align="center">
  <p>나만의 포토카드를 만들고, 수집하고, 거래하는 포토카드 마켓플레이스</p>
  <img src="./frontend/public/landing/hero-lg.png" alt="View My Startup 로고" width="480" />
</div>

최애의 포토는 자신만의 포토카드를 발행하고 다른 사용자와 구매, 판매, 교환할 수 있는 포토카드 거래 웹 서비스입니다.

다양한 등급과 장르의 포토카드를 탐색하고, 보유한 포인트를 사용해 원하는 포토카드를 구매할 수 있습니다. 직접 발행하거나 획득한 포토카드는 마이 갤러리에서 관리할 수 있으며, 랜덤 포인트 상자와 거래 알림을 통해 지속적으로 수집 활동을 즐길 수 있습니다.

## 기술 스택

### Frontend

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Next.js 16](https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![Next.js App Router](https://img.shields.io/badge/Next.js_App_Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Sass (SCSS)](<https://img.shields.io/badge/Sass_(SCSS)-CC6699?style=for-the-badge&logo=sass&logoColor=white>)
![TanStack Query 5](https://img.shields.io/badge/TanStack_Query_5-FF4154?style=for-the-badge&logo=reactquery&logoColor=white)
![Zustand 5](https://img.shields.io/badge/Zustand_5-443E38?style=for-the-badge&logo=react&logoColor=white)
![MSW 2](https://img.shields.io/badge/MSW_2-FF6A33?style=for-the-badge&logo=mockserviceworker&logoColor=white)
![timeago.js](https://img.shields.io/badge/timeago.js-3178C6?style=for-the-badge&logo=javascript&logoColor=white)

### Backend

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![npm](https://img.shields.io/badge/npm-CB3837?style=for-the-badge&logo=npm&logoColor=white)
![Express 5](https://img.shields.io/badge/Express_5-000000?style=for-the-badge&logo=express&logoColor=white)
![Session](https://img.shields.io/badge/Session-4A5568?style=for-the-badge)
![Cookie](https://img.shields.io/badge/Cookie-D69E2E?style=for-the-badge)
![bcryptjs](https://img.shields.io/badge/bcryptjs-003B57?style=for-the-badge&logo=letsencrypt&logoColor=white)
![Zod](https://img.shields.io/badge/Zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Multer](https://img.shields.io/badge/Multer-FF6F00?style=for-the-badge)
![Helmet](https://img.shields.io/badge/Helmet-000000?style=for-the-badge&logo=helmet&logoColor=white)
![CORS](https://img.shields.io/badge/CORS-2B6CB0?style=for-the-badge)
![Morgan](https://img.shields.io/badge/Morgan-4A5568?style=for-the-badge)
![Swagger](https://img.shields.io/badge/Swagger-85EA2D?style=for-the-badge&logo=swagger&logoColor=black)
![OpenAPI](https://img.shields.io/badge/OpenAPI-6BA539?style=for-the-badge&logo=openapiinitiative&logoColor=white)
![k6](https://img.shields.io/badge/k6-7D64FF?style=for-the-badge&logo=k6&logoColor=white)

### Database

![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL_17-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma 7](https://img.shields.io/badge/Prisma_7-2D3748?style=for-the-badge&logo=prisma&logoColor=white)

### Infra

![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Docker Compose](https://img.shields.io/badge/Docker_Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?style=for-the-badge&logo=render&logoColor=black)

### Collaboration

![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)
![Notion](https://img.shields.io/badge/Notion-000000?style=for-the-badge&logo=notion&logoColor=white)
![Figma](https://img.shields.io/badge/Figma-F24E1E?style=for-the-badge&logo=figma&logoColor=white)

## Quick Start

```bash
cp db/.env.example db/.env
cp backend/.env.example backend/.env

docker compose up --build -d

# optional
docker compose run --rm backend npm run db:deploy
docker compose run --rm backend npm run db:seed
```

## 서비스 아키텍처

![service_architecture](./images/service_architecture.png)

## 폴더 구조

```
.
├── frontend/                    # 프론트엔드 (Next.js)
│   ├── app/                     # 라우팅 및 페이지 ((member), (public))
│   ├── features/                # 도메인별 기능 모듈
│   │   ├── [feature]/
│   │   │   ├── api/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   ├── stores/
│   │   │   └── types/
│   ├── shared/                  # 공통 컴포넌트, API 클라이언트, 훅, 스타일
│   ├── mocks/                   # MSW 기반 API 모킹
│   └── FE-docs/                 # 프론트엔드 API 및 캐시 정책 문서
│
├── backend/                     # 백엔드 (Express.js)
│   ├── src/
│   │   ├── routes/              # 라우팅 계층
│   │   ├── controllers/         # 요청/응답 처리 계층
│   │   ├── services/            # 비즈니스 로직 계층
│   │   ├── repositories/        # 데이터 접근 계층
│   │   ├── middlewares/         # 인증 및 에러 처리 미들웨어
│   │   ├── validators/          # 요청 데이터 유효성 검증
│   │   ├── config/              # 환경 설정
│   │   ├── app.js
│   │   └── server.js
│   ├── prisma/                  # DB 스키마 및 마이그레이션
│   ├── http/                    # API 테스트 파일 (.http)
│   └── load-tests/              # 부하 및 동시성 테스트 스크립트
│
├── docs/                        # 기획, ERD, API 명세, ADR 등 기술 문서
├── mock/                        # 개발용 정적 더미 데이터
├── docker-compose.yml           # 로컬 개발 환경 컨테이너 설정
└── render.yaml                  # 배포 설정
```

## 문서

| 문서                               | 설명                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| [프로젝트 문서](./docs)            | 프로젝트 요구사항 및 개발 관련 문서                                            |
| [ADR.md](docs/ADR.md)              | 아키텍처 및 핵심 기술적 의사결정 기록 (비즈니스 룰, 인증 방식, 데이터 타입 등) |
| [plan.md](docs/plan.md.md)         | 기능 목록, 화면과 URL 매핑, 개발 범위 및 우선순위 (Must/Should/Could/Won't)    |
| [ERD.md](docs/ERD.md)              | 데이터베이스 설계 원칙, ERD, 테이블 및 인덱스 명세                             |
| [api.md](docs/api.md)              | 백엔드 HTTP REST API 규격서 (요청/응답 포맷, 유효성 검증, 에러 응답)           |
| [OpenAPI](./backend/openapi.json)  | Swagger API 명세                                                               |
| [issues.md](docs/issues.md)        | 단위 기능별 이슈 명세 및 완료 기준 (DoD)                                       |
| [AGENTS.md](AGENTS.md)             | AI 및 팀 작업 방식과 기능별 코드 배치·공유 원칙                                |
| [CONTRIBUTING.md](CONTRIBUTING.md) | 브랜치 전략, 커밋 메시지 규칙, PR 및 협업 컨벤션                               |
