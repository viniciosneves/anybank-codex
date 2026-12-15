package com.anybank.backend.transaction;

import java.util.UUID;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "app.security.jwt.secret=${random.value}${random.value}")
@AutoConfigureMockMvc
class TransactionControllerTests {

    private static final String URL = "/transactions";
    private static final String DEPOSIT = """
            {"type":"deposito","amount":"125.5"}
            """;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper mapper;

    @Test
    void persistsCrudAndIsolatesAccounts() throws Exception {
        String owner = registerAndLogin();
        String other = registerAndLogin();
        mvc.perform(get(URL).header(AUTHORIZATION, owner))
                .andExpect(status().isOk()).andExpect(content().json("[]"));

        MvcResult created = mvc.perform(post(URL).header(AUTHORIZATION, owner)
                .contentType(APPLICATION_JSON).content(DEPOSIT))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.amount").value("125.50"))
                .andReturn();
        String id = field(created, "id");
        String date = field(created, "createdAt");
        String detail = URL + "/" + id;
        assertEquals(detail, created.getResponse().getHeader("Location"));

        String second = field(mvc.perform(post(URL).header(AUTHORIZATION, owner)
                .contentType(APPLICATION_JSON).content(DEPOSIT))
                .andExpect(status().isCreated()).andReturn(), "id");
        mvc.perform(get(URL).header(AUTHORIZATION, owner))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(second))
                .andExpect(jsonPath("$[1].id").value(id));
        mvc.perform(get(detail).header(AUTHORIZATION, owner))
                .andExpect(status().isOk()).andExpect(jsonPath("$.createdAt").value(date));

        mvc.perform(get(URL).header(AUTHORIZATION, other))
                .andExpect(status().isOk()).andExpect(content().json("[]"));
        mvc.perform(get(detail).header(AUTHORIZATION, other))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.status").value(404));
        mvc.perform(put(detail).header(AUTHORIZATION, other)
                .contentType(APPLICATION_JSON).content(DEPOSIT)).andExpect(status().isNotFound());
        mvc.perform(delete(detail).header(AUTHORIZATION, other)).andExpect(status().isNotFound());

        mvc.perform(put(detail).header(AUTHORIZATION, owner)
                .contentType(APPLICATION_JSON).content("""
                        {"type":"doc-ted","amount":"47.09"}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.type").value("doc-ted"))
                .andExpect(jsonPath("$.amount").value("47.09"))
                .andExpect(jsonPath("$.createdAt").value(date));
        mvc.perform(get(detail).header(AUTHORIZATION, owner))
                .andExpect(status().isOk()).andExpect(jsonPath("$.amount").value("47.09"));
        mvc.perform(delete(detail).header(AUTHORIZATION, owner)).andExpect(status().isNoContent());
        mvc.perform(get(detail).header(AUTHORIZATION, owner)).andExpect(status().isNotFound());
    }

    @Test
    void requiresBearerTokenForEveryEndpoint() throws Exception {
        String detail = URL + "/" + UUID.randomUUID();
        mvc.perform(get(URL)).andExpect(status().isUnauthorized());
        mvc.perform(get(detail)).andExpect(status().isUnauthorized());
        mvc.perform(post(URL)).andExpect(status().isUnauthorized());
        mvc.perform(put(detail)).andExpect(status().isUnauthorized());
        mvc.perform(delete(detail)).andExpect(status().isUnauthorized());
        mvc.perform(get(URL).header(AUTHORIZATION, "Bearer invalid")).andExpect(status().isUnauthorized());
    }

    @Test
    void rejectsInvalidTypesAndAmounts() throws Exception {
        String owner = registerAndLogin();
        mvc.perform(post(URL).header(AUTHORIZATION, owner).contentType(APPLICATION_JSON)
                .content("""
                        {"type":"pix","amount":"0"}
                        """))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.length()").value(2));
        for (String amount : new String[]{"-0.01", "1.001", "10000000000000", "abc"}) {
            mvc.perform(post(URL).header(AUTHORIZATION, owner).contentType(APPLICATION_JSON)
                    .content("{\"type\":\"deposito\",\"amount\":\"" + amount + "\"}"))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("amount"));
        }
        mvc.perform(get(URL + "/invalid").header(AUTHORIZATION, owner))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors[0].field").value("id"));
    }

    private String registerAndLogin() throws Exception {
        String email = UUID.randomUUID() + "@anybank.test";
        mvc.perform(post("/auth/register").contentType(APPLICATION_JSON)
                .content("""
                        {"name":"Conta Teste","email":"%s","password":"Password123"}
                        """.formatted(email))).andExpect(status().isCreated());
        MvcResult response = mvc.perform(post("/auth/login").contentType(APPLICATION_JSON)
                .content("""
                        {"email":"%s","password":"Password123"}
                        """.formatted(email))).andExpect(status().isOk()).andReturn();
        return "Bearer " + field(response, "accessToken");
    }

    private String field(MvcResult result, String name) throws Exception {
        return mapper.readTree(result.getResponse().getContentAsByteArray()).get(name).asText();
    }
}
