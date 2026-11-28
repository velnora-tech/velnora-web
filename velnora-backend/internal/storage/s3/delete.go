package s3

import (
	"context"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

// Delete deletes an object from S3 using its key.
func (c *Client) Delete(ctx context.Context, key string) error {
	if key == "" {
		return &ValidationError{Msg: "object key cannot be empty"}
	}

	_, err := c.S3Client.DeleteObject(ctx, &s3.DeleteObjectInput{
		Bucket: aws.String(c.BucketName),
		Key:    aws.String(key),
	})
	if err != nil {
		return &DeleteError{Key: key, Err: err}
	}

	return nil
}
