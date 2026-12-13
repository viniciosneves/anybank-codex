package com.anybank.backend.transaction.dto;

import java.time.Instant;
import java.util.UUID;

public record TransactionResponse(UUID id, String type, String amount, Instant createdAt) {
}
