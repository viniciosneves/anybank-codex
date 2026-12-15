package com.anybank.backend.auth;

import java.time.Duration;
import java.util.Arrays;
import java.util.Base64;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.security.jwt")
public record JwtProperties(
        String issuer,
        String secret,
        Duration accessTokenTtl,
        Duration refreshTokenTtl
) {
    private static final int HS256_BLOCK_BYTES = 64;
    private static final byte[] LEGACY_KEY_BLOCK = Arrays.copyOf(
            Base64.getDecoder().decode("Y2hhbmdlLW1lLXBsZWFzZS1jaGFuZ2UtbWUtcGxlYXNlLWNoYW5nZS1tZQ=="),
            HS256_BLOCK_BYTES);

    public JwtProperties {
        if (secret == null || secret.isBlank()) {
            throw new IllegalArgumentException("Defina APP_SECURITY_JWT_SECRET para iniciar a aplicação.");
        }

        byte[] key;
        try {
            key = Base64.getDecoder().decode(secret);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException("APP_SECURITY_JWT_SECRET deve ser uma chave em Base64.");
        }
        if (key.length < 32) {
            throw new IllegalArgumentException("APP_SECURITY_JWT_SECRET deve ter pelo menos 32 bytes.");
        }

        // O HMAC preenche chaves curtas com zeros até completar o bloco.
        if (key.length <= HS256_BLOCK_BYTES
                && Arrays.equals(Arrays.copyOf(key, HS256_BLOCK_BYTES), LEGACY_KEY_BLOCK)) {
            throw new IllegalArgumentException("APP_SECURITY_JWT_SECRET contém a antiga chave padrão.");
        }
    }
}
