# kpmg-playwright

Playwright + TypeScript tests for the **City Services Portal**.
This is the project we build on for the rest of the Playwright block.

## Project structure

```
kpmg-playwright/
  tests/
    home.spec.ts       ← the home page loads
    login.spec.ts      ← login fields, invalid login, valid login
  docs/
    report-passing-run.png  ← screenshot of a passing HTML report
  playwright.config.ts ← baseURL, browsers (Chromium + Firefox), reporter
  .env.example         ← example settings, copy to .env
  .gitignore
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

## Passing run

![Passing run in Chromium and Firefox](docs/report-passing-run.png)
