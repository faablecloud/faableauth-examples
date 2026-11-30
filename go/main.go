// A Go API protected by Faable Auth, using only the standard library's net/http router.
package main

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strings"
)

func main() {
	issuer := normalizeDomain(os.Getenv("FAABLE_AUTH_DOMAIN"))
	audience := os.Getenv("FAABLE_AUTH_AUDIENCE")
	if issuer == "" || audience == "" {
		log.Fatal("Set FAABLE_AUTH_DOMAIN and FAABLE_AUTH_AUDIENCE (see .env.example)")
	}
	port := os.Getenv("PORT")
	if port == "" {
		port = "8000"
	}

	verifier, err := NewVerifier(context.Background(), issuer, audience)
	if err != nil {
		log.Fatal(err)
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/public", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{"message": "Public route: no token needed."})
	})
	mux.Handle("GET /api/private", verifier.RequireAuth(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		claims := ClaimsFrom(r.Context())
		writeJSON(w, http.StatusOK, map[string]any{
			"message":     "Private route: your access token is valid.",
			"sub":         claims.Subject,
			"scope":       claims.Scope,
			"permissions": claims.Permissions,
			"client_id":   claims.ClientID,
		})
	})))
	mux.Handle("GET /api/orders", verifier.RequireAuth(RequireScope("read:orders", http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]any{
			"orders": []map[string]any{
				{"id": "ord_1001", "item": "Coffee beans", "quantity": 2},
				{"id": "ord_1002", "item": "Grinder", "quantity": 1},
			},
			"sub": ClaimsFrom(r.Context()).Subject,
		})
	}))))

	log.Printf("Listening on http://localhost:%s (issuer %s, audience %s)", port, issuer, audience)
	log.Fatal(http.ListenAndServe(":"+port, cors(mux)))
}

// normalizeDomain accepts the tenant domain with or without protocol and returns the issuer:
// "acme.auth.faable.link" -> "https://acme.auth.faable.link"; "http://127.0.0.1:4010" stays as is.
func normalizeDomain(domain string) string {
	domain = strings.TrimRight(strings.TrimSpace(domain), "/")
	if domain == "" {
		return ""
	}
	if !strings.HasPrefix(domain, "http://") && !strings.HasPrefix(domain, "https://") {
		domain = "https://" + domain
	}
	return domain
}

// cors lets any origin call the API with a bearer token (no cookies are involved).
func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("Access-Control-Allow-Origin", "*")
		h.Set("Access-Control-Expose-Headers", "WWW-Authenticate")
		if r.Method == http.MethodOptions && r.Header.Get("Access-Control-Request-Method") != "" {
			h.Set("Access-Control-Allow-Methods", "GET, OPTIONS")
			h.Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			h.Set("Access-Control-Max-Age", "600")
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}

func writeError(w http.ResponseWriter, status int, code, description string) {
	writeJSON(w, status, map[string]string{"error": code, "error_description": description})
}
