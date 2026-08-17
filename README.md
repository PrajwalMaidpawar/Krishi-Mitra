# Krishi Mitra — Farm Equipment Rental Platform

Krishi Mitra is an open-source marketplace that makes renting agricultural machinery simple and transparent for farmers and equipment owners across India. Owners can list tractors, harvesters, rotavators, seeders, sprayers and trailers with photos and specifications, while farmers can search, filter, view details, message owners and request bookings.

Key highlights

- Multi-role UX: Farmer, Owner and Admin dashboards with role-specific workflows
- Realistic demo data: Seeded localStorage demo API with equipment, users, bookings and notifications
- Local image assets: Uses src/Images for authentic machinery photos (bundled with the app)
- Booking & messaging: End-to-end booking flow, owner approval, and in-app messaging
- Tech stack: React + TypeScript, Tailwind CSS, in-browser demo API (localStorage)

Quick start (development)

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Start the dev server:
   `npm run dev`

Development notes

- Demo data is persisted to localStorage (km_* keys). To force the app to re-seed defaults after changes, bump `DEMO_DATA_VERSION` in `src/services/api.ts` or call `resetDatabaseToDefaults()` from the Auth provider (exposed as resetDemoData).
- Images are stored under `src/Images` and imported in `src/services/machineryImages.ts`.

(Keep this README updated as you add features, deployment steps, or integration instructions.)
