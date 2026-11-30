package com.faable.examples.api;

import java.time.Instant;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SecurityConfig {

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http, @Value("${faable.auth.domain}") String domain)
			throws Exception {
		http
			.authorizeHttpRequests(auth -> auth
				.requestMatchers("/api/public").permitAll()
				.requestMatchers("/api/orders").hasAuthority("SCOPE_read:orders")
				.anyRequest().authenticated())
			// Validates the bearer token with the JwtDecoder below. Missing or invalid token -> 401 with
			// WWW-Authenticate: Bearer [error="invalid_token"]; missing authority -> 403 with
			// error="insufficient_scope". Both come from Spring Security's bearer-token entry point
			// and access-denied handler.
			.oauth2ResourceServer(oauth2 -> oauth2
				.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()))
				// Spring Security serves /.well-known/oauth-protected-resource (RFC 9728) and points
				// to it from WWW-Authenticate; tell clients which authorization server issues the tokens.
				.protectedResourceMetadata(metadata -> metadata.protectedResourceMetadataCustomizer(builder -> builder
					.authorizationServer(normalizeDomain(domain))
					.scope("read:orders")
					.tlsClientCertificateBoundAccessTokens(false))))
			.cors(Customizer.withDefaults())
			// Bearer tokens only: no cookies, no sessions, so no CSRF to protect against.
			.csrf(csrf -> csrf.disable())
			.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
		return http.build();
	}

	/**
	 * Verifies the RS256 signature against the tenant's JWKS (keys resolved by kid and cached),
	 * plus iss, exp and aud. Spring checks iss and exp by default but NOT aud: without the audience
	 * validator, a token issued for any other API of the tenant (or a userinfo-only token, whose aud is
	 * {@code <issuer>/userinfo}) would be accepted.
	 */
	@Bean
	JwtDecoder jwtDecoder(@Value("${faable.auth.domain}") String domain,
			@Value("${faable.auth.audience}") String audience) {
		String issuer = normalizeDomain(domain);
		if (issuer.isEmpty() || audience.isBlank()) {
			throw new IllegalStateException("Set FAABLE_AUTH_DOMAIN and FAABLE_AUTH_AUDIENCE (see .env.example)");
		}
		NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(issuer + "/.well-known/jwks.json")
			// Pinned in code: the token header (controlled by the sender) never picks the algorithm.
			.jwsAlgorithm(SignatureAlgorithm.RS256)
			.build();
		decoder.setJwtValidator(tokenValidator(issuer, audience));
		return decoder;
	}

	static OAuth2TokenValidator<Jwt> tokenValidator(String issuer, String audience) {
		return new DelegatingOAuth2TokenValidator<>(
				JwtValidators.createDefaultWithIssuer(issuer), // iss + exp/nbf
				new JwtClaimValidator<Instant>(JwtClaimNames.EXP, Objects::nonNull), // exp is required
				new JwtClaimValidator<List<String>>(JwtClaimNames.AUD,
						aud -> aud != null && aud.contains(audience)));
	}

	/**
	 * Maps both {@code scope} and {@code permissions} (space-separated strings) to {@code SCOPE_*}
	 * authorities, so {@code hasAuthority("SCOPE_read:orders")} accepts either claim. Values are split on
	 * whitespace and compared exactly, so {@code read:orders_archive} does not grant {@code read:orders}.
	 */
	static JwtAuthenticationConverter jwtAuthenticationConverter() {
		JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
		converter.setJwtGrantedAuthoritiesConverter(scopesAndPermissions());
		return converter;
	}

	static Converter<Jwt, Collection<GrantedAuthority>> scopesAndPermissions() {
		return jwt -> Stream.of("scope", "permissions")
			.flatMap(claim -> words(jwt.getClaimAsString(claim)))
			.distinct()
			.<GrantedAuthority>map(value -> new SimpleGrantedAuthority("SCOPE_" + value))
			.toList();
	}

	private static Stream<String> words(String value) {
		return value == null ? Stream.empty() : Arrays.stream(value.trim().split("\\s+")).filter(s -> !s.isEmpty());
	}

	/** Any origin may call the API with a bearer token; no credentials (cookies) are involved. */
	@Bean
	CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration cors = new CorsConfiguration();
		cors.addAllowedOrigin("*");
		cors.setAllowedMethods(List.of("GET", "OPTIONS"));
		cors.setAllowedHeaders(List.of("Authorization", "Content-Type"));
		cors.setExposedHeaders(List.of("WWW-Authenticate"));
		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/api/**", cors);
		return source;
	}

	/**
	 * Accepts the tenant domain with or without protocol and returns the issuer:
	 * {@code acme.auth.faable.link} becomes {@code https://acme.auth.faable.link};
	 * {@code http://127.0.0.1:4010} stays as is. No trailing slash.
	 */
	static String normalizeDomain(String domain) {
		String value = domain == null ? "" : domain.trim().replaceAll("/+$", "");
		if (value.isEmpty()) {
			return "";
		}
		return value.startsWith("http://") || value.startsWith("https://") ? value : "https://" + value;
	}

}
