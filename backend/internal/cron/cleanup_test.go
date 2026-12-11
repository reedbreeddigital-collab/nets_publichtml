package cron

import (
	"testing"
	"time"
)

func TestNextSixHourRun(t *testing.T) {
	cases := []struct {
		name string
		now  time.Time
		want time.Time
	}{
		{
			name: "before 06:00 UTC",
			now:  time.Date(2026, 12, 11, 2, 15, 30, 0, time.UTC),
			want: time.Date(2026, 12, 11, 6, 0, 0, 0, time.UTC),
		},
		{
			name: "before 12:00 UTC",
			now:  time.Date(2026, 12, 11, 11, 59, 59, 0, time.UTC),
			want: time.Date(2026, 12, 11, 12, 0, 0, 0, time.UTC),
		},
		{
			name: "exactly on 12:00 UTC advances to 18:00 UTC",
			now:  time.Date(2026, 12, 11, 12, 0, 0, 0, time.UTC),
			want: time.Date(2026, 12, 11, 18, 0, 0, 0, time.UTC),
		},
		{
			name: "after 18:00 UTC wraps to 00:00 UTC next day",
			now:  time.Date(2026, 12, 11, 19, 30, 0, 0, time.UTC),
			want: time.Date(2026, 12, 12, 0, 0, 0, 0, time.UTC),
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			got := NextSixHourRun(tc.now)
			if !got.Equal(tc.want) {
				t.Fatalf("NextSixHourRun(%s) = %s, want %s", tc.now, got, tc.want)
			}
		})
	}

	// Verify walking 4 ticks covers exactly 24 hours.
	cur := time.Date(2026, 12, 11, 0, 0, 0, 0, time.UTC)
	for i := 0; i < InvalidLeadCleanupRunsPerDay; i++ {
		cur = NextSixHourRun(cur)
	}
	wantEnd := time.Date(2026, 12, 12, 0, 0, 0, 0, time.UTC)
	if !cur.Equal(wantEnd) {
		t.Fatalf("4 runs from midnight ended at %s, want %s", cur, wantEnd)
	}
}
