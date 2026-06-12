# Design Document

## Overview

The Expense & Budget Visualizer is a pure client-side web application with zero build-tool dependencies. It runs entirely in the browser using HTML, CSS, and vanilla JavaScript. The app lets users record expense transactions, categorize them, visualize spending via a Chart.js pie chart, and persist all state to `localStorage` so data survives page reloads.

Key design principles:
- **No framework, no build step** — the app is three files (index.html, css/styles.css, js/app.js) served directly from disk or any static host.
- **Single source of truth** — `localStorage` is the authoritative data store; the DOM is a pure projection of that data.
- **Immediate feedback** — every user action updates the UI within 100 ms by re-rendering only the affected components.
- **Defensive resilience** — all `localStorage` reads are wrapped in try/catch and fall back to sensible defaults.

---

## Architecture

The app follows a simple **MVC-inspired module pattern** entirely within one JavaScript file. There are no classes or imports; the code is organized into clearly separated function groups.

```
┌─────────────────────────────────────────────────────────┐
│                        index.html                        │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │  Input Form  │  │  Sort / Theme│  │ Transaction   │  │
│  │  (add tx /   │  │  Controls    │  │ List          │  │
│  │  add cat)    │  └──────────────┘  └───────────────┘  │
│  └──────────────┘                                        │
│  ┌──────────────┐  ┌──────────────┐                      │
│  │  Balance     │  │  Pie Chart   │                      │
│  │  Display     │  │  (Chart.js)  │                      │
│  └──────────────┘  └──────────────┘                      │
└─────────────────────────────────────────────────────────┘
          │ reads/writes                │ reads/writes
          ▼                             ▼
┌─────────────────────────────────────────────────────────┐
│                      localStorage                        │
│  ebv_transactions  │  ebv_categories  │  ebv_sort  │    │
│  ebv_theme                                               │
└─────────────────────────────────────────────────────────┘
```

### Data Flow

1. User action (form submit, button click, dropdown change) triggers an **event handler**.
2. Handler validates input, then calls a **storage function** to update `localStorage`.
3. If storage succeeds, handler calls **render functions** to update the DOM and chart.
4. On page load, `init()` reads all keys from `localStorage` and calls all render functions.

```mermaid
flowchart TD
    A[User Action] --> B{Validate Input}
    B -- invalid --> C[Show Inline Error]
    B -- valid --> D[Update localStorage]
    D -- success --> E[Re-render UI Components]
    D -- failure --> F[Show Error Message]
    E --> G[Transaction List]
    E --> H[Balance Display]
    E --> I[Pie Chart]
    E --> J[Category Dropdown]
```

---

## Components and Interfaces

### 1. Storage Module

Responsible for all `localStorage` reads and writes. Every function wraps operations in try/catch.

| Function | Signature | Description |
|---|---|---|
| `loadTransactions()` | `() → Transaction[]` | Reads and parses `ebv_transactions`; returns `[]` on error. |
| `saveTransactions(list)` | `(Transaction[]) → boolean` | Serializes and writes `ebv_transactions`; returns success flag. |
| `loadCategories()` | `() → string[]` | Reads `ebv_categories`; returns default list on error. |
| `saveCategories(list)` | `(string[]) → boolean` | Writes `ebv_categories`. |
| `loadSortOrder()` | `() → SortOrder` | Reads `ebv_sort`; returns `"amount-asc"` on error. |
| `saveSortOrder(order)` | `(SortOrder) → void` | Writes `ebv_sort`. |
| `loadTheme()` | `() → Theme` | Reads `ebv_theme`; returns `"light"` on error. |
| `saveTheme(theme)` | `(Theme) → void` | Writes `ebv_theme`. |

### 2. Validation Module

Pure functions with no side effects; return result objects.

| Function | Signature | Description |
|---|---|---|
| `validateTransaction(name, amount, category)` | `() → ValidationResult` | Returns `{ valid, errors }` where `errors` is a map of field → message. |
| `validateCategory(name, existing)` | `(string, string[]) → ValidationResult` | Checks emptiness, length ≤ 50, case-insensitive duplicate. |

`ValidationResult`:
```js
{ valid: boolean, errors: { name?: string, amount?: string, category?: string } }
```

### 3. Sort Module

| Function | Signature | Description |
|---|---|---|
| `sortTransactions(list, order)` | `(Transaction[], SortOrder) → Transaction[]` | Returns a new sorted array; never mutates the input. |

Sort keys:
- `"amount-asc"` → primary: `amount ASC`, secondary: `name ASC`
- `"category-az"` → primary: `category ASC` (locale), secondary: `name ASC`

### 4. Render Module

Functions that write directly to the DOM; they are always called after state changes.

| Function | Description |
|---|---|
| `renderTransactionList(transactions, sortOrder)` | Clears and re-builds the transaction list; shows empty-state message when list is empty. |
| `renderBalance(transactions)` | Recalculates the sum and formats it as `$X.XX`. |
| `renderChart(transactions)` | Destroys any previous Chart.js instance and creates a new pie chart; hides canvas and shows "No data to display" when list is empty. |
| `renderCategoryDropdown(categories)` | Rebuilds the `<select>` options from the categories array. |
| `applyTheme(theme)` | Adds/removes the `dark-mode` CSS class on `<body>` and updates toggle button label. |

### 5. Event Handlers

Wired in `init()` using `addEventListener`.

| Handler | Trigger | Actions |
|---|---|---|
| `handleAddTransaction` | Form `submit` | Validate → save → render |
| `handleDeleteTransaction` | Click on delete button (event delegation on list container) | Remove from array → save → render |
| `handleAddCategory` | "Add Category" button click | Validate → save → render dropdown |
| `handleSortChange` | Sort control `change` | Save sort → re-render list |
| `handleThemeToggle` | Toggle button click | Toggle theme → save → apply |

### 6. Initialization

`init()` is called on `DOMContentLoaded`:
1. Load all data from `localStorage`.
2. Apply persisted theme.
3. Render category dropdown, transaction list, balance, and chart.

---

## Data Models

### Transaction

```js
{
  id: string,          // crypto.randomUUID() or Date.now().toString() fallback
  name: string,        // 1–100 characters, trimmed
  amount: number,      // positive float, stored as-is
  category: string     // must match a name in the categories list
}
```

### Category

Categories are stored as a flat `string[]`. Default categories are `["Food", "Transport", "Fun"]`. Custom categories are appended after the defaults. The full merged list is persisted under `ebv_categories`.

### SortOrder

```ts
type SortOrder = "amount-asc" | "category-az"
```

### Theme

```ts
type Theme = "light" | "dark"
```

### localStorage Keys

| Key | Type | Default |
|---|---|---|
| `ebv_transactions` | `JSON string → Transaction[]` | `[]` |
| `ebv_categories` | `JSON string → string[]` | `["Food","Transport","Fun"]` |
| `ebv_sort` | `string` | `"amount-asc"` |
| `ebv_theme` | `string` | `"light"` |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property 1: Transaction Rendering Completeness

*For any* transaction in the transaction list, the rendered HTML row SHALL contain the transaction's item name, amount formatted as `$X.XX` with exactly two decimal places, the category name, and a delete button with an accessible `aria-label` of "Delete transaction".

**Validates: Requirements 2.1, 3.1**

---

### Property 2: Add Transaction Correctness

*For any* valid transaction (non-empty name ≤ 100 chars, positive numeric amount, non-empty category from the known list), after the add-transaction action completes, the transaction SHALL appear in the transaction list, `ebv_transactions` in localStorage SHALL contain the transaction, the balance display SHALL reflect the updated sum, and the chart data SHALL include the transaction's category with an updated total.

**Validates: Requirements 1.2, 2.3, 4.2, 5.2**

---

### Property 3: Form Reset After Valid Submission

*For any* successful transaction submission, the item name input, amount input, and category dropdown SHALL all be reset to empty/default values immediately after the add action.

**Validates: Requirements 1.3**

---

### Property 4: Invalid Amount Rejected

*For any* amount value that is zero, negative, or non-numeric (including empty string), the validation function SHALL return an error containing the message "Amount must be a positive number" and SHALL NOT add the transaction to the list.

**Validates: Requirements 1.6**

---

### Property 5: Validation Error State Round-Trip

*For any* sequence of a failed form submission (producing validation errors) followed by a corrected, valid resubmission, all previously displayed validation error messages SHALL be absent from the DOM after the successful submission.

**Validates: Requirements 1.8**

---

### Property 6: Balance Equals Sum of Transactions

*For any* non-empty set of transactions, the balance display value SHALL equal the arithmetic sum of all transaction amounts, formatted as a string matching `$X.XX` with exactly two decimal places. For an empty set, the balance SHALL be `$0.00`.

**Validates: Requirements 4.1, 4.4**

---

### Property 7: Chart Segments Match Transaction Data

*For any* non-empty set of transactions grouped by category, the pie chart's dataset labels SHALL contain exactly one entry per unique category that has at least one transaction, and each entry's value SHALL equal the sum of all transaction amounts in that category. The segment's proportional angle SHALL equal `(category total / grand total) × 360°`.

**Validates: Requirements 5.1**

---

### Property 8: Delete Transaction Removes from List and Storage

*For any* transaction list containing at least one transaction, deleting a specific transaction SHALL result in that transaction being absent from both the rendered transaction list and the `ebv_transactions` value in localStorage, while all other transactions remain present.

**Validates: Requirements 3.2**

---

### Property 9: Add Category Correctness

*For any* valid custom category name (non-empty, non-whitespace-only, 1–50 characters, not a case-insensitive duplicate of any existing category), after the add-category action: the name SHALL appear in the category dropdown, `ebv_categories` in localStorage SHALL contain the name, and the custom category input field SHALL be cleared.

**Validates: Requirements 6.2, 6.3**

---

### Property 10: Category Name Length Validation

*For any* string longer than 50 characters, the category validation function SHALL return an error containing the message "Category name must be 50 characters or fewer" and SHALL NOT add the category.

**Validates: Requirements 6.5**

---

### Property 11: Duplicate Category Detection

*For any* category name that already exists in the categories list (matched case-insensitively), attempting to add it SHALL be rejected with the message "Category already exists" and SHALL NOT modify the categories list.

**Validates: Requirements 6.6**

---

### Property 12: Sort by Amount Correctness

*For any* non-empty transaction list sorted by `"amount-asc"`, the resulting array SHALL be in non-decreasing order of `amount`, and for any two adjacent transactions with equal `amount`, their `name` values SHALL be in non-decreasing alphabetical (locale) order.

**Validates: Requirements 7.3**

---

### Property 13: Sort by Category Correctness

*For any* non-empty transaction list sorted by `"category-az"`, the resulting array SHALL be in non-decreasing alphabetical (locale) order of `category`, and for any two adjacent transactions with equal `category`, their `name` values SHALL be in non-decreasing alphabetical (locale) order.

**Validates: Requirements 7.4**

---

### Property 14: Theme Toggle Correctness

*For any* current theme state (`"light"` or `"dark"`), invoking the theme toggle SHALL switch the `<body>` element's CSS class to reflect the new theme, update the toggle button's accessible label to the opposite theme, and save the new theme to `ebv_theme` in localStorage. Toggling twice in succession SHALL return the app to its original theme state.

**Validates: Requirements 8.2, 8.3, 8.6**

---

### Property 15: Full State Persistence Round-Trip

*For any* combination of app state — a transaction list, a categories list, a sort order, and a theme — if that state is written to localStorage and `init()` is called, the rendered transaction list, balance display, chart data, category dropdown options, active sort order, and active theme SHALL all match the saved state exactly.

**Validates: Requirements 9.1, 9.2, 2.2, 6.7, 7.6**

---

## Error Handling

### localStorage Unavailability

All `localStorage` reads and writes are wrapped in try/catch blocks. The app treats storage failures as non-fatal where possible:

| Operation | On failure |
|---|---|
| Read on page load | Fall back to default values; app continues normally |
| Write on transaction add | Display "Unable to save transaction. Please try again." Revert in-memory state |
| Write on transaction delete | Display "Unable to delete transaction. Please try again." Keep transaction in list |
| Write on category add | Display "Unable to save category. Please try again." Do not append to dropdown |
| Write on sort/theme change | Silently suppress (non-critical preference; UI still updates) |

### Validation Errors

Inline error messages are displayed adjacent to the relevant field using a `<span class="error-message">` element. Error spans are cleared on every valid submission. All error messages are specified verbatim in the requirements.

### Chart.js CDN Failure

If Chart.js fails to load (network error), the pie chart canvas remains hidden and the "No data to display" message is shown. The rest of the app (transaction list, balance, form) continues to work normally.

### Data Corruption

If `JSON.parse` throws when reading a localStorage key, the app catches the error and initializes that key to its default. This prevents a single corrupted value from breaking the entire app.

---

## Testing Strategy

### Overview

The testing approach uses **property-based testing** for logic modules (validation, sorting, balance calculation, rendering) and **example-based unit tests** for specific edge cases and integration points. Since this is a pure vanilla-JS client-side app with no build tools, tests will be organized as a separate HTML test runner page or use a lightweight in-browser test library.

**Recommended library: [fast-check](https://fast-check.io/)** for property-based testing in JavaScript, loaded from CDN in the test runner. Each property test runs a minimum of **100 iterations**.

### Property-Based Tests

Each property maps directly to a Correctness Property in this document.

| Property | fast-check Arbitraries | Minimum Runs |
|---|---|---|
| P1: Transaction Rendering Completeness | `fc.record({ id, name, amount, category })` | 100 |
| P2: Add Transaction Correctness | Valid transaction record + mock localStorage | 100 |
| P3: Form Reset After Valid Submission | Valid transaction record + DOM state | 100 |
| P4: Invalid Amount Rejected | `fc.oneof(fc.constant(0), fc.integer({max:-1}), fc.string())` | 100 |
| P5: Validation Error State Round-Trip | Random invalid inputs then valid inputs | 100 |
| P6: Balance Equals Sum | `fc.array(fc.float({min:0.01}))` | 100 |
| P7: Chart Segments Match Data | `fc.array(fc.record({category, amount}))` | 100 |
| P8: Delete Transaction | `fc.array(transaction, {minLength:1})` + random index | 100 |
| P9: Add Category Correctness | `fc.string({minLength:1, maxLength:50})` | 100 |
| P10: Category Length Validation | `fc.string({minLength:51})` | 100 |
| P11: Duplicate Category Detection | Existing category list + case variants | 100 |
| P12: Sort by Amount | `fc.array(transaction)` | 100 |
| P13: Sort by Category | `fc.array(transaction)` | 100 |
| P14: Theme Toggle | `fc.constantFrom("light","dark")` | 100 |
| P15: Full State Round-Trip | Combined state record + mock localStorage | 100 |

**Tag format for each test:**
```js
// Feature: expense-budget-visualizer, Property N: <property text>
```

### Example-Based Unit Tests

These cover specific edge cases and smoke checks not suited for property testing:

- Empty transaction list shows "No transactions yet"
- Empty chart shows "No data to display" and hides canvas
- Default balance is "$0.00" with no transactions
- Empty category name shows "Category name cannot be empty"
- Whitespace-only category name shows "Category name cannot be empty"
- Unselected category shows "Category is required"
- localStorage failure on delete shows error message and keeps transaction
- Corrupt localStorage data falls back to defaults
- Sort control defaults to "Amount (ascending)" on first use
- Theme toggle button label updates correctly

### Integration Tests

Manual cross-browser tests (Chrome, Firefox, Edge, Safari) covering:
- Full add-transaction flow end-to-end
- Full delete-transaction flow end-to-end
- Page reload data persistence
- Chart.js CDN loading
- Performance: page render within 2 seconds

### File Structure

```
js/
  app.js         # main application code
  app.test.js    # property and unit tests (test runner page)
css/
  styles.css
index.html
test.html        # test runner (loads fast-check from CDN + app.test.js)
```
