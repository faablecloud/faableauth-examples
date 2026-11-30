package main

import (
	"context"
	"fmt"
	"net/http"
	"slices"
	"strings"

	"github.com/MicahParks/keyfunc/v3"
	"github.com/golang-jwt/jwt/v5"
)

// Claims are the access-token claims this API reads. `scope` and `permissions` are
// space-separated strings, as Faable Auth issues them.
type Claims struct {
	Scope       string `json:"scope"`
	Permissions string `json:"permissions"`
	ClientID    string `json:"client_id"`
	jwt.RegisteredClaims
}

// Grants reports whether the token carries value in `scope` or in `permissions`.
// Both are split on whitespace and compared exactly: "read:orders_archive" does not grant "read:orders".
func (c *Claims) Grants(value string) bool {
	return slices.Contains(strings.Fields(c.Scope), value) ||
		slices.Contains(strings.Fields(c.Permissions), value)
}

type claimsKey struct{}

// ClaimsFrom returns the claims that RequireAuth stored in the request context.
func ClaimsFrom(ctx context.Context) *Claims {
	claims, _ := ctx.Value(claimsKey{}).(*Claims)
	return claims
}

// Verifier checks Faable Auth access tokens: RS256 signature against the tenant's JWKS
// (keys looked up by `kid`, cached and refreshed in the background), `iss`, `aud` and `exp`.
type Verifier struct {
	jwks   keyfunc.Keyfunc
	parser *jwt.Parser
}

func NewVerifier(ctx context.Context, issuer, audience string) (*Verifier, error) {
	jwks, err := keyfunc.NewDefaultCtx(ctx, []string{issuer + "/.well-known/jwks.json"})
	if err != nil {
		return nil, fmt.Errorf("loading the JWKS: %w", err)
	}
	return &Verifier{
		jwks: jwks,
		parser: jwt.NewParser(
			// The algorithm is fixed here and never taken from the token header,
			// which is controlled by whoever sends the token.
			jwt.WithValidMethods([]string{"RS256"}),
			jwt.WithIssuer(issuer),
			// A token requested without an audience has aud = <issuer>/userinfo; this rejects it.
			jwt.WithAudience(audience),
			jwt.WithExpirationRequired(),
		),
	}, nil
}

func (v *Verifier) Verify(ctx context.Context, raw string) (*Claims, error) {
	claims := &Claims{}
	if _, err := v.parser.ParseWithClaims(raw, claims, v.jwks.KeyfuncCtx(ctx)); err != nil {
		return nil, err
	}
	return claims, nil
}

// RequireAuth answers 401 unless the request carries a valid access token,
// and stores its claims in the request context.
func (v *Verifier) RequireAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		scheme, token, found := strings.Cut(r.Header.Get("Authorization"), " ")
		if !found || !strings.EqualFold(scheme, "Bearer") || strings.TrimSpace(token) == "" {
			w.Header().Set("WWW-Authenticate", `Bearer`)
			writeError(w, http.StatusUnauthorized, "unauthorized", "Missing bearer token")
			return
		}
		claims, err := v.Verify(r.Context(), strings.TrimSpace(token))
		if err != nil {
			w.Header().Set("WWW-Authenticate", `Bearer error="invalid_token"`)
			writeError(w, http.StatusUnauthorized, "invalid_token", "The access token is invalid")
			return
		}
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), claimsKey{}, claims)))
	})
}

// RequireScope answers 403 unless the token (already checked by RequireAuth) grants value.
func RequireScope(value string, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if claims := ClaimsFrom(r.Context()); claims == nil || !claims.Grants(value) {
			w.Header().Set("WWW-Authenticate", fmt.Sprintf(`Bearer error="insufficient_scope", scope=%q`, value))
			writeError(w, http.StatusForbidden, "insufficient_scope", "The access token does not grant "+value)
			return
		}
		next.ServeHTTP(w, r)
	})
}
