# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application built with HTML, CSS, and vanilla JavaScript. It allows users to track personal expenses by adding, categorizing, and deleting transactions. The app visualizes spending distribution through a pie chart and displays a running total balance. All data is persisted in the browser's Local Storage, requiring no backend server. The app supports dark/light mode toggling, custom categories, and transaction sorting.

## Glossary

- **App**: The Expense & Budget Visualizer web application running entirely in the browser.
- **Transaction**: A single expense entry consisting of an item name, a monetary amount, and a category.
- **Category**: A label assigned to a transaction that classifies its type (e.g., Food, Transport, Fun, or a user-defined custom category).
- **Custom_Category**: A user-defined category name added beyond the default set.
- **Transaction_List**: The scrollable UI section that displays all saved transactions.
- **Balance_Display**: The UI element shown at the top of the page that reflects the sum of all transaction amounts.
- **Pie_Chart**: A circular chart rendered via Chart.js that shows spending distribution across categories.
- **Input_Form**: The UI form containing fields for item name, amount, and category used to submit new transactions.
- **Local_Storage**: The browser's built-in key-value storage API used to persist transaction and settings data client-side.
- **Theme**: The visual color scheme of the App, either light mode or dark mode.
- **Sort_Order**: The current ordering applied to the Transaction_List, either by amount or by category.

---

## Requirements

### Requirement 1: Add a Transaction

**User Story:** As a user, I want to fill out a form with an item name, amount, and category, so that I can record a new expense.

#### Acceptance Criteria

1. THE Input_Form SHALL contain a text input field for item name (max 100 characters), a numeric input field for amount, and a dropdown selector for category.
2. WHEN the user submits the Input_Form with all fields filled and a valid positive numeric amount greater than 0, THE App SHALL add the transaction to the Transaction_List, persist it to Local_Storage, and update the Balance_Display and Pie_Chart immediately.
3. WHEN the user successfully submits the Input_Form, THE App SHALL clear the item name field, amount field, and reset the category dropdown to its default (first) option.
4. IF the user submits the Input_Form with the item name field empty, THEN THE Input_Form SHALL display an inline validation error message "Item name is required" adjacent to the item name field.
5. IF the user submits the Input_Form with the amount field empty, THEN THE Input_Form SHALL display an inline validation error message "Amount is required" adjacent to the amount field.
6. IF the user submits the Input_Form with an amount that is not a positive number (i.e., zero, negative, or non-numeric), THEN THE Input_Form SHALL display an inline validation error message "Amount must be a positive number" adjacent to the amount field.
7. IF the user submits the Input_Form with the category dropdown unselected or set to a placeholder value, THEN THE Input_Form SHALL display an inline validation error message "Category is required" adjacent to the category dropdown.
8. WHEN the user corrects a validation error and resubmits successfully, THE Input_Form SHALL clear all previously displayed validation error messages.

---

### Requirement 2: Display Transaction List

**User Story:** As a user, I want to see a scrollable list of all my transactions, so that I can review my recorded expenses.

#### Acceptance Criteria

1. THE Transaction_List SHALL display each transaction's item name, amount formatted as a currency value with two decimal places, and category.
2. WHILE transactions exist in Local_Storage, THE Transaction_List SHALL display all stored transactions on page load.
3. WHEN a transaction is added or deleted, THE Transaction_List SHALL update immediately to reflect the current set of transactions.
4. IF the number of transactions exceeds the visible area of the Transaction_List container, THEN THE Transaction_List SHALL be vertically scrollable, allowing the user to scroll to view all entries.
5. WHILE no transactions exist, THE Transaction_List SHALL display an empty state message "No transactions yet" in place of any transaction entries.

---

### Requirement 3: Delete a Transaction

**User Story:** As a user, I want to delete a transaction from the list, so that I can remove incorrectly entered or unwanted expense records.

#### Acceptance Criteria

1. THE Transaction_List SHALL display a clearly labeled delete button (e.g., "Delete" text or a trash icon with an aria-label of "Delete transaction") for each transaction entry.
2. WHEN the user clicks the delete button for a transaction, THE App SHALL remove that transaction from the Transaction_List and from Local_Storage immediately without requiring a page reload.
3. WHEN a transaction is deleted, THE Balance_Display SHALL recalculate and display the updated total immediately without requiring a page reload.
4. WHEN a transaction is deleted, THE Pie_Chart SHALL re-render to reflect the revised spending distribution immediately without requiring a page reload.
5. IF removing a transaction from Local_Storage fails (e.g., Local_Storage is unavailable), THEN THE App SHALL display an error message "Unable to delete transaction. Please try again." and SHALL NOT remove the transaction from the Transaction_List.

---

### Requirement 4: Display Total Balance

**User Story:** As a user, I want to see my total spending balance at the top of the page, so that I always know how much I have spent overall.

#### Acceptance Criteria

1. THE Balance_Display SHALL show the sum of all transaction amounts formatted as a currency value prefixed with "$" and rounded to the nearest cent with exactly two decimal places (e.g., "$12.50").
2. WHEN a transaction is added, THE Balance_Display SHALL recalculate and display the updated total without requiring a page reload.
3. WHEN a transaction is deleted, THE Balance_Display SHALL recalculate and display the updated total without requiring a page reload.
4. WHILE no transactions exist, THE Balance_Display SHALL show a total of "$0.00".

---

### Requirement 5: Visualize Spending with a Pie Chart

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand where my money is going at a glance.

#### Acceptance Criteria

1. THE Pie_Chart SHALL render a distinct segment for each category that has at least one associated transaction, with each segment's arc angle proportional to that category's share of total spending (segment angle = category total / grand total × 360°).
2. WHEN a transaction is added or deleted, THE Pie_Chart SHALL destroy the previous chart instance and re-render a new chart reflecting the current spending distribution without requiring a page reload.
3. THE Pie_Chart SHALL display a legend listing each category name alongside its corresponding color swatch; the legend SHALL update whenever segments are added or removed.
4. WHILE no transactions exist, THE Pie_Chart canvas SHALL be hidden and THE App SHALL display an inline message "No data to display" in the chart area.
5. THE App SHALL load Chart.js from the CDN URL "https://cdn.jsdelivr.net/npm/chart.js" via a `<script>` tag in the HTML file, requiring no local installation or build step.

---

### Requirement 6: Manage Custom Categories

**User Story:** As a user, I want to add my own custom expense categories, so that I can classify transactions beyond the default options.

#### Acceptance Criteria

1. THE Input_Form SHALL provide a dedicated text input field and an associated "Add Category" button for the user to enter a new custom category name.
2. WHEN the user clicks "Add Category" with a valid custom category name (non-empty, non-whitespace-only, 1–50 characters, not a duplicate of any existing category), THE App SHALL append the new category to the category dropdown and persist the updated category list to Local_Storage.
3. WHEN a custom category is successfully added, THE App SHALL clear the custom category text input field.
4. IF the user clicks "Add Category" with a custom category name that is empty or consists only of whitespace, THEN THE App SHALL display an inline validation error "Category name cannot be empty" adjacent to the custom category input and SHALL NOT add the category.
5. IF the user clicks "Add Category" with a custom category name that exceeds 50 characters, THEN THE App SHALL display an inline validation error "Category name must be 50 characters or fewer" adjacent to the custom category input and SHALL NOT add the category.
6. IF the user clicks "Add Category" with a custom category name that is identical (case-insensitive) to any existing category (default or custom), THEN THE App SHALL display an inline validation error "Category already exists" adjacent to the custom category input and SHALL NOT add the category.
7. WHILE custom categories exist in Local_Storage, THE Input_Form SHALL include those categories in the category dropdown on page load, appended after the default categories.

---

### Requirement 7: Sort Transactions

**User Story:** As a user, I want to sort my transactions by amount or by category, so that I can organize and review my expenses more easily.

#### Acceptance Criteria

1. THE Transaction_List SHALL provide a sort control (e.g., a dropdown or toggle buttons) that allows the user to select one of the following sort orders: "Amount (ascending)" or "Category (A–Z)". THE default sort order on first use SHALL be "Amount (ascending)".
2. WHEN the user selects a sort order, THE Transaction_List SHALL re-render all transactions in the chosen order within 100 milliseconds.
3. WHEN sorting by "Amount (ascending)", transactions with equal amounts SHALL be sorted secondarily by item name in alphabetical ascending order (A–Z).
4. WHEN sorting by "Category (A–Z)", transactions within the same category SHALL be sorted secondarily by item name in alphabetical ascending order (A–Z).
5. WHEN a new transaction is added, THE Transaction_List SHALL insert and render the new transaction in the position dictated by the currently selected sort order within 100 milliseconds.
6. WHEN the page loads, THE App SHALL read the persisted Sort_Order from Local_Storage and apply it to the Transaction_List before rendering entries.
7. WHEN the user changes the sort order, THE App SHALL persist the new Sort_Order to Local_Storage immediately.

---

### Requirement 8: Toggle Dark/Light Mode

**User Story:** As a user, I want to switch between dark and light color themes, so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL provide a clearly labeled toggle control (e.g., a button with accessible label "Switch to dark mode" or "Switch to light mode") to switch between dark mode and light mode.
2. WHEN the user activates the theme toggle, THE App SHALL apply the selected Theme to all visible UI elements (background, text, form fields, buttons, chart container, and transaction list entries) within 100 milliseconds.
3. THE App SHALL persist the selected Theme to Local_Storage so that THE App restores the same Theme on page load.
4. WHILE dark mode is active, THE App SHALL use a dark background color (e.g., #1a1a2e or equivalent) with light-colored text (e.g., #e0e0e0 or equivalent) and appropriately styled UI elements.
5. WHILE light mode is active, THE App SHALL use a light background color (e.g., #ffffff or equivalent) with dark-colored text (e.g., #222222 or equivalent) and appropriately styled UI elements.
6. WHEN dark mode is active, THE App SHALL update the toggle control label to "Switch to light mode"; WHEN light mode is active, THE App SHALL update the toggle control label to "Switch to dark mode".

---

### Requirement 9: Persist Data Across Sessions

**User Story:** As a user, I want my transactions, custom categories, sort preference, and theme choice to be saved, so that my data is not lost when I close or refresh the browser.

#### Acceptance Criteria

1. WHEN the user adds a transaction, THE App SHALL immediately write the updated transaction list to Local_Storage. WHEN the user deletes a transaction, THE App SHALL immediately write the updated transaction list to Local_Storage. WHEN the user adds a custom category, THE App SHALL immediately write the updated category list to Local_Storage. WHEN the user changes the sort order, THE App SHALL immediately write the new Sort_Order to Local_Storage. WHEN the user changes the theme, THE App SHALL immediately write the new Theme to Local_Storage.
2. WHEN the page loads, THE App SHALL read all persisted data from Local_Storage and restore the Transaction_List, Balance_Display, Pie_Chart, category dropdown, Sort_Order, and Theme to their last saved state.
3. IF Local_Storage contains no data for a given key, or contains a value that cannot be parsed as the expected data type, THEN THE App SHALL initialize that key's corresponding UI state with its default value: empty Transaction_List, default categories (Food, Transport, Fun), Sort_Order of "Amount (ascending)", and light Theme.

---

### Requirement 10: Browser Compatibility and File Structure

**User Story:** As a developer, I want the app to work across modern browsers with a clean file structure, so that it is easy to maintain and deploy.

#### Acceptance Criteria

1. THE App SHALL function correctly in the current stable versions of Chrome, Firefox, Edge, and Safari, meaning all features are operable, the UI renders as specified in all other requirements, and no uncaught JavaScript errors are thrown during normal use.
2. THE App SHALL consist of a single HTML file at the project root, exactly one CSS file located in a `css/` directory, and exactly one JavaScript file located in a `js/` directory.
3. THE App SHALL load and render fully — defined as the Input_Form, Transaction_List, Balance_Display, and Pie_Chart all being visible and interactive — within 2 seconds on a connection with at least 25 Mbps download speed, excluding the time to load external CDN resources.
4. WHEN the user interacts with the Input_Form, Transaction_List, sort control, or theme toggle, THE App SHALL reflect the change in the UI within 100 milliseconds.
