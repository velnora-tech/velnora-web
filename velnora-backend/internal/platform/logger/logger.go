package logger

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"runtime"
	"strings"
	"time"

	chiMiddleware "github.com/go-chi/chi/v5/middleware"
	"github.com/velnora/velnora-backend/internal/platform/middleware"
	"go.opentelemetry.io/contrib/bridges/otelslog"
	"go.opentelemetry.io/otel/trace"
)

// ContextHandler wraps slog.Handler to inject contextual fields (Request ID, User ID, Trace/Span ID) automatically.
type ContextHandler struct {
	slog.Handler
}

// Handle extracts contextual fields and appends them to the record before writing.
func (h *ContextHandler) Handle(ctx context.Context, r slog.Record) error {
	if ctx == nil {
		return h.Handler.Handle(ctx, r)
	}

	// 1. Extract Request ID
	if reqID := chiMiddleware.GetReqID(ctx); reqID != "" {
		r.AddAttrs(slog.String("request_id", reqID))
	}

	// 2. Extract User ID from JWT Auth middleware context
	if userID, ok := middleware.UserIDFromContext(ctx); ok {
		r.AddAttrs(slog.Any("user_id", userID))
	}

	// 3. Extract OpenTelemetry Trace and Span context
	if spanCtx := trace.SpanContextFromContext(ctx); spanCtx.IsValid() {
		r.AddAttrs(
			slog.String("trace_id", spanCtx.TraceID().String()),
			slog.String("span_id", spanCtx.SpanID().String()),
		)
	}

	return h.Handler.Handle(ctx, r)
}

// DevHandler implements slog.Handler for pretty, human-readable development output.
type DevHandler struct {
	level slog.Level
	attrs []slog.Attr
	group string
}

// NewDevHandler creates a new DevHandler with the given log level.
func NewDevHandler(level slog.Level) *DevHandler {
	return &DevHandler{level: level}
}

func (h *DevHandler) Enabled(ctx context.Context, lvl slog.Level) bool {
	return lvl >= h.level
}

func (h *DevHandler) Handle(ctx context.Context, r slog.Record) error {
	timeStr := r.Time.Format("15:04:05.000")
	levelStr := r.Level.String()

	var colorStart, colorEnd string
	switch r.Level {
	case slog.LevelDebug:
		colorStart = "\033[36m" // Cyan
		colorEnd = "\033[0m"
	case slog.LevelInfo:
		colorStart = "\033[32m" // Green
		colorEnd = "\033[0m"
	case slog.LevelWarn:
		colorStart = "\033[33m" // Yellow
		colorEnd = "\033[0m"
	case slog.LevelError:
		colorStart = "\033[31m" // Red
		colorEnd = "\033[0m"
	}

	// Gather all attributes
	attrs := make([]slog.Attr, 0, len(h.attrs)+r.NumAttrs())
	attrs = append(attrs, h.attrs...)
	r.Attrs(func(a slog.Attr) bool {
		attrs = append(attrs, a)
		return true
	})

	// Special formatting for HTTP requests log
	if strings.HasPrefix(r.Message, "HTTP ") && strings.Contains(r.Message, " -> ") {
		var method, path, clientIP string
		var status int
		var durationUs int64

		for _, attr := range attrs {
			switch attr.Key {
			case "method":
				method = attr.Value.String()
			case "path":
				path = attr.Value.String()
			case "status":
				status = int(attr.Value.Int64())
			case "duration_us":
				durationUs = attr.Value.Int64()
			case "client_ip":
				clientIP = attr.Value.String()
			}
		}

		// Human readable duration
		var durationStr string
		if durationUs >= 1000000 {
			durationStr = fmt.Sprintf("%.2fs", float64(durationUs)/1000000.0)
		} else if durationUs >= 1000 {
			durationStr = fmt.Sprintf("%.2fms", float64(durationUs)/1000.0)
		} else {
			durationStr = fmt.Sprintf("%dµs", durationUs)
		}

		// Color status code
		var statusColor string
		if status >= 200 && status < 300 {
			statusColor = "\033[32m" // Green
		} else if status >= 300 && status < 400 {
			statusColor = "\033[34m" // Blue
		} else if status >= 400 && status < 500 {
			statusColor = "\033[33m" // Yellow
		} else {
			statusColor = "\033[31m" // Red
		}

		fmt.Printf("%s %s[%s]%s %s %s -> %s%d%s (%s) from %s\n",
			timeStr,
			colorStart, levelStr, colorEnd,
			method,
			path,
			statusColor, status, "\033[0m",
			durationStr,
			clientIP,
		)
		return nil
	}

	// Normal messages
	fmt.Printf("%s %s[%s]%s %s", timeStr, colorStart, levelStr, colorEnd, r.Message)

	// Format any extra attributes key-value style
	var extraAttrs []string
	for _, attr := range attrs {
		// Skip tracing and request IDs to keep console clean
		if attr.Key == "request_id" || attr.Key == "trace_id" || attr.Key == "span_id" {
			continue
		}

		val := attr.Value.Any()
		key := strings.ToLower(attr.Key)
		// Mask sensitive fields
		if key == "password" || key == "pass" || key == "jwt" || key == "token" ||
			key == "cookie" || key == "authorization" || key == "secret" ||
			key == "api_key" || key == "apikey" || key == "client_secret" {
			val = "[MASKED]"
		}
		extraAttrs = append(extraAttrs, fmt.Sprintf("%s=%v", attr.Key, val))
	}

	if len(extraAttrs) > 0 {
		fmt.Printf(" \033[90m{%s}\033[0m", strings.Join(extraAttrs, ", "))
	}
	fmt.Println()

	return nil
}

func (h *DevHandler) WithAttrs(attrs []slog.Attr) slog.Handler {
	newAttrs := make([]slog.Attr, len(h.attrs)+len(attrs))
	copy(newAttrs, h.attrs)
	copy(newAttrs[len(h.attrs):], attrs)
	return &DevHandler{
		level: h.level,
		attrs: newAttrs,
		group: h.group,
	}
}

func (h *DevHandler) WithGroup(name string) slog.Handler {
	return &DevHandler{
		level: h.level,
		attrs: h.attrs,
		group: name,
	}
}

// LevelFilterHandler acts as a decorator to filter slog records by level.
type LevelFilterHandler struct {
	Level   slog.Level
	Handler slog.Handler
}

// Enabled returns true if the log level meets the threshold.
func (l *LevelFilterHandler) Enabled(ctx context.Context, level slog.Level) bool {
	return level >= l.Level
}

// Handle executes the decorated handler if the log level is enabled.
func (l *LevelFilterHandler) Handle(ctx context.Context, r slog.Record) error {
	if r.Level >= l.Level {
		return l.Handler.Handle(ctx, r)
	}
	return nil
}

// WithAttrs returns a decorated handler with attributes.
func (l *LevelFilterHandler) WithAttrs(attrs []slog.Attr) slog.Handler {
	return &LevelFilterHandler{
		Level:   l.Level,
		Handler: l.Handler.WithAttrs(attrs),
	}
}

// WithGroup returns a decorated handler with groups.
func (l *LevelFilterHandler) WithGroup(name string) slog.Handler {
	return &LevelFilterHandler{
		Level:   l.Level,
		Handler: l.Handler.WithGroup(name),
	}
}

// MultiHandler splits log writing across multiple sub-handlers.
type MultiHandler struct {
	Handlers []slog.Handler
}

// Enabled returns true if at least one handler is enabled.
func (m *MultiHandler) Enabled(ctx context.Context, level slog.Level) bool {
	for _, h := range m.Handlers {
		if h.Enabled(ctx, level) {
			return true
		}
	}
	return false
}

// Handle writes the log record to all sub-handlers.
func (m *MultiHandler) Handle(ctx context.Context, r slog.Record) error {
	for _, h := range m.Handlers {
		if h.Enabled(ctx, r.Level) {
			_ = h.Handle(ctx, r)
		}
	}
	return nil
}

// WithAttrs returns a MultiHandler with added attributes.
func (m *MultiHandler) WithAttrs(attrs []slog.Attr) slog.Handler {
	var newHandlers []slog.Handler
	for _, h := range m.Handlers {
		newHandlers = append(newHandlers, h.WithAttrs(attrs))
	}
	return &MultiHandler{Handlers: newHandlers}
}

// WithGroup returns a MultiHandler with grouped properties.
func (m *MultiHandler) WithGroup(name string) slog.Handler {
	var newHandlers []slog.Handler
	for _, h := range m.Handlers {
		newHandlers = append(newHandlers, h.WithGroup(name))
	}
	return &MultiHandler{Handlers: newHandlers}
}

// BetterStackHandler is a custom slog.Handler that forwards logs asynchronously to Better Stack.
type BetterStackHandler struct {
	token string
	level slog.Level
	ch    chan map[string]any
}

// NewBetterStackHandler creates a new BetterStackHandler and starts its worker.
func NewBetterStackHandler(token string, level slog.Level) *BetterStackHandler {
	h := &BetterStackHandler{
		token: token,
		level: level,
		ch:    make(chan map[string]any, 1000),
	}
	go h.worker()
	return h
}

func (h *BetterStackHandler) Enabled(ctx context.Context, level slog.Level) bool {
	return level >= h.level
}

func (h *BetterStackHandler) Handle(ctx context.Context, r slog.Record) error {
	payload := map[string]any{
		"dt":      r.Time.Format(time.RFC3339Nano),
		"level":   r.Level.String(),
		"message": r.Message,
	}

	// Extract standard slog attributes
	r.Attrs(func(a slog.Attr) bool {
		payload[a.Key] = a.Value.Any()
		return true
	})

	// Add context fields
	if ctx != nil {
		if reqID := chiMiddleware.GetReqID(ctx); reqID != "" {
			payload["request_id"] = reqID
		}
		if userID, ok := middleware.UserIDFromContext(ctx); ok {
			payload["user_id"] = userID
		}
		if spanCtx := trace.SpanContextFromContext(ctx); spanCtx.IsValid() {
			payload["trace_id"] = spanCtx.TraceID().String()
			payload["span_id"] = spanCtx.SpanID().String()
		}
	}

	select {
	case h.ch <- payload:
	default:
		// Queue full, drop log to prevent blocking the application
	}
	return nil
}

func (h *BetterStackHandler) WithAttrs(attrs []slog.Attr) slog.Handler {
	return h
}

func (h *BetterStackHandler) WithGroup(name string) slog.Handler {
	return h
}

func (h *BetterStackHandler) worker() {
	client := &http.Client{Timeout: 5 * time.Second}
	for payload := range h.ch {
		body, err := json.Marshal(payload)
		if err != nil {
			continue
		}
		req, err := http.NewRequest("POST", "https://in.logs.betterstack.com", bytes.NewReader(body))
		if err != nil {
			continue
		}
		req.Header.Set("Authorization", "Bearer "+h.token)
		req.Header.Set("Content-Type", "application/json")
		resp, err := client.Do(req)
		if err == nil {
			_ = resp.Body.Close()
		}
	}
}

// InitLogger initializes the global slog logger with the given level, environment, and sensitive field masking.
func InitLogger(levelStr string, env string, token string) {
	level := parseLevel(levelStr)

	var baseHandler slog.Handler
	if strings.ToLower(env) == "development" || strings.ToLower(env) == "local" {
		baseHandler = NewDevHandler(level)
	} else {
		opts := &slog.HandlerOptions{
			Level:       level,
			ReplaceAttr: replaceAttr,
			AddSource:   true, // Enable source code file and line logging
		}
		jsonHandler := slog.NewJSONHandler(os.Stdout, opts)
		rawOtelHandler := otelslog.NewHandler("velnora-backend")
		otelHandler := &LevelFilterHandler{
			Level:   level,
			Handler: rawOtelHandler,
		}

		handlers := []slog.Handler{jsonHandler, otelHandler}
		if token != "" {
			handlers = append(handlers, NewBetterStackHandler(token, level))
		}

		baseHandler = &MultiHandler{
			Handlers: handlers,
		}
	}

	contextHandler := &ContextHandler{Handler: baseHandler}

	logger := slog.New(contextHandler)
	slog.SetDefault(logger)
}

// LogError logs a detailed structured error representation with endpoint, request ID, user ID and stack traces when relevant.
func LogError(ctx context.Context, msg string, err error, fields ...slog.Attr) {
	if err == nil {
		return
	}

	// Resolve the program counter (PC) of the caller of LogError (skip 2 frames to get the code caller site)
	var pcs [1]uintptr
	runtime.Callers(2, pcs[:])
	pc := pcs[0]

	// Extract endpoint path from context
	endpoint := ""
	if path, ok := middleware.RequestPathFromContext(ctx); ok {
		endpoint = path
	}

	// Automatically capture stack trace for errors
	stack := make([]byte, 2048)
	length := runtime.Stack(stack, false)

	// Create a slog record with the caller PC
	r := slog.NewRecord(time.Now(), slog.LevelError, msg, pc)
	r.AddAttrs(
		slog.String("error", err.Error()),
		slog.String("stack_trace", string(stack[:length])),
	)
	if endpoint != "" {
		r.AddAttrs(slog.String("endpoint", endpoint))
	}
	r.AddAttrs(fields...)

	// Pass the record to the default logger handler
	_ = slog.Default().Handler().Handle(ctx, r)
}

// replaceAttr masks sensitive credentials and variables in logged output.
func replaceAttr(groups []string, a slog.Attr) slog.Attr {
	key := strings.ToLower(a.Key)
	if key == "password" || key == "pass" || key == "jwt" || key == "token" ||
		key == "cookie" || key == "authorization" || key == "secret" ||
		key == "api_key" || key == "apikey" || key == "client_secret" {
		return slog.String(a.Key, "[MASKED]")
	}

	// Always format timestamp explicitly
	if a.Key == slog.TimeKey {
		if t, ok := a.Value.Any().(time.Time); ok {
			return slog.String(slog.TimeKey, t.Format(time.RFC3339Nano))
		}
	}

	return a
}

// parseLevel map level configuration values to slog.Level.
func parseLevel(lvl string) slog.Level {
	switch strings.ToLower(lvl) {
	case "debug":
		return slog.LevelDebug
	case "warn":
		return slog.LevelWarn
	case "error":
		return slog.LevelError
	case "info":
		fallthrough
	default:
		return slog.LevelInfo
	}
}
