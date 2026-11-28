package s3

import (
	"bytes"
	"context"
	"crypto/md5"
	"encoding/hex"
	"fmt"
	"io"
	"path/filepath"
	"strings"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/aws/aws-sdk-go-v2/service/s3/types"
	"github.com/google/uuid"
)

// Upload validates, sanitizes, and streams a file upload directly to AWS S3.
func (c *Client) Upload(ctx context.Context, input *UploadInput) (*UploadOutput, error) {
	if input.Reader == nil {
		return nil, &ValidationError{Msg: "file data reader is required"}
	}

	// 1. Sanitize the input filename
	sanitizedName := SanitizeFilename(input.Filename)

	// 2. Validate maximum size, mime type, and extension
	if err := ValidateFile(sanitizedName, input.Size, input.ContentType); err != nil {
		return nil, err
	}

	// 3. Generate unique filename preserving original sanitized name prefix + unique UUID
	uid := uuid.New().String()
	ext := strings.ToLower(filepath.Ext(sanitizedName))
	baseName := strings.TrimSuffix(sanitizedName, filepath.Ext(sanitizedName))
	if len(baseName) > 60 {
		baseName = baseName[:60]
	}
	uniqueFilename := fmt.Sprintf("%s_%s%s", baseName, uid, ext)

	// 4. Generate S3 Key using folder strategy
	folderPath := filepath.Clean(input.FolderPath)
	folderPath = filepath.ToSlash(folderPath)
	folderPath = strings.Trim(folderPath, "/")

	var key string
	if folderPath != "" {
		key = folderPath + "/" + uniqueFilename
	} else {
		key = uniqueFilename
	}

	// 5. Read all bytes to compute checksum and keep it seekable
	dataBytes, err := io.ReadAll(input.Reader)
	if err != nil {
		return nil, fmt.Errorf("read upload stream: %w", err)
	}
	hash := md5.New()
	hash.Write(dataBytes)
	checksum := hex.EncodeToString(hash.Sum(nil))

	// 6. PutObject streaming upload using seekable bytes.Reader
	_, err = c.S3Client.PutObject(ctx, &s3.PutObjectInput{
		Bucket:               aws.String(c.BucketName),
		Key:                  aws.String(key),
		Body:                 bytes.NewReader(dataBytes),
		ContentLength:        aws.Int64(int64(len(dataBytes))),
		ContentType:          aws.String(input.ContentType),
		ServerSideEncryption: types.ServerSideEncryptionAes256,
	})
	if err != nil {
		return nil, &UploadError{Key: key, Err: err}
	}

	// 8. Generate static file URL endpoint link
	var url string
	if c.Endpoint != "" {
		scheme := "http"
		if c.UseSSL {
			scheme = "https"
		}
		cleanEP := c.Endpoint
		cleanEP = strings.TrimPrefix(cleanEP, "http://")
		cleanEP = strings.TrimPrefix(cleanEP, "https://")
		url = fmt.Sprintf("%s://%s/%s/%s", scheme, cleanEP, c.BucketName, key)
	} else {
		url = fmt.Sprintf("https://%s.s3.%s.amazonaws.com/%s", c.BucketName, c.Region, key)
	}

	return &UploadOutput{
		Key:         key,
		URL:         url,
		Bucket:      c.BucketName,
		ContentType: input.ContentType,
		Size:        input.Size,
		Checksum:    checksum,
	}, nil
}
