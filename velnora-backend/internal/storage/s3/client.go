package s3

import (
	"context"

	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

// Client wraps the AWS S3 client and its presigner wrapper client.
type Client struct {
	S3Client      *s3.Client
	PresignClient *s3.PresignClient
	BucketName    string
	Region        string
	Endpoint      string
	UseSSL        bool
}

// NewClient constructs, configures, and validates a new S3 storage client.
func NewClient(ctx context.Context, region, accessKey, secretKey, bucket, endpoint string, useSSL bool) (*Client, error) {
	if region == "" {
		region = "ap-south-1" // Fallback to default region
	}
	if accessKey == "" {
		return nil, &ValidationError{Msg: "AWS_ACCESS_KEY_ID config cannot be empty"}
	}
	if secretKey == "" {
		return nil, &ValidationError{Msg: "AWS_SECRET_ACCESS_KEY config cannot be empty"}
	}
	if bucket == "" {
		return nil, &ValidationError{Msg: "AWS_BUCKET_NAME config cannot be empty"}
	}

	creds := credentials.NewStaticCredentialsProvider(accessKey, secretKey, "")

	cfg, err := config.LoadDefaultConfig(ctx,
		config.WithCredentialsProvider(creds),
		config.WithRegion(region),
	)
	if err != nil {
		return nil, &StorageError{Op: "InitConfig", Err: err}
	}

	// Initialize S3 Client options with base endpoint (e.g. for MinIO)
	s3Client := s3.NewFromConfig(cfg, func(o *s3.Options) {
		if endpoint != "" {
			o.BaseEndpoint = &endpoint
			o.UsePathStyle = true // Required for MinIO & other S3-compatible APIs
		}
	})
	presignClient := s3.NewPresignClient(s3Client)

	return &Client{
		S3Client:      s3Client,
		PresignClient: presignClient,
		BucketName:    bucket,
		Region:        region,
		Endpoint:      endpoint,
		UseSSL:        useSSL,
	}, nil
}
