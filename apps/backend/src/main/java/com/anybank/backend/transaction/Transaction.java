package com.anybank.backend.transaction;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import com.anybank.backend.transaction.dto.TransactionRequest;
import com.anybank.backend.transaction.dto.TransactionResponse;

@Entity
@Table(name = "transactions")
public class Transaction {

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, length = 10)
    private String type;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Transaction() {
    }

    Transaction(UUID userId, TransactionRequest request) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.createdAt = Instant.now().truncatedTo(ChronoUnit.MICROS);
        update(request);
    }

    void update(TransactionRequest request) {
        this.type = request.type();
        this.amount = new BigDecimal(request.amount()).setScale(2);
    }

    TransactionResponse toResponse() {
        return new TransactionResponse(id, type, amount.toPlainString(), createdAt);
    }
}
