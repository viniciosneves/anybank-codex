package com.anybank.backend.transaction.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record TransactionRequest(
        @NotNull(message = "Informe o tipo da transação.")
        @Pattern(regexp = "cambio|doc-ted|emprestimo|deposito", message = "Selecione um tipo de transação válido.")
        String type,

        @NotNull(message = "Informe o valor da transação.")
        @Pattern(regexp = "[0-9]{1,13}([.][0-9]{1,2})?", message = "Informe um valor com até duas casas decimais.")
        @DecimalMin(value = "0.01", message = "Informe um valor maior que zero.")
        String amount
) {
}
