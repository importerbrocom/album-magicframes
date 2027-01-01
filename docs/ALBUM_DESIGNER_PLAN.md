# Album Designer: Phase 1 inspection and plan

Status: Phase 1 complete. No application code changed. Not committed.

## 1. Checkpoints

- Backup archive of the previous working tree:
  `/projects/sandbox/backups/album-magicframes-worktree-20270101-0632.tar.gz`
  (excludes node_modules). That working tree has uncommitted changes and a local
  git object store that fails on `git pull` and `git grep`, so it is not used for development.
- Development clone: `/projects/sandbox/album-designer-dev`, branch
  `feature/album-designer`, based on `main` at PR #138 (`adfd56f`). Clean tree.

## 2. Stack (inspected)

- Frontend: React + Vite, react-router, single bundle. Admin and guest apps share `src/`.
  Committed build output goes to `deploy/cpanel/spa-dist/`, which MilesWeb serves.
- Backend: Laravel 11, Sanctum bearer tokens (`mf_admin_token` in localStorage).
  Admin routes under `/api/admin`, guest routes under `/api/public`.
- Database: MySQL on MilesWeb, SQLite default locally.
- Images: photos live in Google Drive and are proxied through `/api/public/albums/{slug}/photos/{id}/thumb|preview|full`.
  Album and event cover uploads go to the private `local` disk and are served by public routes.
- Guest album: `/album/:slug` (AlbumLayout -> AlbumHome/EventPage/...). Each page picks a
  viewing theme from `album.layout_theme` through `themes/index.js` and `ThemedPage`.

## 3. What already exists (must keep working)

- Six viewing themes per album (`layout_theme`): theme1 (default, original design), theme1w,
  theme2, theme4, theme5, theme7. Chosen in the admin Create and Edit forms through `LayoutThemePicker`.
- Sharing: `ShareButton` (native share, WhatsApp, copy link, email, QR), `SharePanel` in admin,
  `SocialLinks` on guest pages, and the QR endpoint `/api/public/albums/{slug}/qr`.
- Album Details (`admin/AlbumDetail.jsx`) actions: View Album, Sync Now, Edit, Disable/Enable,
  Delete. Sections panel for event covers. Share card on the right.
- Album cover: upload, link import, gallery fallback (PR #137).
- Enquiries, Legal pages, Settings, Database Backup and restore (PRs #134 to #138).

## 4. Answers recorded

- "Customize Album" on the guest page: not present in this codebase (no matches). Nothing to remove.
  If an old build shows it, tell me which URL.
- Designer entry point: an admin-only "Customize Design" button on Album Details only.
  No button on the Dashboard, no guest-facing links.
- Selfie search: deferred. The provider and consent defaults are still open (see section 7).
- Reference videos: not available in this session. Only the screenshots were available, so the
  Phase 2 analysis is based on those images.

## 5. Proposed design (Phase 3, for approval)

Data (additive migration only):
- New table `album_designs`: `id`, `album_id` (unique, cascade on delete), `draft` JSON,
  `published` JSON nullable, `previous` JSON nullable (copy made on each publish for restore),
  `published_at` nullable, timestamps. No change to `albums`.
- An album with no row, or with `published` null, renders exactly as it does today.

Default template:
- The design has a `template` field. The value `default` means "keep current theme",
  which renders the existing `layout_theme` component. Existing albums start on `default`.

Backend:
- Admin only (`admin.only` middleware plus a policy check on the album):
  `GET /api/admin/albums/{album}/design` (draft + published),
  `PUT /api/admin/albums/{album}/design` (save draft),
  `POST /api/admin/albums/{album}/design/publish`,
  `POST /api/admin/albums/{album}/design/restore` (swap published and previous).
- Guest: `GET /api/public/albums/{slug}` gains an additive `design` key that contains only
  the published settings. Draft is never returned to guests. Existing fields are unchanged.
- Validation: colour values must be hex, font names must come from the allow-list, grid and
  font sizes are clamped to ranges, and text is length-limited. Nothing is stored as raw HTML.

Frontend:
- `admin/designer/` (isolated folder). Sidebar sections: Template & Colour, Cover, Typography,
  Grid, Highlights, Frames, Watermark, Love Story. Preview toggle for Desktop and Mobile.
  Unsaved-changes indicator. Save Draft, Publish, Restore.
- The preview reuses the guest components with the draft settings passed in as props,
  so the preview and the guest page come from the same code.
- Styles are scoped under `.mf-design` with CSS variables, so the existing global CSS is not changed.
- Guest side: `AlbumLayout` reads `album.design.published` and applies it only when
  `template !== 'default'`. Guest pages without a design are untouched.

Fonts:
- Malayalam, Tamil, Devanagari, Latin and Arabic-script web fonts (Google Fonts, Noto family)
  loaded only when the selected font needs them.

## 6. Phasing

- Phase 4a: migration, admin API, Designer shell, Template & Colour, Cover, Typography,
  Grid, preview, Save Draft, Publish, Restore. Default template only, plus one extra template
  to prove the path.
- Phase 4b: Highlights, Frames, Watermark, Love Story, the remaining templates (Classic, Art,
  Modern groups), and mobile preview polish.
- Phase 5: Share additions (downloadable QR, selfie search link placeholder).
- Phase 6 and 7: selfie search (separate provider decision), only after approval.
- Phase 8: regression checks. Each existing theme, admin page, share option and the
  Google Drive sync run before deployment.

## 7. Open decisions

1. Selfie search provider:
   - AWS Rekognition (managed; confirm `ap-south-1` availability and current pricing), or
   - self-hosted InsightFace on a separate server (MilesWeb shared hosting cannot run it), or
   - defer.
2. Consent defaults (proposed):
   - guests see a consent notice before uploading a selfie,
   - the selfie is deleted right after the search,
   - face index data is deleted when the album is deleted,
   - no selfie is stored longer than 24 hours.
3. Artwork for frames and leaves: supply files, or build simple CSS frames.
4. Template names: keep "Classic, Art, Modern" as groups with the template names you choose later.

## 8. Testing plan (Phase 8)

- Guest: `/album/:slug` for each existing `layout_theme`, event pages, folder pages,
  video gallery, password screen, downloads, share, QR, social links.
- Admin: login, Dashboard, Albums, Create, Edit, Album Details actions, Sections, Staff,
  Enquiries, Legal, Settings, backup.
- Design: save, publish, restore, preview on desktop and mobile, guest sees published change,
  non-admin receives 403 on every design write endpoint.
- Build: frontend build passes, `php -l` on changed PHP files, and migration up/down on a test database.
