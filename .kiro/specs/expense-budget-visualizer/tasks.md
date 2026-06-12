# Implementation Plan: Expense & Budget Visualizer

## Overview

Build a pure client-side expense tracking web app using HTML, CSS, and vanilla JavaScript. Implementation follows the MVC-inspired module pattern defined in the design: a Storage module, Validation module, Sort module, Render module, and Event Handlers — all wired together in a single `js/app.js` file and served from `index.html`.

## Tasks

- [x] 1. Set up project file structure and HTML scaffold
  - Create `index.html` at project root, `css/styles.css`, and `js/app.js` per the required file structure
  - Add Chart.js CDN `<script>` tag (`https://cdn.jsdelivr.net/npm/chart.js`) to `index.html`
  - Add the Input Form markup: text input (max 100 chars) for item name, numeric input for amount, `<select>` for category, custom category text input, and "Add Category" button
  - Add the Transaction List container, Balance Display element, Pie Chart `<canvas>`, sort control dropdown, and theme toggle button
  - Add empty-state elements: "No transactions yet" paragraph and "No data to display" chart placeholder
  - Add accessible `aria-label` attributes to the theme toggle button and delete buttons
  - Link `css/styles.css` in `<head>`; place `js/app.js` before `</body>`
  - _Requirements: 1.1, 2.4, 2.5, 3.1, 4.1, 5.4, 5.5, 6.1, 7.1, 8.1, 10.2_

- [x] 2. Implement CSS styles (light and dark mode)
  - Write base light-mode styles for all UI elements (background `#ffffff`, text `#222222`)
  - Write `.dark-mode` overrides for body, form fields, buttons, chart container, and transaction list entries (background `#1a1a2e`, text `#e0e0e0`)
  - Make the Transaction List container vertically scrollable (`overflow-y: auto`) when content overflows
  - Style error message spans (`.error-message`) to be visible adjacent to their fields
  - Ensure all UI transitions happen within 100 ms (use CSS `transition` where applicable)
  - _Requirements: 2.4, 8.4, 8.5, 10.4_

- [ ] 3. Implement the Storage module in `js/app.js`
  - [x] 3.1 Implement `loadTransactions()` and `saveTransactions(list)`
    - Wrap all reads/writes in try/catch; return `[]` on read error; return boolean success flag on write
    - Use key `ebv_transactions`
    - _Requirements: 2.2, 9.1, 9.3_

  - [x] 3.2 Implement `loadCategories()` and `saveCategories(list)`
    - Return `["Food", "Transport", "Fun"]` as default on read error
    - Use key `ebv_categories`
    - _Requirements: 6.7, 9.1, 9.3_

  - [ ] 3.3 Implement `loadSortOrder()`, `saveSortOrder(order)`, `loadTheme()`, and `saveTheme(theme)`
    - Default sort order: `"amount-asc"`; default theme: `"light"`
    - Use keys `ebv_sort` and `ebv_theme`
    - _Requirements: 7.1, 7.6, 8.3, 9.1, 9.3_

- [x] 4. Implement the Validation module in `js/app.js`
  - [x] 4.1 Implement `validateTransaction(name, amount, category)`
    - Return `{ valid, errors }` object; check empty name, empty/zero/negative/non-numeric amount, and unselected category
    - Error messages: "Item name is required", "Amount is required", "Amount must be a positive number", "Category is required"
    - _Requirements: 1.4, 1.5, 1.6, 1.7_

  - [x] 4.4 Implement `validateCategory(name, existing)`
    - Check empty/whitespace-only, length > 50, and case-insensitive duplicate
    - Error messages: "Category name cannot be empty", "Category name must be 50 characters or fewer", "Category already exists"
    - _Requirements: 6.4, 6.5, 6.6_

- [x] 5. Implement the Sort module in `js/app.js`
  - [x] 5.1 Implement `sortTransactions(list, order)`
    - Return a new sorted array (never mutate input)
    - `"amount-asc"`: primary sort by `amount ASC`, secondary by `name ASC` (locale)
    - `"category-az"`: primary sort by `category ASC` (locale), secondary by `name ASC` (locale)
    - _Requirements: 7.3, 7.4_

- [ ] 6. Checkpoint — core logic verified
  - Ensure all tests pass for Storage, Validation, and Sort modules; ask the user if questions arise.

- [x] 7. Implement the Render module in `js/app.js`
  - [x] 7.1 Implement `renderBalance(transactions)`
    - Sum all amounts and display as `$X.XX`; show `$0.00` when list is empty
    - _Requirements: 4.1, 4.4_

  - [x] 7.3 Implement `renderCategoryDropdown(categories)`
    - Rebuild `<select>` options from the categories array; preserve a placeholder first option
    - _Requirements: 1.1, 6.2, 6.7_

  - [x] 7.4 Implement `renderTransactionList(transactions, sortOrder)`
    - Clear and rebuild list rows; each row shows name, amount formatted as `$X.XX`, category, and a delete button with `aria-label="Delete transaction"`
    - Show "No transactions yet" empty-state when list is empty
    - Apply `sortTransactions` before rendering
    - _Requirements: 2.1, 2.3, 2.5, 3.1, 7.2_

  - [x] 7.6 Implement `renderChart(transactions)`
    - Destroy previous Chart.js instance before creating a new one
    - Group transactions by category, compute per-category totals, build pie chart dataset
    - Hide canvas and show "No data to display" when list is empty
    - Show canvas and chart legend when data exists
    - _Requirements: 5.1, 5.2, 5.3, 5.4_

  - [x] 7.8 Implement `applyTheme(theme)`
    - Add/remove `dark-mode` class on `<body>`; update toggle button label to "Switch to light mode" or "Switch to dark mode" accordingly
    - _Requirements: 8.2, 8.6_

- [ ] 8. Implement Event Handlers and `init()` in `js/app.js`
  - [x] 8.1 Implement `handleAddTransaction` (form `submit`)
    - Validate inputs using `validateTransaction`; display inline errors on failure; clear errors on success
    - On success: generate `id` via `crypto.randomUUID()` (fallback `Date.now().toString()`), call `saveTransactions`, call `renderTransactionList`, `renderBalance`, `renderChart`; reset form
    - On storage write failure: display "Unable to save transaction. Please try again." and revert in-memory state
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.3, 4.2, 5.2_

  - [x] 8.4 Implement `handleDeleteTransaction` (event delegation on list container)
    - Identify transaction by `id` from the delete button's `data-id` attribute
    - Remove from in-memory array, call `saveTransactions`; on failure show "Unable to delete transaction. Please try again." and keep transaction in list
    - On success: call `renderTransactionList`, `renderBalance`, `renderChart`
    - _Requirements: 3.2, 3.3, 3.4, 3.5_

  - [x] 8.6 Implement `handleAddCategory` ("Add Category" button click)
    - Validate with `validateCategory`; display inline error on failure
    - On success: append to categories array, call `saveCategories`, call `renderCategoryDropdown`, clear custom category input
    - On storage failure: display "Unable to save category. Please try again." and do not append to dropdown
    - _Requirements: 6.2, 6.3, 6.4, 6.5, 6.6_

  - [x] 8.8 Implement `handleSortChange` (sort control `change`) and `handleThemeToggle` (toggle button click)
    - Sort: save new sort order, call `renderTransactionList` with new order within 100 ms
    - Theme: toggle between `"light"` and `"dark"`, call `saveTheme`, call `applyTheme`
    - _Requirements: 7.2, 7.5, 7.7, 8.2, 8.3, 8.6_

  - [-] 8.9 Implement `init()` wired to `DOMContentLoaded`
    - Load all data from localStorage, apply persisted theme, render category dropdown, transaction list (with persisted sort), balance, and chart
    - _Requirements: 2.2, 6.7, 7.6, 8.3, 9.2, 9.3_

- [ ] 10. Final checkpoint — full integration
  - Ensure all tests pass (open `test.html` in browser); verify all features work end-to-end; ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP delivery
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at logical milestones
- Property tests use [fast-check](https://fast-check.io/) loaded from CDN in `test.html`, running a minimum of 100 iterations each
- Unit tests cover specific edge cases not suited for property testing
- No build step is required — all files are served directly from disk or a static host
- The `crypto.randomUUID()` ID generation should fall back to `Date.now().toString()` for Safari compatibility

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["3.1", "3.2", "3.3"] },
    { "id": 1, "tasks": ["4.1", "4.4", "5.1", "9.1"] },
    { "id": 2, "tasks": ["4.2", "4.3", "4.5", "4.6", "5.2", "5.3", "3.4"] },
    { "id": 3, "tasks": ["7.1", "7.3", "7.4", "7.6", "7.8"] },
    { "id": 4, "tasks": ["7.2", "7.5", "7.7", "7.9"] },
    { "id": 5, "tasks": ["8.1", "8.4", "8.6", "8.8", "8.9"] },
    { "id": 6, "tasks": ["8.2", "8.3", "8.5", "8.7"] },
    { "id": 7, "tasks": ["9.2"] }
  ]
}
```
