# Locators I could not write with getByRole / getByLabel / getByText

All 5 steps of the New Request wizard (including Submit) use role-based locators.
Only these places needed something else:

| # | Element | Page | Locator I used | Why role/label/text did not work |
|---|---------|------|----------------|----------------------------------|
| 1 | **Category** dropdown | New Request, step 1 | `getByRole('combobox')` (no name) | The dropdown has **no accessible name**. The "Category" label on the screen is not connected to the dropdown (MUI `InputLabel` without `labelId`), so `getByRole('combobox', { name: 'Category' })` and `getByLabel('Category')` find nothing. It only works because it is the **only** combobox on step 1. If another dropdown is added, this locator breaks. |
| 2 | **Status** filter | My Requests | `getByTestId('cs-requests-status-filter')` | Same problem as #1: no accessible name. Here there are **4** nameless comboboxes (Status, Category, Priority, Resolved Status), so a role-only locator would need `.nth(0)`, which depends on the order on the page. The test id is more stable. |
| 3 | **Status cell** in a table row | My Requests | `row.getByRole('cell').nth(statusColumn)` | The table cells are not linked to their column header, so there is no "cell in the Status column" locator. I find the position of the **Status** header first (`allInnerTexts()` + `indexOf`), then take the cell at that position. If columns are reordered it still works, because the position is looked up every time. |
| 5 | **Status** filter | Clerk Inbox | `getByTestId('cs-inbox-status-filter').getByRole('combobox')` | Same problem as #1 and #2: the Status and Priority dropdowns have **no accessible name**. The test id is on the outer box, which also contains the "Status" label text, so I take the combobox inside it to read only the chosen value. |
| 6 | **Request list** | Clerk Inbox | `getByTestId('cs-inbox-request-list').getByRole('button')` | The list has **no accessible name**, and every request in it is a button. Without the test id, `getByRole('button')` would also find Refresh, Clear Filters, the banner buttons and the action buttons in the details panel. |
| 7 | **Details panel** | Clerk Inbox | `getByTestId('cs-inbox-details-panel')` | The panel has no role or name. I need it to look for "Request ID: …" and the status chip **only inside the panel**, not in the list next to it. |
| 4 | **Table rows** (without the header row) | My Requests | `getByRole('row').filter({ has: getByRole('button', { name: 'View Details' }) })` | Role-based, but needs a filter: the header row is also a `row`. Only real request rows have a **View Details** button. |

## Smaller things I had to fix

| Element | Problem | Fix |
|---------|---------|-----|
| **Login** button | 6 buttons contain the word "Login" (the demo account buttons too) | `getByRole('button', { name: 'Login', exact: true })` |
| Step headings, e.g. **Basic Information** | Two headings match: "Basic Information" and "Step 1 of 5: Basic Information" | `exact: true` |
| **GPS Coordinates** field | The label says "GPS Coordinates", but it is really the **latitude** | Not used in the test, the map fills it in |
| **Search** box on My Requests | There are two "Search" boxes: ours above the table and the table's own quick search | `getByRole('textbox', { name: 'Search' })` - the table's box has the role `searchbox`, so `textbox` finds only ours |
| **Cells** in search results | The cells are not linked to their column header | `row.getByRole('cell').nth(0)` for Request ID and `.nth(1)` for Title, same idea as #3 |
