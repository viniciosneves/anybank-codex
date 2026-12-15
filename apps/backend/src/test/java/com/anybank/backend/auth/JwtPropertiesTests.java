package com.anybank.backend.auth;

import java.time.Duration;
import java.util.Arrays;
import java.util.Base64;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class JwtPropertiesTests {

    @Test
    void rejectsMissingMalformedAndShortKeys() {
        assertThrows(IllegalArgumentException.class, () -> properties(null));
        assertThrows(IllegalArgumentException.class, () -> properties(" "));
        assertThrows(IllegalArgumentException.class, () -> properties("invalid!"));
        assertThrows(IllegalArgumentException.class, () -> properties("YQ=="));
    }

    @Test
    void rejectsLegacyKeyAndEquivalentBase64AndHmacRepresentations() {
        String legacy = "Y2hhbmdlLW1lLXBsZWFzZS1jaGFuZ2UtbWUtcGxlYXNlLWNoYW5nZS1tZQ==";
        byte[] legacyBytes = Base64.getDecoder().decode(legacy);
        String zeroPadded = Base64.getEncoder().encodeToString(Arrays.copyOf(legacyBytes, 64));

        assertThrows(IllegalArgumentException.class, () -> properties(legacy));
        assertThrows(IllegalArgumentException.class, () -> properties(legacy.replace("=", "")));
        assertThrows(IllegalArgumentException.class, () -> properties(zeroPadded));
    }

    @Test
    void acceptsAnExplicitKeyOfAtLeast256Bits() {
        String testKey = "F3KfM2D/Xe8hGbtHzkQiQfIqzVvPosHElDzwPXhOBIY=";
        assertDoesNotThrow(() -> properties(testKey));
    }

    private JwtProperties properties(String secret) {
        return new JwtProperties("anybank", secret, Duration.ofSeconds(20), Duration.ofDays(7));
    }
}
