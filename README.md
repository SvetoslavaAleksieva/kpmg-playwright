# kpmg-playwright

Playwright + TypeScript tests for the **City Services Portal**.
This is the project we build on for the rest of the Playwright block.

## Project structure

```
kpmg-playwright/
  tests/
    home.spec.ts       ← the home page loads
    login.spec.ts      ← login fields, invalid login, valid login
    new-request.spec.ts ← New Request wizard: steps 1–2, happy path with photo, 3 negative tests
    my-requests.spec.ts ← filter My Requests by status
  test-data/
    street-light.png   ← photo uploaded in the happy path
    not-an-image.txt   ← file for the "invalid file type" test
  docs/
    report-passing-run.png  ← screenshot of a passing HTML report
  playwright.config.ts ← baseURL, browsers (Chromium + Firefox), reporter
  .env.example         ← example settings, copy to .env
  .gitignore
  LOCATORS.md          ← locators that could not be role/label/text based, and why
```

## Setup (once)

1. Install the packages and the browsers:
   ```
   npm install
   npx playwright install chromium firefox
   ```
2. Copy the example settings and change them if needed:
   ```
   copy .env.example .env
   ```
   | Variable        | What it is                         | Default                 |
   | --------------- | ---------------------------------- | ----------------------- |
   | `BASE_URL`      | Where the portal is running        | `http://localhost:5173` |
   | `USER_EMAIL`    | Demo user email                    | `john@example.com`      |
   | `USER_PASSWORD` | Demo user password                 | `password123`           |

3. Start the City Services Portal (from the `ai-in-qa-demo-app` repo) so it runs on `http://localhost:5173`.

## How to run

| Command                 | What it does                          |
| ----------------------- | ------------------------------------- |
| `npm test`              | Run all tests in Chromium and Firefox |
| `npm run test:chromium` | Run only in Chromium                  |
| `npm run test:firefox`  | Run only in Firefox                   |
| `npm run test:headed`   | Run with the browser window visible   |
| `npm run report`        | Open the HTML report of the last run  |

## Tests

| Test                                   | What it checks                                                     |
| -------------------------------------- | ------------------------------------------------------------------ |
| home page loads                        | Title is "City Services Portal", logged-out user goes to `/login`  |
| login page shows all its fields        | Title, email, password, submit, forgot password and register links |
| invalid login shows an error           | Wrong password shows the error message and stays on `/login`       |
| login submit is accepted with Valid User | Demo user logs in and sees the dashboard (`/dashboard`)         |
| citizen can complete steps 1 and 2     | Fills Basic Information and Location Details, reaches step 3       |
| happy path: citizen creates a request with a photo and sees it in My Requests | Login → all 5 steps with a photo → Submit → the request is in My Requests as Submitted, and its details page shows the photo |
| negative: a required field (Category) is missing | "Category is required" is shown, stays on step 1 |
| negative: the title is too short       | Title "abc" is marked invalid, "Title must be at least 5 characters" is shown |
| negative: a file that is not an image is refused | Uploading `not-an-image.txt` shows "Please upload an image file (JPG, PNG, GIF)" |
| filtering by "…" shows only … requests | Filters My Requests by Submitted / Resolved / Closed, checks every row |

The New Request tests use **role-based locators only** (`getByRole`, `getByLabel`, `getByText`).
The few exceptions are explained in [LOCATORS.md](LOCATORS.md).

> Notes about the happy path:
> - It creates a real request every time it runs.
> - The demo app has a feature flag (`API_UploadIntermittentFail`) that makes about 1 in 15 photo uploads fail on purpose.
>   Then the test fails with "Upload failed due to a temporary server issue" - that is the app's bug, not the test's.

## Passing run

![Passing run in Chromium and Firefox](docs/report-passing-run.png)
