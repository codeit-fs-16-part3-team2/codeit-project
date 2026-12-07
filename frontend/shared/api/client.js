// ==================================================
// 1. 공통 API 에러 클래스
// ==================================================
// // 서버가 보낸 오류 정보를 담습니다.
// message는 Error에서 상속받고, status와 code를 추가합니다.
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

// 응답 유실이나 5xx 오류만으로는 서버가 변경 요청을 처리했는지 알 수 없다.
export function isMutationOutcomeUnknown(error) {
  return !(error instanceof ApiError) || error.status >= 500;
}

// ==================================================
// 2. 인증 만료 처리 함수 등록
// ==================================================
// // 인증이 필요할 때 실행할 함수를 보관합니다.
// 실제 캐시 정리나 화면 이동은 외부에서 등록한 함수가 담당합니다.
let onAuthRequired = null;

export function setAuthRequiredHandler(handler) {
  onAuthRequired = handler;
}

// ==================================================
// 3. 공통 API 요청 함수
// ==================================================
// path에는 '/me', '/listings'처럼 /api를 제외한 경로를 전달합니다.
// options에는 method, body, headers, signal 등을 전달합니다.
export async function apiClient(path, options = {}) {
  // 1. 요청 설정
  // body와 headers는 따로 처리하고, 나머지는 fetch에 전달합니다.
  // method를 생략하면 fetch의 기본 요청 방식인 GET을 사용합니다.
  const { body, headers, isCurrentSession, ...requestOptions } = options;

  const requestUrl = `/api${path}`;
  const requestHeaders = new Headers(headers);
  let requestBody = body;

  // 2. 본문 처리
  if (body instanceof FormData) {
    // 사진 업로드 등의 FormData는 그대로 전달합니다.
    // Content-Type과 boundary는 브라우저가 설정하도록 합니다.
    requestHeaders.delete("Content-Type");
  } else if (body !== undefined) {
    // 일반 JSON 본문은 문자열로 변환해 전송합니다.
    // 본문이 없는 요청에는 이 처리를 하지 않습니다.
    requestHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }

  // 3. fetch 요청
  const response = await fetch(requestUrl, {
    ...requestOptions,
    headers: requestHeaders,
    body: requestBody,

    // 같은 출처의 /api 요청에 세션 쿠키를 포함합니다.
    // HttpOnly 쿠키는 직접 읽지 않고 브라우저가 관리합니다.
    credentials: "same-origin",
  });

  // 4. 응답 처리
  // 팀 API 계약에 따라 성공과 실패 응답 모두 JSON으로 읽습니다.
  const result = await response.json();

  // 5. 오류 처리
  // fetch는 HTTP 오류 응답도 반환하므로 성공 여부를 확인합니다.
  if (!response.ok) {
    // 서버가 보낸 오류 코드와 메시지를 그대로 사용합니다.
    // 새로운 오류 코드나 기본 메시지를 임의로 만들지 않습니다.
    const error = new ApiError(
      response.status,
      result.error.code,
      result.error.message,
    );

    // 현재 세션의 유효한 요청에서 AUTH_REQUIRED를 받으면 인증 만료를 처리합니다.
    // 취소된 요청이나 이전 세션의 응답은 현재 로그인 상태에 영향을 주지 않습니다.
    if (
      error.code === "AUTH_REQUIRED" &&
      onAuthRequired &&
      !requestOptions.signal?.aborted &&
      (isCurrentSession?.() ?? true)
    ) {
      await onAuthRequired();
    }

    // 호출한 API 함수나 화면에서 error.code로 구분할 수 있습니다.
    throw error;
  }

  // 성공하면 { data: ... }에서 data만 꺼내 반환합니다.
  return result.data;
}
