package com.anybank.backend.transaction;

import java.util.Optional;
import java.util.UUID;

import com.anybank.backend.transaction.dto.TransactionRequest;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TransactionServiceTests {

    private final UUID owner = UUID.randomUUID();
    private final TransactionRepository repository = mock(TransactionRepository.class);
    private final TransactionService service = new TransactionService(repository);
    private final TransactionRequest deposit = new TransactionRequest("deposito", "0.1");

    @Test
    void createsCanonicalAmountAndPreservesCreationDateOnUpdate() {
        when(repository.save(any(Transaction.class))).thenAnswer(invocation -> invocation.getArgument(0));
        var created = service.create(owner, deposit);
        assertEquals("0.10", created.amount());

        var transaction = new Transaction(owner, deposit);
        var before = transaction.toResponse();
        when(repository.findForWriteByIdAndUserId(before.id(), owner)).thenReturn(Optional.of(transaction));
        var after = service.update(owner, before.id(), new TransactionRequest("doc-ted", "1"));
        assertEquals("1.00", after.amount());
        assertEquals("doc-ted", after.type());
        assertEquals(before.createdAt(), after.createdAt());
        assertEquals(before.id(), after.id());
    }

    @Test
    void refusesAnIdThatDoesNotBelongToTheCaller() {
        UUID id = UUID.randomUUID();
        assertThrows(TransactionNotFoundException.class, () -> service.get(owner, id));
        assertThrows(TransactionNotFoundException.class, () -> service.update(owner, id, deposit));
        assertThrows(TransactionNotFoundException.class, () -> service.delete(owner, id));
        verify(repository, never()).delete(any());
    }
}
