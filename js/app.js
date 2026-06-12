// === Storage Module ===
// Responsible for all localStorage reads and writes.
// Every function wraps operations in try/catch and falls back to safe defaults.

/**
 * Reads and parses the transaction list from localStorage.
 * @returns {Array} Parsed Transaction[] on success, or [] on any error.
 */
function loadTransactions() {
  try {
    const raw = localStorage.getItem('ebv_transactions');
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    // Guard: ensure the parsed value is actually an array
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch (e) {
    return [];
  }
}

/**
 * Serializes and writes the transaction list to localStorage.
 * @param {Array} list - The Transaction[] to persist.
 * @returns {boolean} true on success, false on any error.
 */
function saveTransactions(list) {
  try {
    localStorage.setItem('ebv_transactions', JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Reads and parses the category list from localStorage.
 * @returns {string[]} Parsed string[] on success, or ["Food","Transport","Fun"] on any error.
 */
function loadCategories() {
  try {
    const raw = localStorage.getItem('ebv_categories');
    if (raw === null) return ['Food', 'Transport', 'Fun'];
    const parsed = JSON.parse(raw);
    // Guard: ensure the parsed value is actually an array
    if (!Array.isArray(parsed)) return ['Food', 'Transport', 'Fun'];
    return parsed;
  } catch (e) {
    return ['Food', 'Transport', 'Fun'];
  }
}

/**
 * Serializes and writes the category list to localStorage.
 * @param {string[]} list - The categories array to persist.
 * @returns {boolean} true on success, false on any error.
 */
function saveCategories(list) {
  try {
    localStorage.setItem('ebv_categories', JSON.stringify(list));
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * Reads the sort order preference from localStorage.
 * @returns {string} The stored SortOrder ("amount-asc" | "category-az"), or "amount-asc" on any error.
 */
function loadSortOrder() {
  try {
    const raw = localStorage.getItem('ebv_sort');
    if (raw === null) return 'amount-asc';
    // Guard: only accept known valid sort order values
    if (raw === 'amount-asc' || raw === 'category-az') return raw;
    return 'amount-asc';
  } catch (e) {
    return 'amount-asc';
  }
}

/**
 * Writes the sort order preference to localStorage.
 * @param {string} order - The SortOrder value to persist ("amount-asc" | "category-az").
 */
function saveSortOrder(order) {
  try {
    localStorage.setItem('ebv_sort', order);
  } catch (e) {
    // Silently suppress — sort order is a non-critical preference
  }
}

/**
 * Reads the theme preference from localStorage.
 * @returns {string} The stored Theme ("light" | "dark"), or "light" on any error.
 */
function loadTheme() {
  try {
    const raw = localStorage.getItem('ebv_theme');
    if (raw === null) return 'light';
    // Guard: only accept known valid theme values
    if (raw === 'light' || raw === 'dark') return raw;
    return 'light';
  } catch (e) {
    return 'light';
  }
}

/**
 * Writes the theme preference to localStorage.
 * @param {string} theme - The Theme value to persist ("light" | "dark").
 */
function saveTheme(theme) {
  try {
    localStorage.setItem('ebv_theme', theme);
  } catch (e) {
    // Silently suppress — theme is a non-critical preference
  }
}

// === End Storage Module ===

// === Validation Module ===
// Pure functions with no side effects; return { valid, errors } result objects.

/**
 * Validates the three fields of the add-transaction form.
 *
 * Rules (in priority order per field):
 *   name     – must be non-empty / non-whitespace-only
 *   amount   – empty string → "Amount is required"
 *              zero, negative, or non-numeric → "Amount must be a positive number"
 *   category – must be truthy and not the placeholder value ""
 *
 * @param {string} name     - Raw value from the item-name input.
 * @param {string} amount   - Raw value from the amount input (string before parsing).
 * @param {string} category - Raw value from the category dropdown.
 * @returns {{ valid: boolean, errors: { name?: string, amount?: string, category?: string } }}
 */
function validateTransaction(name, amount, category) {
  const errors = {};

  // --- name validation ---
  if (typeof name !== 'string' || name.trim() === '') {
    errors.name = 'Item name is required';
  }

  // --- amount validation ---
  // Empty string takes priority over "must be positive" check
  if (amount === '' || amount === null || amount === undefined) {
    errors.amount = 'Amount is required';
  } else {
    const parsed = Number(amount);
    // Non-numeric (NaN), zero, or negative all fail the "positive number" rule
    if (isNaN(parsed) || parsed <= 0) {
      errors.amount = 'Amount must be a positive number';
    }
  }

  // --- category validation ---
  if (!category || category.trim() === '') {
    errors.category = 'Category is required';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Validates a custom category name before adding it to the list.
 *
 * Rules (evaluated in order):
 *   1. Trimmed name must not be empty / whitespace-only.
 *   2. Trimmed name must be 50 characters or fewer.
 *   3. Trimmed name must not case-insensitively match any entry in `existing`.
 *
 * @param {string}   name     - Raw value from the custom category input.
 * @param {string[]} existing - The current list of category names (default + custom).
 * @returns {{ valid: boolean, errors: { name?: string } }}
 */
function validateCategory(name, existing) {
  const trimmed = typeof name === 'string' ? name.trim() : '';

  // Rule 1: empty or whitespace-only
  if (trimmed === '') {
    return { valid: false, errors: { name: 'Category name cannot be empty' } };
  }

  // Rule 2: exceeds 50 characters
  if (trimmed.length > 50) {
    return { valid: false, errors: { name: 'Category name must be 50 characters or fewer' } };
  }

  // Rule 3: case-insensitive duplicate check
  const lower = trimmed.toLowerCase();
  const isDuplicate = Array.isArray(existing) &&
    existing.some(cat => typeof cat === 'string' && cat.toLowerCase() === lower);
  if (isDuplicate) {
    return { valid: false, errors: { name: 'Category already exists' } };
  }

  return { valid: true, errors: {} };
}

// === End Validation Module ===

// === Sort Module ===
// Pure functions that return new sorted arrays without mutating the input.

/**
 * Returns a new sorted copy of the transaction list according to the given order.
 *
 * Sort keys:
 *   "amount-asc"  – primary: amount ASC (numeric); secondary: name ASC (locale)
 *   "category-az" – primary: category ASC (locale);  secondary: name ASC (locale)
 *
 * The input array is never mutated.
 *
 * @param {Array}  list  - The Transaction[] to sort.
 * @param {string} order - The SortOrder ("amount-asc" | "category-az").
 * @returns {Array} A new sorted Transaction[].
 */
function sortTransactions(list, order) {
  // Copy first — never mutate the caller's array
  const copy = list.slice();

  if (order === 'amount-asc') {
    copy.sort(function (a, b) {
      // Primary: amount ascending (numeric comparison)
      if (a.amount !== b.amount) {
        return a.amount - b.amount;
      }
      // Secondary: name ascending (locale-aware string comparison)
      return a.name.localeCompare(b.name);
    });
  } else if (order === 'category-az') {
    copy.sort(function (a, b) {
      // Primary: category ascending (locale-aware string comparison)
      const catCmp = a.category.localeCompare(b.category);
      if (catCmp !== 0) {
        return catCmp;
      }
      // Secondary: name ascending (locale-aware string comparison)
      return a.name.localeCompare(b.name);
    });
  }

  return copy;
}

// === End Sort Module ===

// === Render Module ===
// Functions that write directly to the DOM; called after every state change.

/**
 * Calculates the sum of all transaction amounts and displays it in the
 * Balance_Display element formatted as "$X.XX" with exactly two decimal places.
 * Displays "$0.00" when the transactions list is empty or not provided.
 *
 * @param {Array} transactions - The Transaction[] to sum.
 */
function renderBalance(transactions) {
  const el = document.getElementById('balance-display');
  if (!el) return;

  // Guard: treat non-array or empty array as zero balance
  if (!Array.isArray(transactions) || transactions.length === 0) {
    el.textContent = '$0.00';
    return;
  }

  // Sum all amounts, treating any non-numeric entry as 0
  const total = transactions.reduce(function (sum, tx) {
    const amt = typeof tx.amount === 'number' && !isNaN(tx.amount) ? tx.amount : 0;
    return sum + amt;
  }, 0);

  // Format to exactly two decimal places and prefix with "$"
  el.textContent = '$' + total.toFixed(2);
}

/**
 * Rebuilds the category <select> options from the given categories array.
 * Always preserves a disabled placeholder as the first option, then appends
 * one <option> per category name.
 *
 * Satisfies Requirements 1.1 (category dropdown in the Input_Form),
 * 6.2 (newly added categories appear in the dropdown), and
 * 6.7 (custom categories from localStorage are included on page load).
 *
 * @param {string[]} categories - The full list of category names (default + custom).
 */
function renderCategoryDropdown(categories) {
  const select = document.getElementById('category');
  if (!select) return;

  // Clear all existing options
  select.innerHTML = '';

  // Re-add the placeholder option as the first (disabled, selected) entry
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.textContent = '-- Select a category --';
  select.appendChild(placeholder);

  // Append one <option> per category in the array
  if (Array.isArray(categories)) {
    categories.forEach(function (cat) {
      const option = document.createElement('option');
      option.value = cat;
      option.textContent = cat;
      select.appendChild(option);
    });
  }
}

/**
 * Clears and re-builds the transaction list in the DOM.
 *
 * Steps:
 *   1. Sort the transactions using sortTransactions().
 *   2. Clear all child content from #transaction-list.
 *   3. If the sorted list is empty, show the #empty-state paragraph.
 *   4. Otherwise, build one row per transaction containing:
 *        - item name
 *        - amount formatted as "$X.XX"
 *        - category
 *        - delete button with aria-label="Delete transaction" and data-id set to the transaction id
 *
 * Satisfies Requirements 2.1, 2.3, 2.5, 3.1, 7.2.
 *
 * @param {Array}  transactions - The Transaction[] to render.
 * @param {string} sortOrder    - The SortOrder ("amount-asc" | "category-az").
 */
function renderTransactionList(transactions, sortOrder) {
  const container = document.getElementById('transaction-list');
  if (!container) return;

  // Step 1: sort — never mutates the caller's array
  const sorted = sortTransactions(
    Array.isArray(transactions) ? transactions : [],
    sortOrder
  );

  // Step 2: clear existing content
  container.innerHTML = '';

  // Step 3: empty state
  if (sorted.length === 0) {
    const emptyState = document.createElement('p');
    emptyState.id = 'empty-state';
    emptyState.textContent = 'No transactions yet';
    container.appendChild(emptyState);
    return;
  }

  // Step 4: build one row per transaction
  sorted.forEach(function (tx) {
    const row = document.createElement('div');
    row.className = 'transaction-row';

    // Item name
    const nameSpan = document.createElement('span');
    nameSpan.className = 'tx-name';
    nameSpan.textContent = tx.name;

    // Amount formatted as $X.XX
    const amountSpan = document.createElement('span');
    amountSpan.className = 'tx-amount';
    const numericAmount = typeof tx.amount === 'number' && !isNaN(tx.amount) ? tx.amount : 0;
    amountSpan.textContent = '$' + numericAmount.toFixed(2);

    // Category
    const categorySpan = document.createElement('span');
    categorySpan.className = 'tx-category';
    categorySpan.textContent = tx.category;

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'delete-btn';
    deleteBtn.setAttribute('aria-label', 'Delete transaction');
    deleteBtn.setAttribute('data-id', tx.id);
    deleteBtn.textContent = 'Delete';

    row.appendChild(nameSpan);
    row.appendChild(amountSpan);
    row.appendChild(categorySpan);
    row.appendChild(deleteBtn);

    container.appendChild(row);
  });
}

// Module-level Chart.js instance reference — kept here so renderChart can
// destroy the previous instance before creating a new one (Req 5.2).
var _chartInstance = null;

// Palette of distinct colors assigned to categories in insertion order.
// If there are more categories than palette entries the colors wrap around.
var _chartColorPalette = [
  '#FF6384', // pink-red
  '#36A2EB', // blue
  '#FFCE56', // yellow
  '#4BC0C0', // teal
  '#9966FF', // purple
  '#FF9F40', // orange
  '#C9CBCF', // grey
  '#7BC8A4', // green
  '#E8855B', // salmon
  '#A78BFA', // lavender
];

/**
 * Renders (or re-renders) a pie chart showing spending distribution by category.
 *
 * Behaviour:
 *   - If a previous Chart.js instance exists it is destroyed first (Req 5.2).
 *   - When `transactions` is empty the canvas is hidden and the "No data to
 *     display" placeholder is shown (Req 5.4).
 *   - When transactions exist the canvas is shown, a new Chart.js pie chart is
 *     created with one segment per unique category (Req 5.1), and the built-in
 *     Chart.js legend is displayed (Req 5.3).
 *   - Each segment's arc angle is proportional to that category's share of the
 *     grand total (category total / grand total × 360°), which Chart.js
 *     handles automatically from the data values (Req 5.1).
 *
 * @param {Array} transactions - The Transaction[] to visualize.
 */
function renderChart(transactions) {
  var canvas = document.getElementById('pie-chart');
  var placeholder = document.getElementById('chart-placeholder');

  // Guard: if the canvas element is missing (e.g. Chart.js CDN failed to load
  // and the element was removed), bail out gracefully.
  if (!canvas) return;

  // --- Step 1: destroy any previous Chart.js instance ---
  if (_chartInstance !== null) {
    _chartInstance.destroy();
    _chartInstance = null;
  }

  // --- Step 2: handle the empty-data case (Req 5.4) ---
  var list = Array.isArray(transactions) ? transactions : [];

  if (list.length === 0) {
    canvas.style.display = 'none';
    if (placeholder) placeholder.style.display = '';
    return;
  }

  // --- Step 3: group by category and compute per-category totals (Req 5.1) ---
  var totals = {}; // { [category: string]: number }

  list.forEach(function (tx) {
    var cat = tx.category || 'Uncategorized';
    var amt = typeof tx.amount === 'number' && !isNaN(tx.amount) ? tx.amount : 0;
    if (totals[cat] === undefined) {
      totals[cat] = 0;
    }
    totals[cat] += amt;
  });

  var categories = Object.keys(totals);
  var values = categories.map(function (cat) { return totals[cat]; });
  var colors = categories.map(function (_, i) {
    return _chartColorPalette[i % _chartColorPalette.length];
  });

  // --- Step 4: show the canvas (Req 5.1, 5.3) ---
  canvas.style.display = '';
  if (placeholder) placeholder.style.display = 'none';

  // --- Step 5: create a new Chart.js pie chart (Req 5.1, 5.3) ---
  // Guard: if Chart global is unavailable (CDN load failure) show placeholder
  if (typeof Chart === 'undefined') {
    canvas.style.display = 'none';
    if (placeholder) placeholder.style.display = '';
    return;
  }

  _chartInstance = new Chart(canvas, {
    type: 'pie',
    data: {
      labels: categories,
      datasets: [{
        data: values,
        backgroundColor: colors,
        borderWidth: 1,
      }],
    },
    options: {
      responsive: true,
      plugins: {
        // Legend lists each category name with its color swatch (Req 5.3)
        legend: {
          display: true,
          position: 'bottom',
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              var label = context.label || '';
              var value = context.parsed || 0;
              var total = context.dataset.data.reduce(function (sum, v) { return sum + v; }, 0);
              var pct = total > 0 ? ((value / total) * 100).toFixed(1) : '0.0';
              return label + ': $' + value.toFixed(2) + ' (' + pct + '%)';
            },
          },
        },
      },
    },
  });
}

/**
 * Applies the given theme to the UI by toggling the `dark-mode` CSS class on
 * <body> and updating the theme toggle button's text and accessible label.
 *
 * Behaviour:
 *   - theme === "dark"  → adds    `dark-mode` class on <body>;
 *                         sets button text/aria-label to "Switch to light mode"
 *   - theme === "light" → removes `dark-mode` class from <body>;
 *                         sets button text/aria-label to "Switch to dark mode"
 *
 * Satisfies Requirements 8.2 (applied within 100 ms — synchronous DOM update)
 * and 8.6 (toggle label reflects current theme).
 *
 * @param {string} theme - The Theme value ("light" | "dark").
 */
function applyTheme(theme) {
  const btn = document.getElementById('theme-toggle');

  if (theme === 'dark') {
    document.body.classList.add('dark-mode');
    if (btn) {
      btn.textContent = 'Switch to light mode';
      btn.setAttribute('aria-label', 'Switch to light mode');
    }
  } else {
    document.body.classList.remove('dark-mode');
    if (btn) {
      btn.textContent = 'Switch to dark mode';
      btn.setAttribute('aria-label', 'Switch to dark mode');
    }
  }
}

// === End Render Module ===

// === Application State ===
// In-memory working copy of persisted data. Always kept in sync with localStorage.

var transactions = [];
var categories = [];
var sortOrder = 'amount-asc';

// === Event Handlers ===

/**
 * Handles the transaction form's "submit" event.
 *
 * Steps:
 *   1. Prevent the default browser form submission.
 *   2. Read the current field values from the DOM.
 *   3. Call validateTransaction(); on failure display inline errors and return early.
 *   4. On success: clear all inline errors, generate a unique id, append the new
 *      transaction to the in-memory array, persist via saveTransactions().
 *   5. If saveTransactions() returns false: display the storage error message and
 *      revert by removing the transaction from the in-memory array.
 *   6. If saveTransactions() returns true: re-render the list, balance, and chart;
 *      then reset the form fields.
 *
 * Satisfies Requirements 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.3, 4.2, 5.2.
 *
 * @param {Event} event - The DOM submit event.
 */
function handleAddTransaction(event) {
  event.preventDefault();

  // --- Step 1: Read field values ---
  var nameInput     = document.getElementById('item-name');
  var amountInput   = document.getElementById('amount');
  var categoryInput = document.getElementById('category');

  var nameValue     = nameInput     ? nameInput.value     : '';
  var amountValue   = amountInput   ? amountInput.value   : '';
  var categoryValue = categoryInput ? categoryInput.value : '';

  // --- Step 2: Validate ---
  var result = validateTransaction(nameValue, amountValue, categoryValue);

  // Helper: set or clear a single inline error span
  function setError(spanId, message) {
    var span = document.getElementById(spanId);
    if (span) {
      span.textContent = message || '';
    }
  }

  if (!result.valid) {
    // Display inline errors adjacent to each field (Req 1.4, 1.5, 1.6, 1.7)
    setError('name-error',     result.errors.name     || '');
    setError('amount-error',   result.errors.amount   || '');
    setError('category-error', result.errors.category || '');
    return;
  }

  // --- Step 3: Clear all inline errors on valid submission (Req 1.8) ---
  setError('name-error',     '');
  setError('amount-error',   '');
  setError('category-error', '');

  // --- Step 4: Build the new transaction object ---
  var newId;
  try {
    newId = crypto.randomUUID();
  } catch (e) {
    newId = Date.now().toString();
  }

  var newTransaction = {
    id:       newId,
    name:     nameValue.trim(),
    amount:   Number(amountValue),
    category: categoryValue,
  };

  // Append to in-memory array
  transactions.push(newTransaction);

  // --- Step 5: Persist to localStorage ---
  var saved = saveTransactions(transactions);

  if (!saved) {
    // Revert in-memory state (Req error-handling)
    transactions.pop();
    // Display persistent storage error message
    var nameSpan = document.getElementById('name-error');
    if (nameSpan) {
      nameSpan.textContent = 'Unable to save transaction. Please try again.';
    }
    return;
  }

  // --- Step 6: Re-render UI components (Req 1.2, 2.3, 4.2, 5.2) ---
  renderTransactionList(transactions, sortOrder);
  renderBalance(transactions);
  renderChart(transactions);

  // --- Step 7: Reset form fields (Req 1.3) ---
  if (nameInput)     nameInput.value     = '';
  if (amountInput)   amountInput.value   = '';
  if (categoryInput) categoryInput.value = '';
}

/**
 * Handles the "Delete" button clicks inside the transaction list via event
 * delegation on the #transaction-list container.
 *
 * Steps:
 *   1. Use event delegation: check if the clicked element (or closest ancestor)
 *      carries a `data-id` attribute (i.e. is a delete button).
 *   2. Extract the transaction id from `data-id`.
 *   3. Locate the transaction in the in-memory array.
 *   4. Store a backup, then remove the transaction from the array.
 *   5. Call saveTransactions():
 *        - On success (true):  re-render list, balance, and chart (Req 3.2–3.4).
 *        - On failure (false): restore the backup and display the error message
 *          "Unable to delete transaction. Please try again." in the UI (Req 3.5).
 *
 * Satisfies Requirements 3.2, 3.3, 3.4, 3.5.
 *
 * @param {Event} event - The DOM click event.
 */
function handleDeleteTransaction(event) {
  // Step 1: event delegation — only act when a delete button with data-id is clicked
  var btn = event.target.closest('[data-id]');
  if (!btn) return;

  // Step 2: extract transaction id from the button's data-id attribute
  var id = btn.getAttribute('data-id');
  var index = transactions.findIndex(function (tx) { return tx.id === id; });
  if (index === -1) return;

  // Step 3: backup the current array before mutating (Req 3.5 rollback)
  var backup = transactions.slice();

  // Step 4: remove from in-memory array
  transactions.splice(index, 1);

  // Step 5: persist to localStorage
  var saved = saveTransactions(transactions);
  var deleteError = document.getElementById('delete-error');

  if (!saved) {
    // Failure: restore in-memory array from backup (Req 3.5)
    transactions = backup;

    // Display error message in the UI — insert/update a dedicated error element
    // above the transaction list so the user sees it without a dialog box (Req 3.5).
    if (!deleteError) {
      deleteError = document.createElement('p');
      deleteError.id = 'delete-error';
      deleteError.className = 'error-message';
      deleteError.setAttribute('role', 'alert');
      var listSection = document.querySelector('section[aria-label="Transaction List"]');
      if (listSection) {
        listSection.insertBefore(deleteError, listSection.firstChild.nextSibling);
      }
    }
    deleteError.textContent = 'Unable to delete transaction. Please try again.';
    return;
  }

  // Clear any previously shown delete error on success
  if (deleteError) deleteError.textContent = '';

  // Success: re-render affected UI components (Req 3.2, 3.3, 3.4)
  renderTransactionList(transactions, sortOrder);
  renderBalance(transactions);
  renderChart(transactions);
}

/**
 * Handles the "Add Category" button click.
 *
 * @param {Event} _event - The DOM click event (unused).
 */
function handleAddCategory(_event) {
  var input = document.getElementById('custom-category');
  var errorSpan = document.getElementById('custom-category-error');
  var rawName = input ? input.value : '';

  var result = validateCategory(rawName, categories);

  if (!result.valid) {
    if (errorSpan) errorSpan.textContent = result.errors.name || '';
    return;
  }

  if (errorSpan) errorSpan.textContent = '';

  var trimmed = rawName.trim();
  categories.push(trimmed);

  var saved = saveCategories(categories);

  if (!saved) {
    categories.pop();
    if (errorSpan) errorSpan.textContent = 'Unable to save category. Please try again.';
    return;
  }

  renderCategoryDropdown(categories);
  if (input) input.value = '';
}

/**
 * Handles the sort control's "change" event.
 *
 * @param {Event} event - The DOM change event.
 */
function handleSortChange(event) {
  sortOrder = event.target.value;
  saveSortOrder(sortOrder);
  renderTransactionList(transactions, sortOrder);
}

/**
 * Handles the theme toggle button's "click" event.
 *
 * @param {Event} _event - The DOM click event (unused).
 */
function handleThemeToggle(_event) {
  var currentTheme = document.body.classList.contains('dark-mode') ? 'dark' : 'light';
  var newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  applyTheme(newTheme);
  saveTheme(newTheme);
}

// === Initialization ===

/**
 * Entry point — called once on DOMContentLoaded.
 *
 * 1. Loads all persisted state from localStorage.
 * 2. Applies the persisted theme.
 * 3. Renders the initial UI: category dropdown, transaction list, balance, chart.
 * 4. Wires up all event listeners.
 *
 * Satisfies Requirements 2.2, 7.6, 8.3, 9.2.
 */
function init() {
  // Load persisted state into module-level variables
  transactions = loadTransactions();
  categories   = loadCategories();
  sortOrder    = loadSortOrder();
  var theme    = loadTheme();

  // Apply theme immediately (Req 8.3)
  applyTheme(theme);

  // Sync the sort control dropdown to the persisted value (Req 7.6)
  var sortControl = document.getElementById('sort-control');
  if (sortControl) sortControl.value = sortOrder;

  // Initial renders
  renderCategoryDropdown(categories);
  renderTransactionList(transactions, sortOrder);
  renderBalance(transactions);
  renderChart(transactions);

  // Wire up event listeners
  var form = document.getElementById('transaction-form');
  if (form) form.addEventListener('submit', handleAddTransaction);

  var listContainer = document.getElementById('transaction-list');
  if (listContainer) listContainer.addEventListener('click', handleDeleteTransaction);

  var addCategoryBtn = document.getElementById('add-category-btn');
  if (addCategoryBtn) addCategoryBtn.addEventListener('click', handleAddCategory);

  if (sortControl) sortControl.addEventListener('change', handleSortChange);

  var themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.addEventListener('click', handleThemeToggle);
}

// Bootstrap the app after the DOM is fully parsed
document.addEventListener('DOMContentLoaded', init);
