package cache

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"strconv"
	"time"

	"github.com/redis/go-redis/v9"
)

// GetUserCacheTTL returns the cache duration configured in REDIS_TTL_MINUTES env variable (default: 60 mins).
func GetUserCacheTTL() time.Duration {
	envVal := os.Getenv("REDIS_TTL_MINUTES")
	if envVal != "" {
		if mins, err := strconv.Atoi(envVal); err == nil && mins > 0 {
			return time.Duration(mins) * time.Minute
		}
	}
	return 60 * time.Minute
}

type Cache struct {
	client *redis.Client
}

var globalCache *Cache

// NewRedisCache initializes a Redis client connection using REDIS_URL or REDIS_ADDR.
func NewRedisCache() *Cache {
	redisURL := os.Getenv("REDIS_URL")
	var rdb *redis.Client

	if redisURL != "" {
		opt, err := redis.ParseURL(redisURL)
		if err != nil {
			log.Printf("[Redis] Warning: Failed to parse REDIS_URL '%s': %v. Trying REDIS_ADDR...", redisURL, err)
		} else {
			opt.DialTimeout = 4 * time.Second
			opt.ReadTimeout = 3 * time.Second
			opt.WriteTimeout = 3 * time.Second
			rdb = redis.NewClient(opt)
		}
	}

	if rdb == nil {
		redisAddr := os.Getenv("REDIS_ADDR")
		if redisAddr == "" {
			redisAddr = "localhost:6379"
		}
		rdb = redis.NewClient(&redis.Options{
			Addr:         redisAddr,
			Password:     os.Getenv("REDIS_PASSWORD"),
			DB:           0,
			DialTimeout:  3 * time.Second,
			ReadTimeout:  2 * time.Second,
			WriteTimeout: 2 * time.Second,
		})
	}

	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()

	if err := rdb.Ping(ctx).Err(); err != nil {
		log.Printf("[Redis] Warning: Failed to ping Redis: %v. Running in DB-only mode.", err)
		globalCache = &Cache{client: nil}
		return globalCache
	}

	log.Printf("[Redis] Successfully connected to Redis instance!")
	globalCache = &Cache{client: rdb}
	return globalCache
}

// GetGlobalCache returns the initialized global cache instance.
func GetGlobalCache() *Cache {
	if globalCache == nil {
		return NewRedisCache()
	}
	return globalCache
}

// Get retrieves a JSON cached object and unmarshals it into dest.
func (c *Cache) Get(ctx context.Context, key string, dest any) bool {
	if c == nil || c.client == nil {
		return false
	}

	val, err := c.client.Get(ctx, key).Result()
	if err != nil {
		return false
	}

	if err := json.Unmarshal([]byte(val), dest); err != nil {
		log.Printf("[Redis] JSON unmarshal error for key '%s': %v", key, err)
		return false
	}

	return true
}

// Set marshals an object to JSON and stores it in Redis with a short TTL expiration.
func (c *Cache) Set(ctx context.Context, key string, val any, ttl time.Duration) {
	if c == nil || c.client == nil {
		return
	}

	data, err := json.Marshal(val)
	if err != nil {
		log.Printf("[Redis] JSON marshal error for key '%s': %v", key, err)
		return
	}

	if err := c.client.Set(ctx, key, data, ttl).Err(); err != nil {
		log.Printf("[Redis] Failed to set key '%s': %v", key, err)
	}
}

// Delete removes one or more keys from Redis cache immediately.
func (c *Cache) Delete(ctx context.Context, keys ...string) {
	if c == nil || c.client == nil || len(keys) == 0 {
		return
	}

	if err := c.client.Del(ctx, keys...).Err(); err != nil {
		log.Printf("[Redis] Failed to delete keys %v: %v", keys, err)
	}
}

// ClearUserCache explicitly removes all cached user keys on logout or profile update to save memory/storage.
func (c *Cache) ClearUserCache(ctx context.Context, userID int64, email string) {
	if c == nil || c.client == nil {
		return
	}

	var keys []string
	if userID > 0 {
		keys = append(keys, fmt.Sprintf("velnora:user:id:%d", userID))
	}
	if email != "" {
		keys = append(keys, fmt.Sprintf("velnora:user:email:%s", email))
	}

	if len(keys) > 0 {
		c.client.Del(ctx, keys...)
		log.Printf("[Redis] Cleared user cache for ID %d / Email '%s' on logout", userID, email)
	}
}

// InvalidatePattern removes all keys matching a wildcard pattern (e.g., "velnora:pricing:*").
func (c *Cache) InvalidatePattern(ctx context.Context, pattern string) {
	if c == nil || c.client == nil {
		return
	}

	var cursor uint64
	for {
		keys, nextCursor, err := c.client.Scan(ctx, cursor, pattern, 100).Result()
		if err != nil {
			log.Printf("[Redis] Scan error for pattern '%s': %v", pattern, err)
			break
		}

		if len(keys) > 0 {
			c.client.Del(ctx, keys...)
		}

		cursor = nextCursor
		if cursor == 0 {
			break
		}
	}
}
