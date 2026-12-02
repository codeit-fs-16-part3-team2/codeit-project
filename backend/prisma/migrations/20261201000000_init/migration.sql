CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE exchange_offer_status AS ENUM (
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELED_BY_PROPOSER',
  'CLOSED_LISTING_CANCELED',
  'CLOSED_SOLD_OUT'
);

CREATE TYPE point_entry_kind AS ENUM (
  'SIGNUP_BONUS',
  'POINT_BOX_REWARD',
  'PURCHASE_DEBIT',
  'SALE_CREDIT'
);

CREATE TYPE notification_kind AS ENUM (
  'EXCHANGE_OFFER_RECEIVED',
  'EXCHANGE_APPROVED',
  'EXCHANGE_REJECTED',
  'PURCHASE_COMPLETED',
  'SALE_COMPLETED',
  'SOLD_OUT',
  'LISTING_CANCELED'
);

CREATE TABLE users (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  nickname TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  point_balance INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT user_pkey PRIMARY KEY (id),
  CONSTRAINT user_point_balance_check CHECK (point_balance >= 0),
  CONSTRAINT user_email_key UNIQUE (email),
  CONSTRAINT user_nickname_key UNIQUE (nickname)
);

CREATE TABLE sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  token_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT session_pkey PRIMARY KEY (id),
  CONSTRAINT session_token_hash_key UNIQUE (token_hash),
  CONSTRAINT session_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE photo_cards (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  created_by_user_id UUID,
  name TEXT NOT NULL,
  minimum_price INTEGER NOT NULL,
  grade TEXT NOT NULL,
  genre TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  issued_quantity INTEGER NOT NULL,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT photo_card_pkey PRIMARY KEY (id),
  CONSTRAINT photo_card_created_by_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT photo_card_minimum_price_check CHECK (minimum_price BETWEEN 0 AND 10000),
  CONSTRAINT photo_card_issued_quantity_check CHECK (issued_quantity > 0),
  CONSTRAINT photo_card_grade_check CHECK (grade IN ('COMMON', 'RARE', 'SUPER RARE', 'LEGENDARY')),
  CONSTRAINT photo_card_genre_check CHECK (genre IN ('앨범', '특전', '팬싸', '시즌그리팅', '팬미팅', '콘서트', 'MD', '콜라보', '팬클럽', '기타'))
);

CREATE TABLE inventories (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  photo_card_id UUID NOT NULL,
  owned_quantity INTEGER NOT NULL,
  last_acquired_at TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT inventory_pkey PRIMARY KEY (id),
  CONSTRAINT inventory_user_id_photo_card_id_key UNIQUE (user_id, photo_card_id),
  CONSTRAINT inventory_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT inventory_photo_card_id_fkey FOREIGN KEY (photo_card_id) REFERENCES photo_cards(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT inventory_owned_quantity_check CHECK (owned_quantity >= 0)
);

CREATE TABLE listings (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  inventory_id UUID NOT NULL,
  unit_price INTEGER NOT NULL,
  remaining_quantity INTEGER NOT NULL,
  wanted_grade TEXT,
  wanted_genre TEXT,
  wanted_description VARCHAR(200),
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ(3) NOT NULL,
  canceled_at TIMESTAMPTZ(3),
  CONSTRAINT listing_pkey PRIMARY KEY (id),
  CONSTRAINT listing_inventory_id_fkey FOREIGN KEY (inventory_id) REFERENCES inventories(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT listing_unit_price_check CHECK (unit_price BETWEEN 0 AND 10000),
  CONSTRAINT listing_remaining_quantity_check CHECK (remaining_quantity >= 0)
);

CREATE TABLE purchases (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL,
  buyer_id UUID NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price INTEGER NOT NULL,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT purchase_pkey PRIMARY KEY (id),
  CONSTRAINT purchase_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT purchase_buyer_id_fkey FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT purchase_quantity_check CHECK (quantity > 0),
  CONSTRAINT purchase_unit_price_check CHECK (unit_price BETWEEN 0 AND 10000)
);

CREATE TABLE exchange_offers (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL,
  offered_inventory_id UUID NOT NULL,
  status exchange_offer_status NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMPTZ(3),
  CONSTRAINT exchange_offer_pkey PRIMARY KEY (id),
  CONSTRAINT exchange_offer_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT exchange_offer_offered_inventory_id_fkey FOREIGN KEY (offered_inventory_id) REFERENCES inventories(id) ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE point_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  purchase_id UUID,
  kind point_entry_kind NOT NULL,
  amount INTEGER NOT NULL,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT point_entry_pkey PRIMARY KEY (id),
  CONSTRAINT point_entry_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT point_entry_purchase_id_fkey FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  recipient_id UUID NOT NULL,
  listing_id UUID NOT NULL,
  kind notification_kind NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMPTZ(3),
  CONSTRAINT notification_pkey PRIMARY KEY (id),
  CONSTRAINT notification_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT notification_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX session_user_id_idx ON sessions(user_id);
CREATE INDEX inventory_user_id_last_acquired_at_id_idx ON inventories(user_id, last_acquired_at, id);
CREATE INDEX inventory_photo_card_id_idx ON inventories(photo_card_id);
CREATE INDEX listing_inventory_id_idx ON listings(inventory_id);
CREATE INDEX listing_created_at_id_idx ON listings(created_at, id);
CREATE INDEX listing_unit_price_id_idx ON listings(unit_price, id);
CREATE INDEX purchase_listing_id_idx ON purchases(listing_id);
CREATE INDEX purchase_buyer_id_idx ON purchases(buyer_id);
CREATE INDEX exchange_offer_listing_id_status_idx ON exchange_offers(listing_id, status);
CREATE INDEX exchange_offer_offered_inventory_id_status_idx ON exchange_offers(offered_inventory_id, status);
CREATE INDEX point_entry_purchase_id_idx ON point_entries(purchase_id);
CREATE INDEX point_entry_user_id_kind_created_at_idx ON point_entries(user_id, kind, created_at);
CREATE INDEX notification_recipient_id_created_at_id_idx ON notifications(recipient_id, created_at, id);
CREATE INDEX notification_recipient_id_read_at_idx ON notifications(recipient_id, read_at);
CREATE INDEX notification_listing_id_idx ON notifications(listing_id);

CREATE FUNCTION check_listing_unit_price()
RETURNS TRIGGER AS $$
DECLARE
  card_minimum_price INTEGER;
BEGIN
  SELECT pc.minimum_price
  INTO card_minimum_price
  FROM inventories inv
  JOIN photo_cards pc ON pc.id = inv.photo_card_id
  WHERE inv.id = NEW.inventory_id;

  IF NEW.unit_price < card_minimum_price THEN
    RAISE EXCEPTION 'unitPrice is lower than PhotoCard.minimumPrice';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER listing_unit_price_check
BEFORE INSERT OR UPDATE OF unit_price, inventory_id ON listings
FOR EACH ROW
EXECUTE FUNCTION check_listing_unit_price();
