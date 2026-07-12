// Package respond provides standardised JSON response helpers for HTTP handlers.
// All controllers use these helpers so error formatting is consistent across the API.
package respond

import (
	"encoding/json"
	"log"
	"net/http"
)

// JSON writes v as JSON with the given status code.
func JSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(v); err != nil {
		log.Printf("respond.JSON encode error: %v", err)
	}
}

// OK writes v as JSON 200.
func OK(w http.ResponseWriter, v any) { JSON(w, http.StatusOK, v) }

// Created writes v as JSON 201.
func Created(w http.ResponseWriter, v any) { JSON(w, http.StatusCreated, v) }

// Error writes a JSON error body with the given status code.
func Error(w http.ResponseWriter, status int, msg string) {
	JSON(w, status, map[string]string{"error": msg})
}

// BadRequest writes a 400 JSON error.
func BadRequest(w http.ResponseWriter, msg string) { Error(w, http.StatusBadRequest, msg) }

// Unauthorized writes a 401 JSON error.
func Unauthorized(w http.ResponseWriter, msg string) { Error(w, http.StatusUnauthorized, msg) }

// NotFound writes a 404 JSON error.
func NotFound(w http.ResponseWriter, msg string) { Error(w, http.StatusNotFound, msg) }

// Internal writes a 500 JSON error and logs the real error.
func Internal(w http.ResponseWriter, logMsg string, err error) {
	log.Printf("%s: %v", logMsg, err)
	Error(w, http.StatusInternalServerError, "internal server error")
}
