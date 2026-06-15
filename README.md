# DataFlow — Transaction Validation Platform

<div align="center">

![DataFlow Banner](https://img.shields.io/badge/DataFlow-Transaction%20Validation%20Engine-6366f1?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNOSAxMkwxMSAxNEwxNSAxMCIgc3Ryb2tlPSJ3aGl0ZSIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L3N2Zz4=)

[![Live Demo](https://img.shields.io/badge/🚀%20Live%20Demo-Click%20Here-22c55e?style=for-the-badge)](https://your-netlify-url.netlify.app)
[![GitHub Pages](https://img.shields.io/badge/GitHub-Pages-181717?style=for-the-badge&logo=github)](https://amankr200.github.io/DataFlow---Transaction-Validation-Engine/)
[![Made With](https://img.shields.io/badge/Made%20With-HTML%20%7C%20CSS%20%7C%20JS-f59e0b?style=for-the-badge)]()
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-8b5cf6?style=for-the-badge)]()

**Built for Xeno Implementation Internship 2026 — Part 4: AI Empowerment**

</div>

---

## 📌 What is DataFlow?

**DataFlow** is a fully client-side web platform for **transaction data validation and processing**. Upload any CSV containing order, product, and payment data — the engine validates every row against configurable rules, generates a clean output file, and auto-splits large datasets into manageable chunks.

> 🔒 **100% private** — your data never leaves your browser. No server, no backend, no uploads.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📤 **CSV Upload** | Drag & drop or browse — any transaction CSV accepted |
| 🗺️ **Smart Column Mapping** | Auto-detects phone, date, email, order ID, amount & country columns |
| 📞 **Phone Validation** | Country-specific digit rules (India: 10, Singapore: 8, UAE: 9, etc.) — fully configurable |
| 📅 **Multi-Format Date Validation** | Supports `DD-MM-YYYY`, `YYYY-MM-DD`, `MM/DD/YYYY`, `DD/MM/YYYY` and more |
| 📧 **Email Validation** | Standard RFC format check for all email fields |
| 💰 **Amount Integrity** | Flags negative values and non-numeric amounts |
| 🔁 **Duplicate Detection** | Catches repeated Order IDs across the entire dataset |
| 🌍 **Add Custom Countries** | Modal to add any country's phone digit rule on the fly |
| 📊 **Visual Report** | Data quality score ring, error breakdown chart, filterable preview table |
| ✂️ **Auto-Chunking** | Large files automatically split into chunks (configurable: 100–10,000 rows) |
| 💾 **3 Download Modes** | Valid rows only · Invalid rows with error annotations · All rows annotated |
| 📋 **Sample CSV** | Built-in sample file with intentional errors to demo all validation types |

---

## 🎬 Demo

### Upload → Configure → Validate → Download

```
1. Upload your CSV (drag & drop or click)
        ↓
2. Auto-detects your columns — adjust country phone rules
        ↓
3. Click "Run Validation" — animated processing
        ↓
4. View report: quality score, error breakdown, row-by-row status
        ↓
5. Download: valid rows, invalid rows (with errors), or all annotated
```

---

## 🌍 Phone Validation — Country Rules

Configurable per country code in the UI:

| Country | Code | Required Digits |
|---------|------|----------------|
| 🇮🇳 India | IN | 10 |
| 🇸🇬 Singapore | SG | 8 |
| 🇺🇸 USA | US | 10 |
| 🇬🇧 United Kingdom | GB | 10 |
| 🇦🇺 Australia | AU | 9 |
| 🇦🇪 UAE | AE | 9 |
| 🌍 Custom | ANY | You set it |

---

## 📅 Accepted Date Formats

Check/uncheck in the UI — any enabled format is valid:

- `DD-MM-YYYY` → `16-04-2025`
- `YYYY-MM-DD` → `2025-04-16`
- `MM/DD/YYYY` → `04/16/2025`
- `DD/MM/YYYY` → `16/04/2025`
- `YYYY/MM/DD` → `2025/04/16`
- `DD MMM YYYY` → `16 Apr 2025`

---

## 🛠️ Tech Stack

```
├── index.html        → Structure & UI (semantic HTML5)
├── style.css         → Dark theme, glassmorphism, animations (Vanilla CSS)
├── app.js            → Validation engine (Vanilla JavaScript)
└── sample_transactions.csv  → Sample data for demo
```

| Technology | Usage |
|-----------|-------|
| **HTML5** | Semantic structure, drag-and-drop API |
| **Vanilla CSS** | Dark theme, gradient animations, glassmorphism, responsive grid |
| **Vanilla JavaScript** | CSV parsing, validation engine, Blob API downloads |
| **FileReader API** | Client-side file reading — no upload to server |
| **Blob API** | In-browser CSV generation and chunked download |
| **Zero npm / Zero frameworks** | No build step, no dependencies — just open and use |

---

## 🚀 Run Locally

**Option 1 — Just open the file (works for most features):**
```
Double-click index.html in File Explorer
```

**Option 2 — Python local server (full feature support):**
```bash
python -m http.server 8765
# Then open: http://localhost:8765
```

**Option 3 — VS Code Live Server:**
```
Right-click index.html → "Open with Live Server"
```

---

## 📂 Sample CSV Format

The included `sample_transactions.csv` demonstrates all validation types:

```csv
order_id,customer_name,email,phone,country_code,order_date,amount,product_name,payment_mode
ORD001,Aarav Sharma,aarav@gmail.com,9876543210,IN,16-04-2025,1200.00,Bluetooth Speaker,UPI
ORD002,Sarah Chen,sarah.c@yahoo.com,87654321,SG,2025-04-15,350.50,Laptop Stand,Credit Card
ORD004,Priya Patel,priya@example.com,123,IN,16-04-2025,599.00,Keyboard,Debit Card  ← bad phone
ORD005,Wei Liu,wliu@corp.cn,13900139000,CN,25-13-2025,-50.00,Mouse,Cash           ← bad date + amount
ORD001,Duplicate,...                                                                ← duplicate ID
```

---

## ⚖️ Tradeoffs & Design Decisions

### ✅ What I chose to build
- **Fully client-side architecture** — zero backend, instant deploy on any static host, complete data privacy
- **Configurable rules** — country phone rules and date formats are editable at runtime via the UI, not hardcoded
- **Auto-chunking** — large files split into multiple downloadable CSVs without any server memory limits
- **Rich UI** — validation results with visual quality score, error breakdown bars, and filterable preview table

### ⚠️ What I deliberately left out
- **Server-side streaming** for files with 1M+ rows (would require Node.js/Python backend)
- **Persistent storage / database integration** (out of scope for a validation tool)
- **Real-time API lookup** for phone number verification (requires paid APIs like Twilio Lookup)
- **OCR / non-CSV formats** like Excel or PDF parsing

---

## 📁 Project Structure

```
part4-app/
├── index.html                  # Main app shell
├── style.css                   # Complete stylesheet (~600 lines)
├── app.js                      # Validation engine (~800 lines)
├── sample_transactions.csv     # Sample data with intentional errors
└── README.md                   # This file
```

---

## 👤 Author

**Aman Kumar**  
Implementation Internship — Xeno, June 2026  
📧 kraman102003@gmail.com

---

<div align="center">

Built with 💜 using pure HTML, CSS & JavaScript · No frameworks · No dependencies

</div>
