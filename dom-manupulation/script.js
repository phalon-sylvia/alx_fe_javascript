let quotes = [
  { text: "The best way to predict the future is to create it.", category: "Motivation" },
  { text: "Talk is cheap. Show me the code.", category: "Programming" },
  { text: "Success is not final, failure is not fatal.", category: "Life" }
];
function showRandomQuote() {
  const randomIndex = Math.floor(Math.random() * quotes.length);
  const quote = quotes[randomIndex];

  const quoteDisplay = document.getElementById("quoteDisplay");
  quoteDisplay.textContent = `"${quote.text}" — (${quote.category})`;
}
document.getElementById("newQuote").addEventListener("click", showRandomQuote);
function addQuote() {
  const textInput = document.getElementById("newQuoteText");
  const categoryInput = document.getElementById("newQuoteCategory");

  if (textInput.value === "" || categoryInput.value === "") {
    alert("Please fill in both fields");
    return;
  }

  quotes.push({
    text: textInput.value,
    category: categoryInput.value
  });

  textInput.value = "";
  categoryInput.value = "";

  alert("Quote added successfully!");
}
