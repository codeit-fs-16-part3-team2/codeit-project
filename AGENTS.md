## AGENTS.md

기술 스택과 프로젝트 구조는 `README.md`를 따른다. 주요 문서는 `docs/` 아래에 있다: `brief.md`(요구사항), `plan.md`(범위·화면), `ADR.md`(결정 기록), `issues.md`(이슈·완료 기준), `api.md`(API 계약), `ERD.md`·`DB.md`(데이터 모델), `api.http`(시연 요청). 스키마는 `backend/prisma/schema.prisma`, OpenAPI 문서는 `backend/openapi.json`이다. 브랜치·커밋·PR 규칙은 `CONTRIBUTING.md`를 따른다. 프론트엔드 캐시 갱신 문서는 `frontend/FE-docs/cache-policy-draft.md`

**코드 작성 전에 관련 명세를 반드시 읽는다.** 이슈 번호가 주어지면 `issues.md`에서 완료 기준을 확인한다.

### 문서 우선순위와 모호성

- 구현 범위와 화면 흐름은 `plan.md` 및 그 변경을 기록한 `ADR.md`를 따른다. `brief.md`는 요구사항의 출발점이며, `plan.md`나 `ADR.md`에서 제외·변경한 사항은 구현하지 않는다.
- 이슈의 완료 기준은 `issues.md`, 요청·응답 형식은 `api.md`, 데이터 모델은 `ERD.md`·`DB.md`와 현재 스키마를 함께 확인한다.
- 문서끼리 또는 문서와 스키마가 충돌하거나 필수 동작이 정해져 있지 않으면 임의로 결정하지 말고 사용자에게 확인한다. 문서 변경이 필요해도 먼저 승인을 받는다.

### 구현 규칙

- 백엔드는 Router → Controller → Service → Repository 계층의 책임을 지킨다. 거래·포인트 등 비즈니스 규칙은 Service에 둔다.
- `mock/*.json`은 API 계약의 응답 형식과 다를 수 있는 기존 데이터다. 새 구현의 요청·응답 형태는 `docs/api.md`를 따른다.
- `backend/prisma/schema.prisma`는 수정 전에 사용자 확인을 받는다.
- `.env` 파일은 열거나 출력하지 않는다. 환경 변수 이름이나 필수 여부가 문서에 없으면 추측하지 말고 확인한다. `.env.example` 또는 문서화된 설정을 기준으로 한다.
- 프론트엔드와 백엔드의 개발 언어는 JavaScript다. 새 코드도 JavaScript로 작성한다.

### 금지

- 테스트 코드를 작성하지 않는다.
- 명세가 정하지 않은 것은 추측하지 말고 사용자에게 질문한다.
- `docs/` 명세 파일을 임의로 수정하지 않는다. 바꿔야 할 것 같으면 먼저 묻는다.
- 터미널 명령을 직접 실행하지 않는다. 필요한 명령과 순서를 사용자에게 안내한다.
- `.env` 파일을 열거나 출력하지 않는다.

### 작업 완료 시 보고

1. 바꾼 파일 목록
2. 실행할 명령이 있으면 순서대로 안내
3. 충족한 완료 기준과 미확인 기준
4. `docs/api.http` 요청 및 기대 상태 코드(`docs/api.md` 기준), 또는 화면에서 확인할 항목