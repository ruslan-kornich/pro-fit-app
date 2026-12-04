# Workouts — Design Spec

Date: 2026-12-04
Status: approved in brainstorming

## Goal

Let a user log strength workouts: start a workout with a live timer, add exercises, record sets (reps, optional weight, duration), finish it, and browse past workouts by date. Each finished workout gets an AI-estimated calories-burned figure, shown for information and statistics only.

## Decisions

- Strength training only. No cardio, no templates, no rest timer (out of scope, see end).
- Workout structure: **Workout** (one session, timer) → **Workout exercises** (ordered blocks) → **Sets**.
- Live mode: "Start workout" at any time; inside an exercise, "Start set" / "Finish set" records set time; reps and optional weight are entered on finish.
- Full CRUD at any time: a past workout can be added manually, any workout can be edited or deleted.
- The server is the source of truth. Every action hits the API immediately; the timer is derived from server `started_at`.
- Calories burned never change the daily calorie norm. They appear on the workout and in statistics only.
- Calories are estimated by AI once, when the workout is finished (or saved, for a manually added past workout). Edits do not recalculate automatically; a "Recalculate" action does.
- Exercise catalog: a shared read-only built-in catalog plus private per-user custom exercises. Exercises are picked from a searchable list; if not found, a new custom exercise is created from the search text.
- Strict per-user isolation: no user ever sees another user's workouts, sets or custom exercises, including in search.
- Navigation: bottom nav becomes Home · History · ＋ · Statistics · Workouts. Profile moves to a gear icon in the top-right of the main layout header.

## Data model

### `exercises`

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK users, nullable, CASCADE | NULL = built-in |
| name | String(100) | built-in: i18n key (e.g. `bench_press`); custom: user text |
| muscle_group | String(20), nullable | chest, back, legs, shoulders, arms, core, full_body |
| created_at / updated_at | | from mixin |

- Unique index on `(user_id, lower(name))`.
- Built-ins (~40 common exercises) are seeded by the Alembic migration.
- A custom exercise referenced by any `workout_exercises` row cannot be deleted (409); it can be renamed.
- Built-ins cannot be modified or deleted through the API (404 for write operations, since they are not "owned").

### `workouts`

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK users, CASCADE, indexed | |
| status | String(20) | `in_progress` or `completed` |
| started_at | DateTime(tz) | workout date is derived from it |
| finished_at | DateTime(tz), nullable | NULL while in progress |
| note | String(500), nullable | |
| calories_burned | Integer, nullable | |
| calories_source | String(20), nullable | `ai` or `estimate` |

- Partial unique index: one `in_progress` workout per user (`WHERE status = 'in_progress'`).
- Index on `(user_id, started_at)`.

### `workout_exercises`

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| workout_id | UUID FK workouts, CASCADE, indexed | |
| exercise_id | UUID FK exercises, RESTRICT | |
| position | Integer | order inside the workout |

The same exercise may appear more than once in one workout.

### `workout_sets`

| Column | Type | Notes |
|---|---|---|
| id | UUID PK | |
| workout_exercise_id | UUID FK workout_exercises, CASCADE, indexed | |
| position | Integer | |
| reps | Integer, nullable | NULL only while the set is running; must be > 0 once finished |
| weight_kg | Numeric(6,2), nullable | >= 0 |
| started_at | DateTime(tz), nullable | NULL for sets added manually |
| finished_at | DateTime(tz), nullable | NULL while running or for manual sets |

Totals (exercise count, set count, total reps, duration) are computed on read, not stored.

## Backend

Layers follow the project: router → service → repository → model. New files: `models/exercises.py`, `models/workouts.py` (workout, workout exercise, set), `schemas/workouts.py`, `repositories/` for each, `services/exercise_service.py`, `services/workout_service.py`, `routers/routes/workouts.py`.

### API (`/api/workouts`)

| Method | Path | Behavior |
|---|---|---|
| GET | `/exercises` | built-in + own exercises; each item has `is_custom` and `last_used_at` (own usage only). Search is client-side, because built-in names are translated on the client |
| POST | `/exercises` | create custom exercise (409 on duplicate name) |
| PATCH | `/exercises/{id}` | rename / change muscle group of own exercise |
| DELETE | `/exercises/{id}` | delete own exercise; 409 if used |
| GET | `/exercises/{id}/last` | sets from the most recent completed workout containing this exercise, or null |
| POST | `/start` | create `in_progress` workout; 409 with the active workout id if one exists |
| GET | `/active` | active workout with exercises and sets, or null |
| POST | `/{id}/finish` | close running set, drop sets without reps and exercise blocks left without sets, set `finished_at`, estimate calories, mark `completed`; 422 if no sets remain (client offers to delete instead) |
| POST | `/` | create a completed past workout with exercises and sets in one request; calories estimated on save |
| GET | `/?start_date=&end_date=` | list with totals, newest first |
| GET | `/{id}` | detail with exercises, sets, totals |
| PATCH | `/{id}` | edit `started_at`, `finished_at`, `note` |
| DELETE | `/{id}` | delete with cascade |
| POST | `/{id}/recalculate-calories` | re-run estimation for a completed workout |
| POST | `/{id}/exercises` | add exercise block (`exercise_id`) |
| DELETE | `/{id}/exercises/{workout_exercise_id}` | remove block with its sets |
| POST | `/exercises-in-workout/{workout_exercise_id}/sets` | start a set (`started_at = now`) or add a manual set (`reps`, `weight_kg`) |
| PATCH | `/sets/{set_id}` | finish a running set or edit reps / weight |
| DELETE | `/sets/{set_id}` | delete a set |

Rules:
- Every endpoint resolves ownership through `user_id` from the JWT. An object owned by someone else returns 404, never 403.
- Starting a set while another set in the same workout is running: the running set is closed (`finished_at = now`); if it has no reps it is deleted.
- Static paths (`/exercises`, `/start`, `/active`, `/sets/...`, `/exercises-in-workout/...`) are declared before `/{id}` routes, and `{id}` is typed as UUID.
- Workout-scoped write endpoints work for both `in_progress` and `completed` workouts (full CRUD).

### AI calorie estimation

- New abstract method on `AIProvider`: `estimate_workout_calories(workout: WorkoutCaloriesInput) -> WorkoutCaloriesResponse` (`{calories: int}`); the input carries the workout summary and weight, height, age, gender, implemented in both Gemini and OpenAI providers.
- Prompt in `services/ai/prompts.py`, response schema in `services/ai/response_schemas.py`.
- `AIService.estimate_workout_calories` goes through the existing `provider_chain` / `_run`.
- `workout_summary` contains: duration, and per exercise its name (translated name for built-ins, raw text for custom), sets with reps, weight and set duration.
- Fallback when every provider fails or the answer is outside 0–3000: `MET 5.0 × body weight kg × active hours`, where active hours = workout duration (or summed set durations if workout duration is unknown), body weight from profile (70 kg if missing). Stored with `calories_source = estimate`.
- An AI failure never blocks finishing a workout.

### Statistics

`StatisticsService` adds to its period response: workouts count, total workout duration, total calories burned.

### Abandoned workout

No automatic closing. If the active workout started more than 12 hours ago, the client shows "Finish / Delete" when it loads `/active`.

## Frontend

- `features/workouts/` with components; `api/workouts.ts` client; pages `WorkoutsPage` (`/workouts`), `WorkoutDetailPage` (`/workouts/:id`, used for both active and completed), exercise screen (`/workouts/:id/exercises/:workoutExerciseId`).
- State follows existing project patterns (context + API calls); no new state library.
- Screens:
  1. **Workouts list**: "Start workout" (or "Continue" if active), weekly summary (count, time, kcal), list grouped by date with duration, kcal, exercises and sets count, "Add past workout".
  2. **Active workout**: large timer from server `started_at`, exercise blocks with short summary, "＋ Exercise", "Finish".
  3. **Exercise**: set list (reps, weight, duration), "Last time: …" hint, "Start set" → running indicator → reps and weight inputs → "Finish set", exercise totals.
  4. **Exercise picker**: search input, recent exercises first (by `last_used_at`), then catalog, "＋ Create "<query>"" when nothing matches exactly.
  5. **Completed workout**: same as screen 2 without timer, editable date/time, calories with "↻ Recalculate", note, delete with confirmation.
- Floating bar "🏋️ 00:42:15 →" above the bottom nav on every main page while a workout is active.
- Navigation: replace Profile tab with Workouts; add a gear icon to the main layout header linking to `/profile`.
- All strings through i18n (`uk` and `en`), new `workouts.json` namespace; built-in exercise names translated by key.
- Network errors: toast with retry, form inputs keep their values.

## Error handling

- Second active workout → 409; client navigates to the existing one.
- Invalid input (reps ≤ 0, weight < 0, `finished_at < started_at`, empty name) → 422 from Pydantic.
- Duplicate custom exercise name → 409.
- Deleting a used custom exercise → 409.
- Foreign object → 404.

## Testing

- Backend: new `backend/tests` with pytest + httpx `AsyncClient` against a test PostgreSQL database.
  - Lifecycle: start → add exercise → sets → finish → totals and calories.
  - Isolation: user B gets 404 on every endpoint for user A's objects; search never returns A's custom exercises.
  - Constraints: second active workout, deleting a used exercise, duplicate names, running-set auto-close, finish with no sets.
  - AI: providers mocked; valid answer, out-of-range answer, exception → fallback.
  - Only finite data sources; run memory- and time-capped: `systemd-run --user --scope -p MemoryMax=6G -p MemorySwapMax=0 timeout 600 pytest`.
- Frontend: `npm run build` (type check) and a manual pass in the browser via Playwright.

## Out of scope

Rest timer, workout templates, cardio, per-exercise progress charts, offline queue, shared or editable built-in catalog.
