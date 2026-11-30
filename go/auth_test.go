package main

import "testing"

func TestNormalizeDomain(t *testing.T) {
	cases := map[string]string{
		"acme.auth.faable.link":          "https://acme.auth.faable.link",
		"https://acme.auth.faable.link/": "https://acme.auth.faable.link",
		"http://127.0.0.1:4010":          "http://127.0.0.1:4010",
		"":                               "",
	}
	for in, want := range cases {
		if got := normalizeDomain(in); got != want {
			t.Errorf("normalizeDomain(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestGrants(t *testing.T) {
	cases := []struct {
		claims Claims
		want   bool
	}{
		{Claims{Scope: "openid read:orders"}, true},
		{Claims{Permissions: "write:orders read:orders"}, true},
		{Claims{Scope: "read:orders_archive"}, false},
		{Claims{Scope: "openid profile"}, false},
	}
	for _, c := range cases {
		if got := c.claims.Grants("read:orders"); got != c.want {
			t.Errorf("Grants(read:orders) with scope %q, permissions %q = %v, want %v",
				c.claims.Scope, c.claims.Permissions, got, c.want)
		}
	}
}
