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
    clerk-inbox.spec.ts ← Clerk Inbox: list, filter by status, open a request
    search.spec.ts      ← Search in My Requests and Resolved Cases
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
   | `CLERK_EMAIL`   | Demo clerk email (Clerk Inbox)     | `mary.clerk@city.gov`   |
   | `CLERK_PASSWORD`| Demo clerk password                | `password123`           |

3. Start the City Services Portal (from the `ai-in-qa-demo-app` repo) so it runs on `http://localhost:5173`.

## How to run

| Command                 | What it does                          |
| ----------------------- | ------------------------------------- |
| `npm test`              | Run all tests in Chromium and Firefox |
| `npm run test:chromium` | Run only in Chromium                  |
| `npm run test:firefox`  | Run only in Firefox                   |
| `npm run test:headed`   | Run with the browser window visible   |
| `npm run report`        | Open the HTML report of the last run  |
| `npm run test:shard1`   | Run the first half of the tests       |
| `npm run test:shard2`   | Run the second half of the tests      |

### Every test can run alone and in any order

No test depends on another one: each test logs in by itself, creates its own data
(with a unique title) and never reads a variable that another test set.
To prove it, split the tests into two halves with `--shard` and run each half separately:

```
npx playwright test --shard=1/2
npx playwright test --shard=2/2
```

A single test can also be run alone, for example:

```
npx playwright test -g "clerk opens a request from the list"
```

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
| Clerk Inbox: the inbox lists service requests | A clerk sees the list, the "N of M" counter, and each request shows its ID, priority and status |
| Clerk Inbox: filtering by "…" shows only … requests | Filters the inbox by Submitted / Triaged / Resolved / Closed, checks that every request in the list has that status |
| Clerk Inbox: clerk opens a request from the list | Reads the first request's ID, searches for it, opens it and sees its details |
| Clerk Inbox: clerk filters by status and opens a request | Filters by Resolved, opens the first request, the details show RESOLVED |
| Search in My Requests: by a title | Reads the first request's title, searches for it, exactly 1 row with that title is left |
| Search in My Requests: by a request ID | Reads the first request's ID, searches for it, exactly 1 row with that ID is left |
| Search in My Requests: text that does not exist | "No data available" is shown and the table has no rows |
| Search in My Requests: clearing the search | After an empty search, clearing the box brings back all the rows |
| Search in Resolved Cases: by a request ID | The heading says "Resolved Cases (1)" and only that case is in the table |
| Search in Resolved Cases: text that does not exist | The heading says "Resolved Cases (0)" and "No rows" is shown |

> Bug found while writing the search tests: on My Requests, the **Clear Filters** button shows the text
> `filters.clearFilters` instead of "Clear Filters" (a missing translation). The test clears the search box
> itself, so it does not depend on this button.

The New Request tests use **role-based locators only** (`getByRole`, `getByLabel`, `getByText`).
The few exceptions are explained in [LOCATORS.md](LOCATORS.md).

> Notes about the happy path:
> - It creates a real request every time it runs.
> - The demo app has a feature flag (`API_UploadIntermittentFail`) that makes about 1 in 15 photo uploads fail on purpose.
>   Then the test fails with "Upload failed due to a temporary server issue" - that is the app's bug, not the test's.

## Passing run

![Passing run in Chromium and Firefox](docs/report-passing-run.png)
