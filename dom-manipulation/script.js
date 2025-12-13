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

// Save quotes to localStorage
function saveQuotes() {
  localStorage.setItem("quotes", JSON.stringify(quotes));
}

// Populate categories dynamically in dropdown
function populateCategories() {
  const filter = document.getElementById("categoryFilter");
  const categories = [...new Set(quotes.map(q => q.category))];
  
  filter.innerHTML = '<option value="all">All Categories</option>';
  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    filter.appendChild(option);
  });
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
  const textEl = document.getElementById("quoteText");
  const catEl = document.getElementById("quoteCategory");
  if (!textEl || !catEl) return;
  const text = textEl.value.trim();
  const category = catEl.value.trim() || "Uncategorized";
  if (text === "") return;
  quotes.push({ text, category });
  saveQuotes();
  populateCategories();
  displayQuotes(document.getElementById("categoryFilter")?.value || "all");
  textEl.value = "";
  catEl.value = "";
}

// Delete by global index
function deleteQuote(index) {
  quotes.splice(index, 1);
  saveQuotes();
  populateCategories();
  displayQuotes(document.getElementById("categoryFilter")?.value || "all");
}

// Filter handler
function handleFilterChange() {
  const filter = document.getElementById("categoryFilter");
  if (!filter) return;
  displayQuotes(filter.value);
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

  // Initialize UI
  populateCategories();
  displayQuotes();
});
