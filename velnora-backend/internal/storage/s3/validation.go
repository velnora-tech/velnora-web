package s3

import (
	"path/filepath"
	"regexp"
	"strings"
)

const (
	// MaxMediaSize is the limit for media (zips, videos, audio) - 50MB.
	MaxMediaSize = 50 << 20
	// MaxDocumentSize is the limit for documents and images - 10MB.
	MaxDocumentSize = 10 << 20
)

// Allowed MIME types mapped to their valid extensions.
var allowedMIMETypes = map[string][]string{
	"image/png":                    {".png"},
	"image/jpeg":                   {".jpg", ".jpeg"},
	"image/gif":                    {".gif"},
	"image/webp":                   {".webp"},
	"application/pdf":              {".pdf"},
	"application/zip":              {".zip"},
	"application/x-zip-compressed": {".zip"},
	"video/mp4":                    {".mp4"},
	"video/mpeg":                   {".mpeg"},
	"video/quicktime":              {".mov"},
	"audio/mpeg":                   {".mp3"},
	"audio/wav":                    {".wav"},
	"audio/ogg":                    {".ogg"},
	"text/plain":                   {".txt"},
	"application/msword":           {".doc"},
	"application/vnd.openxmlformats-officedocument.wordprocessingml.document": {".docx"},
	"image/vnd.adobe.photoshop": {".psd"},
	"application/postscript":    {".ai", ".eps"},
	"application/octet-stream": {
		".png", ".jpg", ".jpeg", ".gif", ".webp", ".pdf", ".zip", ".mp4", ".mpeg", ".mov", ".mp3", ".wav", ".ogg", ".txt", ".doc", ".docx", ".psd", ".ai", ".fig", ".sketch", ".xd",
	},
}

// ValidateFile performs basic sanitization and validation on file size, extension, and content type.
func ValidateFile(filename string, size int64, contentType string) error {
	// Normalize backslashes to forward slashes for cross-platform compatibility
	filename = strings.ReplaceAll(filename, "\\", "/")

	// 1. Prevent directory traversal
	cleanName := filepath.Base(filename)
	if cleanName == "." || cleanName == "/" || strings.Contains(filename, "..") {
		return &ValidationError{Msg: "invalid filename: potential directory traversal"}
	}

	// 2. Reject executable extensions
	ext := strings.ToLower(filepath.Ext(cleanName))
	blockedExtensions := map[string]bool{
		".exe": true, ".bat": true, ".sh": true, ".bin": true,
		".msi": true, ".cmd": true, ".com": true, ".elf": true,
	}
	if blockedExtensions[ext] {
		return &ValidationError{Msg: "uploading executable files is blocked"}
	}

	// 3. MIME type validation
	validExtensions, ok := allowedMIMETypes[contentType]
	if !ok {
		return &ValidationError{Msg: "unsupported content type: " + contentType}
	}

	// 4. Verify extension matches Content-Type
	matched := false
	for _, valExt := range validExtensions {
		if valExt == ext {
			matched = true
			break
		}
	}
	if !matched {
		return &ValidationError{Msg: "content-type and file extension mismatch"}
	}

	// 5. Size validation
	isLargeMedia := contentType == "application/zip" ||
		contentType == "application/x-zip-compressed" ||
		strings.HasPrefix(contentType, "video/") ||
		strings.HasPrefix(contentType, "audio/")

	if isLargeMedia {
		if size > MaxMediaSize {
			return &ValidationError{Msg: "file size exceeds maximum limit of 50MB"}
		}
	} else {
		if size > MaxDocumentSize {
			return &ValidationError{Msg: "file size exceeds maximum limit of 10MB"}
		}
	}

	return nil
}

// SanitizeFilename cleans the filename to prevent malicious character injection and spaces.
func SanitizeFilename(filename string) string {
	// Normalize backslashes to forward slashes for cross-platform compatibility
	filename = strings.ReplaceAll(filename, "\\", "/")

	base := filepath.Base(filename)
	ext := filepath.Ext(base)
	nameWithoutExt := strings.TrimSuffix(base, ext)

	// Replace any non-alphanumeric character with underscore
	reg := regexp.MustCompile(`[^a-zA-Z0-9_-]`)
	safeName := reg.ReplaceAllString(nameWithoutExt, "_")

	// Avoid excessive underscores
	regMultiple := regexp.MustCompile(`_+`)
	safeName = regMultiple.ReplaceAllString(safeName, "_")

	return safeName + strings.ToLower(ext)
}
