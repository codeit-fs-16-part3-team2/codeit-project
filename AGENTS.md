# AGENTS.md

**코드 작성 전에 관련 명세를 반드시 읽는다.**

## 참고 문서

- **프로젝트·협업**: `README.md`(기술 스택·구조), `CONTRIBUTING.md`(브랜치·커밋·PR 규칙)
- **기획·이슈**: `docs/brief.md`(요구사항), `docs/plan.md`(범위·화면), `docs/ADR.md`(결정 기록), `docs/issues.md`(이슈·완료 기준)
- **API·데이터**: `docs/api.md`(API 계약), `docs/api.http`(시연 요청), `docs/ERD.md`·`docs/DB.md`(데이터 모델), `backend/prisma/schema.prisma`(DB 스키마), `backend/openapi.json`(OpenAPI 문서)
- **부하 테스트·프론트엔드**: `docs/load-test.md`(k6 부하 테스트 가이드), `frontend/FE-docs/cache-policy-draft.md`(캐시 갱신 규칙), `frontend/FE-docs/api-client.md`(공통 API 클라이언트 규칙)

## 문서 우선순위와 모호성

- **구현 범위·화면 흐름**: `plan.md`와 변경 이력인 `ADR.md`를 따른다. `brief.md`에서 `plan.md`·`ADR.md`로 제외·변경된 사항은 구현하지 않는다.
- **이슈·API·데이터**: 이슈 번호가 주어지면 `issues.md`에서 완료 기준을, 요청·응답 형식은 `api.md`를, 데이터 모델은 `ERD.md`·`DB.md`와 현재 스키마를 함께 확인한다.
- **충돌·미정 사항**: 문서끼리 또는 문서와 스키마가 충돌하거나 필수 동작이 정해져 있지 않으면 임의로 결정하지 말고 사용자에게 확인한다.

## 구현 규칙

- **언어**: 프론트엔드와 백엔드 모두 새 코드는 JavaScript로 작성한다.
- **응답 형식**: `mock/*.json`은 API 계약과 다를 수 있는 기존 데이터이므로, 새 구현의 요청·응답 형태는 `docs/api.md`를 따른다.
- **스키마 수정**: `backend/prisma/schema.prisma`는 수정 전에 사용자 확인을 받는다.
- **환경 변수**: `.env`와 `.env.example`은 각 workspace별로 관리하며, 변수 이름·필수 여부는 각 workspace의 `.env.example` 또는 문서화된 설정을 기준으로 한다.
- **Docker Compose**: 환경 변수를 직접 명시하지 않고 `.env` 파일(`env_file` 등)을 주입한다.

## 금지

- 테스트 코드를 작성하지 않는다(단, API 확인용 `.http` 파일과 `k6` 동시성·부하 테스트 스크립트 작성은 예외로 허용한다).
- 명세·문서에 정해지지 않은 사항(환경 변수 포함)을 추측하지 말고 사용자에게 질문한다.
- `docs/` 명세 파일을 임의로 수정하지 않는다(변경이 필요하면 먼저 승인을 받는다).
- 터미널 명령을 직접 실행하지 않는다(필요한 명령과 순서를 사용자에게 안내한다).
- `.env` 파일을 열거나 출력하지 않는다.

## 작업 완료 시 보고

1. 바꾼 파일 목록
2. 실행할 명령이 있으면 순서대로 안내
3. 충족한 완료 기준과 미확인 기준
4. `docs/api.http` 요청 및 기대 상태 코드(`docs/api.md` 기준), 또는 화면에서 확인할 항목