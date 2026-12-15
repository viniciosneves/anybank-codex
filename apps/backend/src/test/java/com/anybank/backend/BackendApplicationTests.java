package com.anybank.backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = "app.security.jwt.secret=${random.value}${random.value}")
class BackendApplicationTests {

	@Test
	void contextLoads() {
	}

}
