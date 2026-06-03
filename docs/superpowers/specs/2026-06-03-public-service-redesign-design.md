# Public Service Website Redesign Design

Date: 2026-06-03

## Goal

Turn the current local cognitive assessment demo into a complete public-service website with a polished, practical, and bug-free experience. The work stays inside the existing project and includes frontend, backend, generated visual assets, verification, and GitHub synchronization.

## Product Direction

The system should feel like a modern public-service cognitive health platform: stable, caring, and professional. It should avoid traditional government-site clutter and outdated blue-white template patterns while keeping high readability for older adults, families, staff, and reviewers.

## Architecture

The project keeps the existing structure:

- Frontend: `frontend/index(2).html`
- Backend: `backend/src`
- Assets: `assets/images`
- Database: SQLite demo database in `database/demo.db`

No large frontend framework will be introduced. The frontend remains a single served page, but its layout, navigation, copy, visual hierarchy, and states will be reorganized for a complete product experience.

## Frontend Design

The website will be organized into four clear surfaces:

1. Public service homepage
   - Clear hero with service positioning, primary login, and family portal entry.
   - Reduced and consolidated navigation.
   - Replace decorative or weak sections with service flow, role-specific value, privacy note, coverage, and demo entry.
   - Use generated realistic assets for community service and cognitive health support.

2. Authentication
   - Simplify role selection, demo account guidance, validation, and post-login direction.
   - Make login/register errors visible and understandable.

3. Institution console
   - Reduce overlapping controls in the top bar.
   - Keep dashboard, file list, profile, analysis, trend, and report functions.
   - Improve information hierarchy, button grouping, empty states, disabled states, loading states, and responsive behavior.

4. Family portal
   - Make personal summary, trend, and report viewing calmer and easier to scan.
   - Keep privacy and disclaimer copy visible without overwhelming the page.

## Backend Design

The backend should support the polished frontend without changing the delivery model:

- Keep Node.js, Express, and SQLite.
- Verify auth, user CRUD, observations, reports, alerts, and files endpoints.
- Ensure response structures are consistent enough for frontend rendering.
- Remove or neutralize frontend paths that imply unavailable production functionality.
- Keep demo and local-mode behavior explicit.

## Visual Assets

Use the image generation skill to create project-bound bitmap assets for:

- A homepage public-service cognitive screening scene.
- A family support or report viewing scene.
- A calm professional workflow/coverage visual if needed.

Assets will be saved under `assets/images/` and referenced from the frontend. Generated images must not include embedded text, watermarks, fake logos, or misleading medical claims.

## Link And Navigation Verification

All visible website links and buttons should be tested:

- In-page section navigation.
- Login and family portal entries.
- Back-to-home actions.
- Console sidebar panel switching.
- Report and raw-data drawers.
- External news or partner links, if retained, must open valid URLs or be converted to safe local/demo actions.

## Error Handling And Edge Cases

- API failures should show user-readable messages.
- Empty user lists and missing reports should show useful empty states.
- Unauthorized actions should be disabled or produce clear feedback.
- Backend offline behavior should be explicit and not silently pretend to save data.
- Mobile and narrow desktop layouts should avoid overlap.

## Testing

Verification will include:

- Backend syntax checks.
- Frontend inline script syntax check.
- API smoke tests for health, login, users, observations, reports, and alerts.
- Local site startup.
- Link and button jump checks.
- Visual inspection or screenshot checks where available.
- Git status review before commit.

## Scope Boundaries

This delivery will not replace SQLite with a production database, introduce a frontend framework, or add real medical diagnosis logic. The platform remains a local desensitized demonstration system, but the user-facing website should feel complete and credible.
