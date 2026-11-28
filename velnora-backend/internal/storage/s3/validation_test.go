package s3

import (
	"testing"
)

func TestSanitizeFilename(t *testing.T) {
	tests := []struct {
		name     string
		filename string
		expected string
	}{
		{"Simple", "test.txt", "test.txt"},
		{"Spaces", "test file.pdf", "test_file.pdf"},
		{"Special chars", "test#@!file.png", "test_file.png"},
		{"Multiple dots", "test.pb.zip", "test_pb.zip"},
		{"Traversal attempt", "../../malicious.sh", "malicious.sh"},
		{"Backslashes", "some\\path\\file.docx", "file.docx"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			actual := SanitizeFilename(tt.filename)
			if actual != tt.expected {
				t.Errorf("SanitizeFilename(%q) = %q; want %q", tt.filename, actual, tt.expected)
			}
		})
	}
}

func TestValidateFile(t *testing.T) {
	tests := []struct {
		name        string
		filename    string
		size        int64
		contentType string
		expectError bool
	}{
		{"Valid PDF", "invoice.pdf", 5 << 20, "application/pdf", false},
		{"Valid Image", "logo.png", 2 << 20, "image/png", false},
		{"PDF too large", "huge_doc.pdf", 12 << 20, "application/pdf", true}, // Limit 10MB
		{"Video valid", "presentation.mp4", 45 << 20, "video/mp4", false},    // Limit 50MB
		{"Video too large", "long_video.mp4", 55 << 20, "video/mp4", true},
		{"Blocked executable", "exploit.exe", 100, "application/octet-stream", true},
		{"Blocked shell script", "script.sh", 100, "text/plain", true},
		{"Mismatch ext", "image.png", 100, "application/pdf", true},
		{"Directory traversal", "../traversal.pdf", 100, "application/pdf", true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			err := ValidateFile(tt.filename, tt.size, tt.contentType)
			if (err != nil) != tt.expectError {
				t.Errorf("ValidateFile(%q, %d, %q) error = %v; expectError = %v",
					tt.filename, tt.size, tt.contentType, err, tt.expectError)
			}
		})
	}
}
