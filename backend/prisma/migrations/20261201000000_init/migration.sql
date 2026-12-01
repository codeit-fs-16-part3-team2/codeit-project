CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE "ExchangeOfferStatus" AS ENUM (
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELED_BY_PROPOSER',
  'CLOSED_LISTING_CANCELED',
  'CLOSED_SOLD_OUT'
);

CREATE TYPE "PointEntryKind" AS ENUM (
  'SIGNUP_BONUS',
  'POINT_BOX_REWARD',
  'PURCHASE_DEBIT',
  'SALE_CREDIT'
);

CREATE TYPE "NotificationKind" AS ENUM (
  'EXCHANGE_OFFER_RECEIVED',
  'EXCHANGE_APPROVED',
  'EXCHANGE_REJECTED',
  'PURCHASE_COMPLETED',
  'SALE_COMPLETED',
  'SOLD_OUT',
  'LISTING_CANCELED'
);

CREATE TABLE "User" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "email" TEXT NOT NULL,
  "nickname" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "pointBalance" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "User_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "User_pointBalance_check" CHECK ("pointBalance" >= 0),
  CONSTRAINT "User_email_key" UNIQUE ("email"),
  CONSTRAINT "User_nickname_key" UNIQUE ("nickname")
);

CREATE TABLE "Session" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Session_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Session_tokenHash_key" UNIQUE ("tokenHash"),
  CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "PhotoCard" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdByUserId" UUID,
  "name" TEXT NOT NULL,
  "minimumPrice" INTEGER NOT NULL,
  "grade" TEXT NOT NULL,
  "genre" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "imageUrl" TEXT NOT NULL,
  "issuedQuantity" INTEGER NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PhotoCard_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PhotoCard_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "PhotoCard_minimumPrice_check" CHECK ("minimumPrice" BETWEEN 0 AND 10000),
  CONSTRAINT "PhotoCard_issuedQuantity_check" CHECK ("issuedQuantity" > 0),
  CONSTRAINT "PhotoCard_grade_check" CHECK ("grade" IN ('COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY')),
  CONSTRAINT "PhotoCard_genre_check" CHECK ("genre" IN ('앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타'))
);

CREATE TABLE "Inventory" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "photoCardId" UUID NOT NULL,
  "ownedQuantity" INTEGER NOT NULL,
  "lastAcquiredAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "Inventory_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Inventory_userId_photoCardId_key" UNIQUE ("userId", "photoCardId"),
  CONSTRAINT "Inventory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Inventory_photoCardId_fkey" FOREIGN KEY ("photoCardId") REFERENCES "PhotoCard"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Inventory_ownedQuantity_check" CHECK ("ownedQuantity" >= 0)
);

CREATE TABLE "Listing" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "inventoryId" UUID NOT NULL,
  "unitPrice" INTEGER NOT NULL,
  "remainingQuantity" INTEGER NOT NULL,
  "wantedGrade" TEXT,
  "wantedGenre" TEXT,
  "wantedDescription" VARCHAR(200),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  "canceledAt" TIMESTAMPTZ(3),
  CONSTRAINT "Listing_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Listing_inventoryId_fkey" FOREIGN KEY ("inventoryId") REFERENCES "Inventory"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Listing_unitPrice_check" CHECK ("unitPrice" BETWEEN 0 AND 10000),
  CONSTRAINT "Listing_remainingQuantity_check" CHECK ("remainingQuantity" >= 0)
);

CREATE TABLE "Purchase" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "listingId" UUID NOT NULL,
  "buyerId" UUID NOT NULL,
  "quantity" INTEGER NOT NULL,
  "unitPrice" INTEGER NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Purchase_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Purchase_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Purchase_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Purchase_quantity_check" CHECK ("quantity" > 0),
  CONSTRAINT "Purchase_unitPrice_check" CHECK ("unitPrice" BETWEEN 0 AND 10000)
);

CREATE TABLE "ExchangeOffer" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "listingId" UUID NOT NULL,
  "offeredInventoryId" UUID NOT NULL,
  "status" "ExchangeOfferStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMPTZ(3),
  CONSTRAINT "ExchangeOffer_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ExchangeOffer_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "ExchangeOffer_offeredInventoryId_fkey" FOREIGN KEY ("offeredInventoryId") REFERENCES "Inventory"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "PointEntry" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  "purchaseId" UUID,
  "kind" "PointEntryKind" NOT NULL,
  "amount" INTEGER NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PointEntry_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PointEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "PointEntry_purchaseId_fkey" FOREIGN KEY ("purchaseId") REFERENCES "Purchase"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "Notification" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "recipientId" UUID NOT NULL,
  "listingId" UUID NOT NULL,
  "kind" "NotificationKind" NOT NULL,
  "message" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "readAt" TIMESTAMPTZ(3),
  CONSTRAINT "Notification_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Notification_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Notification_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Inventory_userId_lastAcquiredAt_id_idx" ON "Inventory"("userId", "lastAcquiredAt", "id");
CREATE INDEX "Inventory_photoCardId_idx" ON "Inventory"("photoCardId");
CREATE INDEX "Listing_inventoryId_idx" ON "Listing"("inventoryId");
CREATE INDEX "Listing_createdAt_id_idx" ON "Listing"("createdAt", "id");
CREATE INDEX "Listing_unitPrice_id_idx" ON "Listing"("unitPrice", "id");
CREATE INDEX "Purchase_listingId_idx" ON "Purchase"("listingId");
CREATE INDEX "Purchase_buyerId_idx" ON "Purchase"("buyerId");
CREATE INDEX "ExchangeOffer_listingId_status_idx" ON "ExchangeOffer"("listingId", "status");
CREATE INDEX "ExchangeOffer_offeredInventoryId_status_idx" ON "ExchangeOffer"("offeredInventoryId", "status");
CREATE INDEX "PointEntry_purchaseId_idx" ON "PointEntry"("purchaseId");
CREATE INDEX "PointEntry_userId_kind_createdAt_idx" ON "PointEntry"("userId", "kind", "createdAt");
CREATE INDEX "Notification_recipientId_createdAt_id_idx" ON "Notification"("recipientId", "createdAt", "id");
CREATE INDEX "Notification_recipientId_readAt_idx" ON "Notification"("recipientId", "readAt");
CREATE INDEX "Notification_listingId_idx" ON "Notification"("listingId");

CREATE FUNCTION "check_listing_unit_price"()
RETURNS TRIGGER AS $$
DECLARE
  card_minimum_price INTEGER;
BEGIN
  SELECT pc."minimumPrice"
  INTO card_minimum_price
  FROM "Inventory" inv
  JOIN "PhotoCard" pc ON pc."id" = inv."photoCardId"
  WHERE inv."id" = NEW."inventoryId";

  IF NEW."unitPrice" < card_minimum_price THEN
    RAISE EXCEPTION 'unitPrice is lower than PhotoCard.minimumPrice';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "Listing_unitPrice_check"
BEFORE INSERT OR UPDATE OF "unitPrice", "inventoryId" ON "Listing"
FOR EACH ROW
EXECUTE FUNCTION "check_listing_unit_price"();
