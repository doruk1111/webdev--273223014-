# Exercise 4 – Readiness Evidence

## Step 9 – Prove Persistence

Created a test session on the live application:

- Date: 30 November 2026
- Start: 23:00
- End: 23:15
- Place: Sofia

Manually redeployed the latest commit on Render and waited
until the service was live again.

Reloaded the live application and confirmed that the same
session was still visible after redeployment.

This demonstrates that application data persists in the
Neon PostgreSQL database and is not stored only inside
the Render container.
