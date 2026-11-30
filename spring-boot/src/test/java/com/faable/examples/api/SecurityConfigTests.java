package com.faable.examples.api;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.Jwt;

class SecurityConfigTests {

	private static final String ISSUER = "https://acme.auth.faable.link";
	private static final String AUDIENCE = "https://api.example.com";

	private static Jwt.Builder token() {
		Instant now = Instant.now();
		return Jwt.withTokenValue("token")
			.header("alg", "RS256")
			.issuer(ISSUER)
			.subject("user_123")
			.issuedAt(now)
			.expiresAt(now.plusSeconds(300));
	}

	@Test
	void normalizesTheDomain() {
		assertThat(SecurityConfig.normalizeDomain("acme.auth.faable.link")).isEqualTo(ISSUER);
		assertThat(SecurityConfig.normalizeDomain("https://acme.auth.faable.link/")).isEqualTo(ISSUER);
		assertThat(SecurityConfig.normalizeDomain("http://127.0.0.1:4010")).isEqualTo("http://127.0.0.1:4010");
	}

	@Test
	void acceptsOnlyThisApisAudience() {
		OAuth2TokenValidator<Jwt> validator = SecurityConfig.tokenValidator(ISSUER, AUDIENCE);
		assertThat(validator.validate(token().audience(List.of(AUDIENCE)).build()).hasErrors()).isFalse();
		assertThat(validator.validate(token().audience(List.of(ISSUER + "/userinfo")).build()).hasErrors()).isTrue();
		assertThat(validator.validate(token().audience(List.of(AUDIENCE)).issuer("https://other.example").build())
			.hasErrors()).isTrue();
	}

	@Test
	void mapsScopeAndPermissionsToAuthorities() {
		Jwt jwt = token().claim("scope", "openid  read:orders_archive").claim("permissions", "read:orders").build();
		List<String> authorities = SecurityConfig.scopesAndPermissions().convert(jwt).stream()
			.map(GrantedAuthority::getAuthority)
			.toList();
		assertThat(authorities).containsExactly("SCOPE_openid", "SCOPE_read:orders_archive", "SCOPE_read:orders");
	}

}
