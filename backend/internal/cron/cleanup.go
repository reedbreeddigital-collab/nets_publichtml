package cron

import (
	"context"
	"log"
	"time"

	"gorm.io/gorm"

	"nets-logistics-backend/internal/handlers"
)

// InvalidLeadCleanupRunsPerDay enforces a strict 4-times-daily check schedule (0 */6 * * *).
const InvalidLeadCleanupRunsPerDay = 4

// InvalidLeadCheckInterval is 6 hours (24h / 4 runs per day).
const InvalidLeadCheckInterval = 24 * time.Hour / InvalidLeadCleanupRunsPerDay

// NextSixHourRun returns the next 6-hour wall-clock boundary in UTC
// (00:00, 06:00, 12:00, 18:00), matching cron expression "0 */6 * * *".
func NextSixHourRun(now time.Time) time.Time {
	return now.UTC().Truncate(InvalidLeadCheckInterval).Add(InvalidLeadCheckInterval)
}

// StartInvalidLeadCleanupCron launches a background cron loop that checks 4 times a day
// (00:00, 06:00, 12:00, 18:00 UTC) and deletes leads marked invalid for at least 6 hours.
func StartInvalidLeadCleanupCron(ctx context.Context, db *gorm.DB) {
	if db == nil {
		log.Println("⚠️ Invalid lead cleanup cron not started: database connection unavailable")
		return
	}

	go func() {
		for {
			nextRun := NextSixHourRun(time.Now())
			wait := time.Until(nextRun)
			if wait < 0 {
				wait = 0
			}

			log.Printf("🕒 Invalid lead cleanup cron scheduled (%dx/day, next check at %s)", InvalidLeadCleanupRunsPerDay, nextRun.Format(time.RFC3339))

			timer := time.NewTimer(wait)
			select {
			case <-ctx.Done():
				if !timer.Stop() {
					select {
					case <-timer.C:
					default:
					}
				}
				return
			case <-timer.C:
				deleted, err := handlers.CleanupInvalidLeads(db, handlers.InvalidLeadRetention)
				if err != nil {
					log.Printf("❌ Invalid lead cleanup cron error: %v", err)
				} else {
					log.Printf("🧹 Invalid lead cleanup cron completed: deleted %d expired invalid lead(s)", deleted)
				}
			}
		}
	}()
}
