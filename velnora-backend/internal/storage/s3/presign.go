package s3

import (
	"context"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

// GetPresignedDownloadURL generates a temporary presigned URL for downloading a file.
func (c *Client) GetPresignedDownloadURL(ctx context.Context, key string, expires time.Duration) (string, error) {
	if key == "" {
		return "", &ValidationError{Msg: "object key is required"}
	}

	req, err := c.PresignClient.PresignGetObject(ctx, &s3.GetObjectInput{
		Bucket: aws.String(c.BucketName),
		Key:    aws.String(key),
	}, s3.WithPresignExpires(expires))
	if err != nil {
		return "", &StorageError{Op: "PresignDownload", Err: err}
	}

	return req.URL, nil
}

// GetPresignedUploadURL generates a temporary presigned URL for uploading a file directly from frontend.
func (c *Client) GetPresignedUploadURL(ctx context.Context, key string, expires time.Duration) (string, error) {
	if key == "" {
		return "", &ValidationError{Msg: "object key is required"}
	}

	req, err := c.PresignClient.PresignPutObject(ctx, &s3.PutObjectInput{
		Bucket: aws.String(c.BucketName),
		Key:    aws.String(key),
	}, s3.WithPresignExpires(expires))
	if err != nil {
		return "", &StorageError{Op: "PresignUpload", Err: err}
	}

	return req.URL, nil
}
