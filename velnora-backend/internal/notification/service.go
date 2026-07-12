package notification

import (
	"log"
)

// Notifier defines the interface for sending notifications.
type Notifier interface {
	Send(to, subject, body string) error
}

// ConsoleNotifier implements the Notifier interface by logging messages to the standard log output.
type ConsoleNotifier struct{}

// NewConsoleNotifier creates a new instance of ConsoleNotifier.
func NewConsoleNotifier() *ConsoleNotifier {
	return &ConsoleNotifier{}
}

// Send logs the notification destination, subject, and body to the console.
func (c *ConsoleNotifier) Send(to, subject, body string) error {
	log.Printf("[NOTIFICATION] to: %s, subject: %s, body: %s", to, subject, body)
	return nil
}
