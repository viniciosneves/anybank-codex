CREATE TABLE transactions (
    id          UUID          PRIMARY KEY,
    user_id     UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(10)   NOT NULL CHECK (type IN ('cambio', 'doc-ted', 'emprestimo', 'deposito')),
    amount      NUMERIC(15,2) NOT NULL CHECK (amount > 0),
    created_at  TIMESTAMPTZ   NOT NULL
);

CREATE INDEX idx_transactions_user_created
    ON transactions (user_id, created_at DESC, id DESC);
