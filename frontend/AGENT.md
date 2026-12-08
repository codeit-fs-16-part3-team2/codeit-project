# 프론트엔드 작업 지침

## MSW 사용 규칙

- AI는 사용자가 MSW 사용을 명시적으로 요청한 경우에만 MSW를 사용한다. 별도 요청이 없으면 실제 API를 사용한다.
- 로컬 개발 환경에서는 `frontend/.env.local`의 `NEXT_PUBLIC_ENABLE_MSW` 값으로 전환한다.
  - 목 데이터를 사용할 때는 `NEXT_PUBLIC_ENABLE_MSW=true`로 설정한다.
  - 실제 API를 사용할 때는 `NEXT_PUBLIC_ENABLE_MSW=false`로 설정한다.
