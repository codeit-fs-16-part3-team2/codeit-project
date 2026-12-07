# 프론트엔드 공통 API 클라이언트 규칙

프론트엔드에서 백엔드 API를 호출할 때 사용하는 공통 클라이언트, 오류 변환, 인증 만료 처리 규칙이다. [API 계약](../../docs/api.md) · [캐시 갱신 규칙](cache-policy-draft.md)

## 파일 위치와 역할 분리

- **공통 클라이언트**: `frontend/shared/api/client.js`에 `apiClient`, `ApiError`, `setAuthRequiredHandler`를 둔다.
- **기능별 API 모듈**: `frontend/features/[feature]/api/`에 엔드포인트별 순수 호출 함수를 둔다. Mock 단계에서 실제 API로 전환할 때도 함수 시그니처와 반환 값(`data` 언래핑, `error.code` 기반 예외)을 유지한다.
- **TanStack Query 훅**: `frontend/features/[feature]/hooks/`에 두며, `api/` 함수와 [`queryKeys`](../shared/queryKeys.js)를 조합해 조회·변경·캐시 무효화를 처리한다.

## 요청 처리 규칙

- **기본 경로와 쿠키**: 브라우저는 Next.js 같은 출처의 `/api`로 요청한다. `apiClient`는 전달받은 경로 앞에 `/api`를 붙여 호출하고, `credentials: 'same-origin'`으로 `HttpOnly` 세션 쿠키(`session`)를 포함한다.
- **본문과 `Content-Type`**:
  - 일반 객체 본문은 `Content-Type: application/json`을 기본 설정하고 `JSON.stringify`로 직렬화한다.
  - `FormData` 본문(예: `POST /api/me/photocards`)은 브라우저가 `multipart/form-data`와 `boundary`를 자동 설정하도록 `Content-Type` 헤더를 지정하지 않는다.

## 응답과 오류 처리

- **성공 응답**: `response.ok`이면 응답 JSON의 `{ data }` 래퍼에서 `data`만 추출해 반환한다.
- **실패 응답**: `!response.ok`이면 응답 JSON의 `{ error: { code, message } }`를 읽어 `status`, `code`, `message` 필드를 가진 `ApiError`를 생성해 던진다. 화면과 훅은 HTTP 상태 코드나 메시지 문자열이 아니라 `error.code`를 기준으로 분기한다.
- **상태 변경 재시도 금지**: 구매·판매 등록 등 상태 변경 요청(`useMutation`)에는 자동 재시도(`retry: false`)를 적용하지 않는다. 구매 등 중복 제출을 막아야 하는 동작은 `isPending` 상태를 확인해 진행 중 추가 요청을 차단한다.

## 인증 만료(`AUTH_REQUIRED`) 공통 인터셉트

- `apiClient`는 실패 응답의 `error.code`가 `AUTH_REQUIRED`이면 등록된 `onAuthRequired` 핸들러를 실행한 뒤 `ApiError`를 던진다.
- [`QueryProvider`](../shared/providers/QueryProvider.js) 초기화 시 `setAuthRequiredHandler`로 아래 정리를 등록한다.
  1. `queryClient.cancelQueries({ queryKey: queryKeys.member })`로 진행 중인 회원 하위 조회를 취소해 늦은 응답이 새 화면에 섞이지 않게 한다.
  2. `queryClient.removeQueries({ queryKey: queryKeys.member })`로 회원 캐시를 제거한다.
  3. 로그인 화면(`/login`)으로 이동한다.
