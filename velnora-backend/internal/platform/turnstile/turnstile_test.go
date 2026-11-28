package turnstile

import (
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestVerify(t *testing.T) {
	const valid = `{"success":true,"hostname":"velnora.studio","action":"contact"}`
	for _, tc := range []struct {
		name         string
		token        string
		response     string
		want         error
		skipProvider bool
	}{
		{name: "valid", token: "example-token", response: valid},
		{name: "missing token", response: valid, want: ErrRejected, skipProvider: true},
		{name: "oversized token", token: strings.Repeat("a", 2049), response: valid, want: ErrRejected, skipProvider: true},
		{name: "expired or reused", token: "example-token", response: `{"success":false,"error-codes":["timeout-or-duplicate"]}`, want: ErrRejected},
		{name: "other hostname", token: "example-token", response: `{"success":true,"hostname":"other.example","action":"contact"}`, want: ErrRejected},
		{name: "other action", token: "example-token", response: `{"success":true,"hostname":"velnora.studio","action":"login"}`, want: ErrRejected},
		{name: "unrecognized secret", token: "example-token", response: `{"success":false,"error-codes":["invalid-input-secret"]}`, want: ErrUnavailable},
		{name: "malformed response", token: "example-token", response: "unavailable", want: ErrUnavailable},
	} {
		t.Run(tc.name, func(t *testing.T) {
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if tc.skipProvider || r.Method != http.MethodPost || r.PostFormValue("secret") != "test-secret" || r.PostFormValue("response") != tc.token {
					t.Error("unexpected Siteverify request")
				}
				fmt.Fprint(w, tc.response)
			}))
			defer server.Close()

			verifier := New("test-secret", "", "https://velnora.studio")
			verifier.endpoint = server.URL
			if err := verifier.Verify(t.Context(), tc.token, "contact"); !errors.Is(err, tc.want) {
				t.Errorf("Verify() = %v, want %v", err, tc.want)
			}
		})
	}
}
