package domain

import (
	"context"
	"time"
)

type PlatformCaption struct {
	Caption  string   `json:"caption"`
	Hashtags []string `json:"hashtags"`
}

type SocialCaptionPlatform = PlatformCaption

type SocialCaption struct {
	ID        int64           `json:"id"`
	RawUpdate string          `json:"raw_update"`
	Instagram PlatformCaption `json:"instagram"`
	LinkedIn  PlatformCaption `json:"linkedin"`
	Facebook  PlatformCaption `json:"facebook"`
	WhatsApp  PlatformCaption `json:"whatsapp"`
	CreatedBy *int64          `json:"created_by,omitempty"`
	CreatedAt time.Time       `json:"created_at"`
}

type SocialCaptionRepository interface {
	Create(ctx context.Context, c *SocialCaption) error
	List(ctx context.Context, ownerID *int64, limit, offset int) ([]*SocialCaption, int, error)
}

type SocialCaptionService interface {
	Save(ctx context.Context, c *SocialCaption) error
	List(ctx context.Context, ownerID *int64, limit, offset int) ([]*SocialCaption, int, error)
}
