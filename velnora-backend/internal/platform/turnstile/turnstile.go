package turnstile

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
)

var (
	ErrRejected    = errors.New("turnstile token rejected")
	ErrUnavailable = errors.New("turnstile verification unavailable")
)

type Verifier struct {
	secret    string
	hostnames map[string]struct{}
	endpoint  string
	client    *http.Client
}

func New(secret, allowedHostnames, frontendURL string) *Verifier {
	if strings.TrimSpace(allowedHostnames) == "" {
		if frontend, err := url.Parse(frontendURL); err == nil {
			allowedHostnames = frontend.Hostname()
		}
	}
	hostnames := make(map[string]struct{})
	for _, hostname := range strings.Split(allowedHostnames, ",") {
		if hostname = strings.ToLower(strings.TrimSpace(hostname)); hostname != "" {
			hostnames[hostname] = struct{}{}
		}
	}
	return &Verifier{
		secret:    strings.TrimSpace(secret),
		hostnames: hostnames,
		endpoint:  "https://challenges.cloudflare.com/turnstile/v0/siteverify",
		client: &http.Client{
			Timeout: 5 * time.Second,
			CheckRedirect: func(_ *http.Request, _ []*http.Request) error {
				return http.ErrUseLastResponse
			},
		},
	}
}

func (v *Verifier) Verify(ctx context.Context, token, action string) error {
	if strings.TrimSpace(token) == "" || len(token) > 2048 {
		return ErrRejected
	}
	if v.secret == "" || len(v.hostnames) == 0 {
		return ErrUnavailable
	}

	form := url.Values{"secret": {v.secret}, "response": {token}}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, v.endpoint, strings.NewReader(form.Encode()))
	if err != nil {
		return ErrUnavailable
	}
	req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
	res, err := v.client.Do(req)
	if err != nil {
		return ErrUnavailable
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return ErrUnavailable
	}

	var result struct {
		Success    bool     `json:"success"`
		Action     string   `json:"action"`
		Hostname   string   `json:"hostname"`
		ErrorCodes []string `json:"error-codes"`
	}
	if err := json.NewDecoder(io.LimitReader(res.Body, 16<<10)).Decode(&result); err != nil {
		return ErrUnavailable
	}
	if !result.Success {
		for _, code := range result.ErrorCodes {
			switch code {
			case "missing-input-secret", "invalid-input-secret", "internal-error":
				return ErrUnavailable
			}
		}
		return ErrRejected
	}
	if _, allowed := v.hostnames[strings.ToLower(result.Hostname)]; !allowed || result.Action != action {
		return ErrRejected
	}
	return nil
}
