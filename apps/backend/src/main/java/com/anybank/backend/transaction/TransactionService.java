package com.anybank.backend.transaction;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.anybank.backend.transaction.dto.TransactionRequest;
import com.anybank.backend.transaction.dto.TransactionResponse;

@Service
@Transactional(readOnly = true)
public class TransactionService {

    private final TransactionRepository repository;

    public TransactionService(TransactionRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public TransactionResponse create(UUID userId, TransactionRequest request) {
        return repository.save(new Transaction(userId, request)).toResponse();
    }

    public List<TransactionResponse> list(UUID userId) {
        return repository.findAllByUserIdOrderByCreatedAtDescIdDesc(userId)
                .stream().map(Transaction::toResponse).toList();
    }

    public TransactionResponse get(UUID userId, UUID id) {
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(TransactionNotFoundException::new).toResponse();
    }

    @Transactional
    public TransactionResponse update(UUID userId, UUID id, TransactionRequest request) {
        Transaction transaction = findForWrite(userId, id);
        transaction.update(request);
        return transaction.toResponse();
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        repository.delete(findForWrite(userId, id));
    }

    private Transaction findForWrite(UUID userId, UUID id) {
        return repository.findForWriteByIdAndUserId(id, userId)
                .orElseThrow(TransactionNotFoundException::new);
    }
}
