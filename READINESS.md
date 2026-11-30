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

## Step 10.1 – Database Failure

Started the application in Docker with an intentionally
incorrect DATABASE_URL.

Checked the health endpoint using:

`curl -i http://localhost:3000/health`

The application returned:

- HTTP status: 503 Service Unavailable
- Response: `{"status":"error","db":"down"}`

Also opened the application in the browser and confirmed
that it displayed a generic error message.

This confirmed that the application detects database
connection failures and reports an unhealthy status.

## Step 10.2 – Bad Deployment and Rollback

Deployed a temporary visible change:

- Commit: f55cd92
- Change: Study Groups heading changed to "Study Groups – Rollback Test"

Confirmed that the changed heading appeared on the live application.

Then manually deployed the previous commit:

- Previous commit: bc5ba8a
- Method: Render Manual Deploy – Deploy a specific commit
- Rollback time: approximately 55 seconds

After deployment, checked the live application again.
The heading returned to "Study Groups".

This confirmed that the previous working version could be restored successfully.

## Step 10.3 – Invalid Requests

Tested the live application using curl.

1. Sent malformed JSON to the session creation endpoint.
   - Result: HTTP 400 Bad Request
   - Response: Invalid JSON request body

2. Sent a GET request to the sessions endpoint without
   authentication.
   - Result: HTTP 401 Unauthorized
   - Response: Sign in first

Both tests returned the expected status codes.
This confirms that malformed requests and unauthenticated
access are handled correctly.

## Step 10.4 – Four UI States

Tested the Study Sessions page and verified all four UI states.

1. Loading:
   - Displayed "Loading sessions..." while session data was loading.

2. Content:
   - Displayed the existing sessions and their details.

3. Empty:
   - Displayed "There are no sessions yet." for groups without sessions.

4. Error:
   - Displayed "Failed to load session data" when the group data request failed.

All four states were displayed as expected.
No code changes were needed.

## Step 10.5 – Request Waterfall and Security

### Request Waterfall

Opened the browser Developer Tools and inspected the Network tab.

Observed three API requests when loading the Study Sessions page:

- `/api/me`
- `/api/groups`
- `/api/groups/:id/sessions`

The requests are sent in parallel using Promise.all(),
rather than waiting for each other.

### Security Test

Signed in using a second account (student2@example.com).

Attempted to delete a session created by the original account
using a direct DELETE request.

- Session ID: 675
- HTTP status: 403 Forbidden
- Response: User is not the session creator

The server correctly rejected the request.
This confirms that users cannot delete sessions created by other users.
