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

## 1. Live URL and how to verify it

Live application: https://webdev-273223014.onrender.com

The application is deployed on Render and uses a Neon PostgreSQL database.

How I checked:
- Opened the live URL in a browser.
- Ran `curl -i https://webdev-273223014.onrender.com/health`.
- Confirmed that the health endpoint returned HTTP 200.
- Confirmed that the application served a page with a real title.

## 2. Environment variables

The application uses the following environment variables:

| Variable | Purpose |
|---|---|
| PORT | Port used by the application |
| DATABASE_URL | PostgreSQL database connection |
| SESSION_SECRET | Signs session cookies |
| GOOGLE_CLIENT_ID | Google sign-in client ID |
| GOOGLE_CLIENT_SECRET | Google sign-in client secret |
| GEMINI_API_KEY | Authenticates requests to the Gemini API |
| MCP_TOKEN | Authenticates the MCP session |

The application variables other than MCP_TOKEN are configured in Render. MCP_TOKEN is not currently configured there.

Real credentials are stored in environment settings and are not committed to Git. `.env.example` contains placeholders rather than real credentials.

How I checked:
- Inspected `.env.example`.
- Checked the Render Environment page.
- Ran `git ls-files .env` and confirmed that `.env` is not tracked.

## 3. What happens when things fail

Database failure:
The health endpoint returns HTTP 503 when the database is unavailable. The application displays a generic error instead of pretending that the database is working.

AI provider failure:
If the Gemini API returns an error, times out, or produces an invalid response, the application returns a manual-entry fallback message. Users can still enter session details themselves.

How I checked:
- Started the application with an intentionally incorrect DATABASE_URL and checked the health endpoint.
- Triggered an AI agenda request during the provider outage and observed the manual-entry fallback.

## 4. Four states of one screen

The Study Sessions screen has four observed states:

1. Loading: displays "Loading sessions..."
2. Content: displays existing sessions and their details.
3. Empty: displays "There are no sessions yet."
4. Error: displays "Failed to load session data."

How I checked:
- Opened the Study Sessions page while data was loading.
- Opened a group with existing sessions.
- Opened a group without sessions.
- Tested with an invalid group ID to trigger the error state.
- Saved screenshots in `docs/ui/`.

## 5. Request waterfall

When the Study Sessions page loads, it requests:

- `/api/me`
- `/api/groups`
- `/api/groups/:id/sessions`

The requests are initiated in parallel using `Promise.all()`.

How I checked:
- Opened browser Developer Tools.
- Inspected the Network tab while loading the Study Sessions page.
- Inspected the frontend code and its Promise.all() call.

## 6. Security basics checked

The application checks authentication for protected API requests.

A user cannot delete a session created by another user. The server returned HTTP 403 when a second account attempted to delete another user's session.

Malformed JSON is rejected with HTTP 400, and an unauthenticated request to the protected sessions endpoint returned HTTP 401.

How I checked:
- Sent malformed JSON using curl.
- Sent a request without authentication.
- Signed in with a second account and attempted to delete another user's session.
- Observed HTTP 403 Forbidden.

## 7. Known gaps, ranked by risk

1. High: Gemini provider availability. A provider HTTP 503 response was observed. The application falls back to manual entry, but successful AI generation during this outage could not be verified.

2. Medium: Production MCP authentication. MCP_TOKEN is not configured in Render, so authenticated MCP access has not been verified in production.

3. Low: UI design consistency. The pages do not yet use shared spacing and typography design tokens. This is a consistency issue rather than a blocking functional problem.

How I checked:
- Observed the Gemini provider failure and the application's fallback.
- Checked the Render Environment page.
- Reviewed the remaining unchecked item in `docs/UI.md` and confirmed that shared spacing and typography tokens are not implemented.

## 8. Model feature

The application uses the Gemini API through the model configured in `services/agenda.js`: `gemini-3.8-flash`.

The application sends the course name and topic to Google to generate an agenda suggestion. The request does not intentionally send the user's email, account identity, or database session records.

The API key is used to authenticate the request and is not included in the prompt text.

Cost estimate:
According to Google's Gemini API pricing page on 30 November 2026, standard paid-tier text pricing for this model is:
- Input: $0.75 per million tokens.
- Output: $3.75 per million tokens.

For an illustrative request using 1,000 input tokens and 300 output tokens:

(1,000 × $0.75 / 1,000,000) +
(300 × $3.75 / 1,000,000) = $0.001875.

This is an estimate, not a measured cost for an actual successful request. Free-tier usage has separate limits.

If the provider is unavailable, the application displays a manual-entry fallback so users can continue without AI suggestions.

How I checked:
- Inspected `services/agenda.js` to identify the model, prompt fields, timeout, and fallback behavior.
- Triggered an AI request and observed the provider failure and fallback.
- Consulted Google's official pricing page: https://ai.google.dev/gemini-api/docs/pricing/

## 9. MCP

The project includes a local MCP server that can be started with:

`npm run --silent mcp`

Its tools include:
- `list_groups`
- `upcoming_sessions`
- `join_group`
- `find_lecture`

`upcoming_sessions` and `join_group` obtain the signed-in user through MCP session authentication. `list_groups` and `find_lecture` do not require a signed-in user.

The local MCP self-check passed all 12 checks. MCP_TOKEN is not configured in Render, so authenticated MCP access has not been verified in production.

How I checked:
- Ran `node mcp-server/check.mjs -- node mcp-server/server.js`.
- Observed 12/12 checks passing.
- Inspected `mcp-server/server.js` and `services/sessionAuth.js`.
- Checked the Render Environment page and confirmed that MCP_TOKEN is absent.
