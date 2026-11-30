# 최애의 포토 ERD 초안

[프로젝트 계획](plan.md)과 [결정 기록](ADR.md)을 바탕으로 작성한 논리 데이터 모델이다. 12월 4일 배포의 **시드 카드 판매 등록 → 10P로 여러 장 구매 → 마이 갤러리 반영**과 최종 제출의 회원 카드 발행·교환·포인트 상자·거래 알림을 다룬다.

## 관계도

```mermaid
erDiagram
    User ||--o{ Session : opens
    User o|--o{ PhotoCard : creates
    User ||--o{ Inventory : owns
    PhotoCard ||--o{ Inventory : groups
    Inventory ||--o{ Listing : supplies
    Inventory ||--o{ ExchangeOffer : offers
    Listing ||--o{ ExchangeOffer : receives
    Listing ||--o{ Purchase : receives
    User ||--o{ Purchase : buys
    User ||--o{ PointEntry : records
    Purchase o|..o{ PointEntry : explains
    User ||--o{ Notification : receives
    Listing ||--o{ Notification : concerns

    User {
        id id PK
        string email UK
        string nickname UK
        string passwordHash
        int pointBalance
        datetime createdAt
    }

    Session {
        id id PK
        id userId FK
        string tokenHash UK
        datetime createdAt
        datetime expiresAt
    }

    PhotoCard {
        id id PK
        id createdByUserId FK "Nullable for seed cards"
        string name
        int minimumPrice
        string grade
        string genre "10-value allowlist"
        string description
        string imageUrl
        int issuedQuantity
        datetime createdAt
    }

    Inventory {
        id id PK
        id userId FK
        id photoCardId FK
        int ownedQuantity
        datetime lastAcquiredAt
    }

    Listing {
        id id PK
        id inventoryId FK
        int unitPrice
        int remainingQuantity
        string wantedGrade "Nullable"
        string wantedGenre "Nullable"
        string wantedDescription "Nullable, max 200 chars"
        datetime createdAt
        datetime updatedAt
        datetime canceledAt "Nullable"
    }

    Purchase {
        id id PK
        id listingId FK
        id buyerId FK
        int quantity
        int unitPrice
        datetime createdAt
    }

    ExchangeOffer {
        id id PK
        id listingId FK
        id offeredInventoryId FK
        string status
        datetime createdAt
        datetime resolvedAt "Nullable"
    }

    PointEntry {
        id id PK
        id userId FK
        id purchaseId FK "Nullable"
        string kind
        int amount
        datetime createdAt
    }

    Notification {
        id id PK
        id recipientId FK
        id listingId FK
        string kind
        string message
        datetime createdAt
        datetime readAt "Nullable"
    }
```

`PK`는 기본 키, `FK`는 외래 키, `UK`는 고유 키다. `id`는 식별자 타입을 뜻하며, 구체적인 저장 타입은 스키마 단계에서 정한다. `Inventory`의 `(userId, photoCardId)` 조합도 고유하다.

| 엔터티 | 저장하는 정보 |
| --- | --- |
| `User` | 로그인 계정과 현재 포인트 잔액. 비밀번호는 해시를 저장한다. |
| `Session` | 회원 로그인 세션. 발급한 토큰의 해시를 저장하고 발급 시점부터 24시간 동안 유효하다. 로그아웃하면 세션을 폐기한다. |
| `PhotoCard` | 시드 또는 회원이 발행한 카드 종류와 총 발행량. 발행 회원은 선택이며 시드 카드에서는 비어 있다. 카드별 최소 가격과 이미지 정보를 저장한다. |
| `Inventory` | 회원과 카드 종류별 총 보유 수량과 마지막 획득 시각. 판매와 교환에 잡혀 있는 수량도 소유권이 이전될 때까지 여기에 포함된다. |
| `Listing` | 판매 가격과 남은 수량을 저장한다. 교환 희망 조건과 취소 시각은 선택이다. 판매자와 카드 종류는 등록에 사용한 보유 기록으로 확인한다. |
| `Purchase` | 완료한 구매의 구매자·수량·당시 장당 가격. 결제액은 구매 당시의 장당 가격과 수량을 곱해 계산한다. |
| `ExchangeOffer` | 대상 판매글과 제안할 카드 한 장의 보유 기록, 처리 상태. 제안자와 제안 카드 종류는 보유 기록으로 확인한다. |
| `PointEntry` | 가입 보너스, 랜덤 상자, 구매 차감, 판매 적립으로 바뀐 포인트 내역. 결제액이 있는 구매는 구매자 차감과 판매자 적립 두 건에 연결된다. |
| `Notification` | 알림 수신자, 관련 판매글, 이벤트 종류, 발생 시각·표시 내용·읽은 시각. 읽지 않은 알림의 `readAt`은 비어 있다. |

## 수량, 상태, 포인트 규칙

- **보유 수량과 거래 가능 수량.** 거래 가능 수량은 총 보유 수량에서 활성 판매의 남은 수량 합계와 대기 중인 교환 제안 수를 뺀 값이다. 이 값은 0 이상이어야 한다. 판매 등록과 교환 제안은 거래 가능 수량을 사용한다. 마이 갤러리에서는 판매 중인 수량을 제외하고, 교환 대기 중인 카드는 보유 수량에 포함해 보여준다. 회원·카드 조합을 식별하는 보유 기록은 수량이 0이 되어도 유지해 이전 거래를 조회할 수 있게 한다.
- **갤러리 정렬.** 시드 지급·직접 발행·구매·교환 승인으로 카드를 받으면 해당 회원·카드 조합의 `lastAcquiredAt`을 갱신한다. 판매 등록·취소로 수량이 예약되거나 풀리는 경우에는 획득 시각을 바꾸지 않는다. 표시 수량이 0인 보유 행은 조회 결과에서 제외한다.
- **판매 가격과 상태.** 카드의 `minimumPrice`와 판매자의 장당 가격은 각각 0~10,000P이며 판매 가격은 카드별 `minimumPrice` 이상이어야 한다. 취소 시각이 있으면 취소, 취소 시각이 없고 남은 수량이 0이면 품절, 그 외에는 판매 중으로 해석한다. 판매를 취소하면 남아 있던 수량은 다시 거래 가능해진다. 취소 시각과 당시 잔여 수량은 판매자의 취소 이력에 남긴다. 마켓플레이스 목록에서 숨기고, 상세와 관련 제안은 판매자만 열람한다. 구매나 교환으로 소진된 수량만 소유권이 이전된다.
- **교환 상태.** 제안 카드와 판매 대상의 `photoCardId`가 달라야 한다. 제안은 대기에서 승인·거절·제안자 취소·판매 취소에 따른 종료·품절에 따른 종료 중 하나로 이동한다. 대기 제안 한 건마다 제안자의 카드 한 장을 잡아 둔다. 내 판매 목록에서는 제안별로 한 장씩 표시한다. 승인 시 판매자 카드와 제안자 카드 한 장씩을 이전하고 판매 잔여 수량을 한 장 줄인다. 판매가 취소되거나 품절되면 같은 판매글의 남은 대기 제안을 종료한다. 교환 희망 조건은 참고 정보다.
- **구매와 동시 요청.** 판매 잔여 수량과 구매자 잔액을 거래 시점에 다시 확인한다. 양쪽 보유 수량과 구매 기록, 판매 잔여 수량을 하나의 트랜잭션으로 처리한다. 결제액이 있으면 같은 트랜잭션에서 포인트 잔액과 차감·적립 내역도 갱신한다. 0P 구매는 소유권 이전과 구매 기록을 저장하고 양쪽 포인트 잔액은 유지한다. 구매·교환 승인·판매 취소가 같은 판매글에 겹치거나 여러 거래가 같은 보유 수량을 사용하면, 변경 대상의 최신 상태를 기준으로 한 요청씩 처리한다.
- **포인트 적립.** 잔액을 갱신할 때 포인트 내역을 같은 트랜잭션에 저장한다. 신규 회원은 가입 시 10P를 한 번 받고, 첫 상자는 즉시 열 수 있다. 보상은 1P부터 5P까지의 정수이며, 1P가 가장 자주 나오고 5P로 갈수록 드물게 나온다. 다음 상자 이용 가능 시각은 최근 상자 적립 시각에서 한 시간 뒤다. 같은 회원의 상자 요청이 겹쳐도 한 번만 적립되도록 이용 가능 여부 확인과 내역 저장을 함께 처리한다.
- **발행 수량.** 시드 카드는 시드 판매자에게, 회원이 발행한 카드는 발행한 회원에게 총 발행량만큼 보유 기록을 만든다. 카드별 전체 보유 수량 합계는 `issuedQuantity`와 일치한다. 발행, 판매 등록, 구매, 교환은 발행 이후 카드 종류별 총량을 임의로 늘리지 않는다. 월별 생성 횟수와 카드별 최대 발행량 제한은 심화 기능이다.
- **알림.** 필수 알림은 교환 제안 도착·승인·거절, 구매 완료, 판매 성사, 품절이다. 판매 성사는 0P 구매를 포함한 구매 완료에 발송한다. 교환으로 마지막 수량이 소진되면 판매자에게 품절 알림을 보낸다. 회원은 알림을 한 건씩 읽음 처리하고 안 읽은 개수를 조회한다. 읽음 시각은 `readAt`에 저장하며 반복 요청은 안 읽은 개수를 다시 감소시키지 않는다. 판매 취소 시 자동 종료된 대기 제안의 제안자에게 판매글당 `LISTING_CANCELED` 알림을 한 건씩 저장한다. 교환 대기자 대상 변경·품절 알림은 [프로젝트 범위](plan.md)의 ‘있으면 좋음’에 따른다.

## 배포 흐름으로 검증

| 단계 | 예시 | 확인할 데이터 |
| --- | --- | --- |
| 초기 준비 | 시드 판매자가 카드 3장을 보유하고, 새 회원이 가입한다. | 판매자 보유 3장, 구매자 보유 0장과 잔액 10P. |
| 판매 등록 | 판매자가 3장을 장당 4P에 등록한다. | 판매자 총 보유 3장, 판매 잔여 3장, 해당 카드 거래 가능 수량 0장. |
| 2장 구매 | 새 회원이 8P로 2장을 구매한다. | 구매 기록 1건, 구매자 잔액 2P, 판매자 잔액 8P 증가, 판매 잔여 1장. |
| 갤러리 확인 | 두 회원이 보유 수량을 확인한다. | 구매자 마이 갤러리 2장. 판매자는 총 보유 1장 중 1장이 판매 중이다. |

교환 대기 표시의 예로, 지우가 사 온 별 카드 2장 중 1장을 교환으로 제안하면 마이 갤러리에는 별 카드 2장이 보이고, 새 거래에 사용할 수 있는 수량은 1장이다. 0P 판매의 예로, 마켓플레이스의 0P 카드 1장을 구매하면 소유권과 판매 수량은 바뀌고 결제액은 0P로 기록된다.

## 랜덤 상자 보상 확률

| 보상 | 확률 |
| --- | ---: |
| 1P | 40% |
| 2P | 25% |
| 3P | 18% |
| 4P | 12% |
| 5P | 5% |

상자 한 번의 평균 보상은 2.17P다.
