# 1% Better

Small progress compounds.

Private product. Not open source.

1% Better is a daily progress and accountability app focused on one core behavior:

How did you get 1% better today?

This is not a habit-tracker grid or productivity dashboard. The product is designed around consistent daily showing-up, with a calm and motivating UX.

## Tech Stack

- Next.js (App Router)
- React + TypeScript
- Tailwind CSS
- Supabase (Auth + Postgres + RLS)
- Luxon (timezone-safe date logic)
- TanStack Query (cached tab data for app-like navigation)
- Sonner (toast feedback)

## Product Surfaces (Current)

- Onboarding / Welcome
	- Google OAuth sign in via Supabase Auth
- Authenticated App Shell
	- Persistent mobile bottom tabs: Today, My Journey, Profile
- Today
	- Daily check-in prompt and submission
	- One entry per day (timezone-aware)
	- Post-submit completed state
	- Recent entries preview
- My Journey
	- Identity and streak context
	- Stats cards (current streak, longest streak, total entries, active days)
	- Weekly and monthly consistency
	- Momentum summary
	- Heatmap + journal timeline
- Profile
	- Editable display name
	- Account details
	- Sign out

## Core Product Rules

- One daily entry per user local day
- UTC storage, local timezone interpretation
- Streak logic by user timezone day boundaries
- Global streak model:
	- first entry => streak 1
	- checked in yesterday => +1
	- skipped days => reset to 1

## Auth Flow

- User signs in with Google via Supabase OAuth
- Callback exchanges code for session
- App routes under `/app/*` are protected
- Session refresh/auth guard handled via proxy middleware

## Navigation Model

Authenticated product uses a persistent shell with bottom tabs:

- `/app/today`
- `/app/journey`
- `/app/profile`

The shell prefetches routes and tab data for smooth, app-like transitions.

## UX / Voice

The product tone is calm, encouraging, and non-punitive.

Guiding principles:

- Any progress counts
- Consistency over perfection
- Reduce guilt, increase momentum

