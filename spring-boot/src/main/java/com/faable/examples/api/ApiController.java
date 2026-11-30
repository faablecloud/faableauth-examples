package com.faable.examples.api;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The three routes every API example in this repo exposes. Access rules live in {@link SecurityConfig}. */
@RestController
@RequestMapping("/api")
public class ApiController {

	@GetMapping("/public")
	public Map<String, Object> publicRoute() {
		return Map.of("message", "Public route: no token needed.");
	}

	@GetMapping("/private")
	public Map<String, Object> privateRoute(@AuthenticationPrincipal Jwt jwt) {
		Map<String, Object> body = new LinkedHashMap<>();
		body.put("message", "Private route: your access token is valid.");
		body.put("sub", jwt.getSubject());
		body.put("scope", jwt.getClaimAsString("scope"));
		body.put("permissions", jwt.getClaimAsString("permissions"));
		body.put("client_id", jwt.getClaimAsString("client_id"));
		return body;
	}

	@GetMapping("/orders")
	public Map<String, Object> orders(@AuthenticationPrincipal Jwt jwt) {
		return Map.of(
				"orders", List.of(
						Map.of("id", "ord_1001", "item", "Coffee beans", "quantity", 2),
						Map.of("id", "ord_1002", "item", "Grinder", "quantity", 1)),
				"sub", jwt.getSubject());
	}

}
