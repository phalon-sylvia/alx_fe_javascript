//Quotes Array (global, top-level)
let quotes = [
  { text: "The best way to predict the future is to create it.", category: "Motivation" },
  { text: "Talk is cheap. Show me the code.", category: "Programming" },
  { text: "Success is not final, failure is not fatal.", category: "Life" }
];

// Load quotes from localStorage if available
function loadQuotes() {
  const storedQuotes = localStorage.getItem("quotes");
  if (storedQuotes) {
    quotes = JSON.parse(storedQuotes);
  }
}
loadQuotes();

// currently selected category (persisted)
let selectedCategory = localStorage.getItem('lastCategoryFilter') || 'all';

// Save quotes to localStorage
function saveQuotes() {
  localStorage.setItem("quotes", JSON.stringify(quotes));
}

// Populate categories dynamically in dropdown
function populateCategories() {
  const filter = document.getElementById("categoryFilter");
  const categories = [...new Set(quotes.map(q => q.category))];
  
  if (!filter) return;

  // preserve previously selected value (from `selectedCategory`, DOM, or localStorage)
  const prev = selectedCategory || filter.value || localStorage.getItem('lastCategoryFilter') || 'all';

  filter.innerHTML = '<option value="all">All Categories</option>';
  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    filter.appendChild(option);
  });

  // restore selection if it exists in options
  if ([...filter.options].some(o => o.value === prev)) {
    filter.value = prev;
  } else {
    filter.value = 'all';
  }
}

// Show a random quote
function showRandomQuote() {
  if (quotes.length === 0) {
    document.getElementById("quoteDisplay").textContent = "No quotes available.";
    return;
  }
  const randomIndex = Math.floor(Math.random() * quotes.length);
  const quote = quotes[randomIndex];
  document.getElementById("quoteDisplay").textContent = `"${quote.text}" — ${quote.category}`;
}

// Render quotes list (optionally filtered)
function displayQuotes(filterCategory = "all") {
  const list = document.getElementById("quotesList");
  if (!list) return;
  list.innerHTML = "";
  const filtered = filterCategory === "all" ? quotes : quotes.filter(q => q.category === filterCategory);
  if (filtered.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No quotes found.";
    list.appendChild(li);
    return;
  }
  filtered.forEach((q, idx) => {
    const li = document.createElement("li");
    li.className = "quote-item";
    li.innerHTML = `<span class="quote-text">"${q.text}"</span> <span class="quote-cat">— ${q.category}</span>`;
    const del = document.createElement("button");
    del.textContent = "Delete";
    del.className = "delete-quote";
    del.addEventListener("click", () => {
      const globalIndex = quotes.indexOf(q);
      if (globalIndex > -1) {
        deleteQuote(globalIndex);
      }
    });
    li.appendChild(del);
    list.appendChild(li);
  });
}

// Add a new quote from the form
function addQuote(e) {
  if (e) e.preventDefault();
  const textEl = document.getElementById("quoteText") || document.getElementById('newQuoteText');
  const catEl = document.getElementById("quoteCategory") || document.getElementById('newQuoteCategory');
  if (!textEl || !catEl) return;
  const text = textEl.value.trim();
  const category = catEl.value.trim() || "Uncategorized";
  if (text === "") return;
  quotes.push({ text, category });
  saveQuotes();
  populateCategories();
  // keep current filter selection if possible (use selectedCategory)
  const current = selectedCategory || 'all';
  displayQuotes(current);
  textEl.value = "";
  catEl.value = "";
}

// Delete by global index
function deleteQuote(index) {
  quotes.splice(index, 1);
  saveQuotes();
  populateCategories();
  displayQuotes(selectedCategory || 'all');
}

// Filter handler
function handleFilterChange() {
  const filter = document.getElementById("categoryFilter");
  if (!filter) return;
  selectedCategory = filter.value;
  localStorage.setItem('lastCategoryFilter', selectedCategory);
  displayQuotes(selectedCategory);
}

// Called by onchange attribute in HTML and programmatically to save/restore
function filterQuotes() {
  const filter = document.getElementById('categoryFilter');
  if (!filter) return;
  const val = filter.value;
  selectedCategory = val;
  localStorage.setItem('lastCategoryFilter', selectedCategory);
  displayQuotes(selectedCategory);
}

// Create Add Quote form if it's not present and wire it to addQuote
function createAddQuoteForm() {
  if (document.getElementById("addQuoteForm")) return;
  const form = document.createElement("form");
  form.id = "addQuoteForm";
  form.innerHTML = `
    <input id="quoteText" type="text" placeholder="Enter quote" required />
    <input id="quoteCategory" type="text" placeholder="Category" />
    <button type="submit">Add Quote</button>
  `;
  document.body.appendChild(form);
  form.addEventListener("submit", addQuote);
}

// Wire up event listeners (ensure DOM elements exist)
document.addEventListener("DOMContentLoaded", () => {
  // ensure add form exists
  createAddQuoteForm();

  const randomBtn = document.getElementById("randomBtn");
  if (randomBtn) randomBtn.addEventListener("click", showRandomQuote);

  // also listen for the "Show New Quote" button if present (support multiple possible ids)
  const showNewBtn = document.getElementById("newQuote") || document.getElementById("showNewQuote") || document.getElementById("randomBtn");
  if (showNewBtn) showNewBtn.addEventListener("click", showRandomQuote);

  const form = document.getElementById("addQuoteForm");
  if (form) form.addEventListener("submit", addQuote);

  const filter = document.getElementById("categoryFilter");
  if (filter) filter.addEventListener("change", handleFilterChange);

  // restore last selected filter from localStorage after categories populated
  populateCategories();
  const last = localStorage.getItem('lastCategoryFilter') || 'all';
  // set selectedCategory from storage (or existing variable)
  selectedCategory = selectedCategory || last;
  if (filter && [...filter.options].some(o => o.value === selectedCategory)) {
    filter.value = selectedCategory;
  }
  displayQuotes(selectedCategory || (filter ? filter.value : 'all'));

  // wire up sync UI
  const syncBtn = document.getElementById('syncNow');
  if (syncBtn) syncBtn.addEventListener('click', () => syncQuotes());
  const pushBtn = document.getElementById('pushNow');
  if (pushBtn) pushBtn.addEventListener('click', () => postQuotesToServer().catch(()=>{}));

  // start periodic sync (every 60s)
  startAutoSync();
});

// ---------------------- Server Sync & Conflict Resolution ----------------------
const SERVER_URL = 'https://jsonplaceholder.typicode.com/posts?_limit=5';
let pendingServerData = null;

function mapServerPostsToQuotes(posts) {
  return posts.map(p => ({ text: p.title || p.body || `Quote #${p.id}`, category: 'Server' }));
}

// fetch helper that returns mapped quotes from server
async function fetchQuotesFromServer(url = SERVER_URL) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Network response not ok');
  const data = await res.json();
  return mapServerPostsToQuotes(data);
}

// Post local quotes to server (mock API). Returns server response JSON.
async function postQuotesToServer(url = 'https://jsonplaceholder.typicode.com/posts') {
  const status = document.getElementById('syncStatus');
  try {
    if (status) status.textContent = 'Pushing changes...';
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quotes })
    });
    if (!res.ok) throw new Error('Post failed');
    const data = await res.json();
    if (status) status.textContent = 'Push successful (id: ' + (data.id || '-') + ')';
    return data;
  } catch (err) {
    if (status) status.textContent = 'Push failed: ' + err.message;
    throw err;
  }
}

async function syncWithServer(manual = false) {
  const status = document.getElementById('syncStatus');
  try {
    if (status) status.textContent = manual ? 'Syncing...' : 'Auto-syncing...';
    const serverQuotes = await fetchQuotesFromServer();

    // simple conflict detection: compare stringified arrays
    const localSerialized = JSON.stringify(quotes);
    const serverSerialized = JSON.stringify(serverQuotes);
    if (localSerialized !== serverSerialized) {
      // server data differs — request user's choice, server takes precedence by default
      pendingServerData = serverQuotes;
      if (status) {
        status.innerHTML = `Server updates available. <button id="acceptServer">Accept Server</button> <button id="keepLocal">Keep Local</button>`;
        document.getElementById('acceptServer').addEventListener('click', () => {
          quotes = pendingServerData;
          pendingServerData = null;
          saveQuotes();
          populateCategories();
          const cur = document.getElementById('categoryFilter')?.value || localStorage.getItem('lastCategoryFilter') || 'all';
          displayQuotes(cur);
          if (status) status.textContent = 'Server changes applied.';
        });
        document.getElementById('keepLocal').addEventListener('click', () => {
          pendingServerData = null;
          if (status) status.textContent = 'Kept local changes.';
        });
      }
    } else {
      if (status) status.textContent = manual ? 'Already up-to-date.' : '';
    }
  } catch (err) {
    if (status) status.textContent = 'Sync failed: ' + err.message;
  }
}

function startAutoSync() {
  // initial sync (non-manual)
  syncWithServer(false);
  // periodic
  setInterval(() => syncWithServer(false), 60000);
}

// High-level sync: push local changes then pull server updates.
async function syncQuotes() {
  const status = document.getElementById('syncStatus');
  try {
    if (status) status.textContent = 'Syncing: pushing local changes...';
    await postQuotesToServer().catch(err => { throw err; });
    if (status) status.textContent = 'Fetching updates from server...';
    await syncWithServer(true);
    if (status) status.textContent = 'Quotes synced with server!';
    try { alert('Quotes synced with server!'); } catch(e) { /* ignore */ }
  } catch (err) {
    if (status) status.textContent = 'Sync failed: ' + err.message;
    throw err;
  }
}

// expose for manual invocation in console/tests
window.syncQuotes = syncQuotes;
