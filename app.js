/* ============================================================
   DataFlow — Transaction Validation Engine
   app.js — Client-side CSV parsing & validation
   Xeno Implementation Internship 2026
   ============================================================ */

'use strict';

// ─────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────
const state = {
  rawRows: [],           // parsed CSV rows as objects
  headers: [],           // CSV column headers
  validatedRows: [],     // rows with validation results
  validRows: [],
  invalidRows: [],
  chunkSize: 1000,
  columnMap: {           // user-defined column mapping
    phone: null,
    date: null,
    email: null,
    orderId: null,
    amount: null,
    country: null,
  },
  acceptedDateFormats: new Set(['DD-MM-YYYY','YYYY-MM-DD','MM/DD/YYYY','DD/MM/YYYY']),
  countryRules: {        // phone digit rules per country code
    IN: 10, SG: 8, US: 10, GB: 10, AU: 9, AE: 9,
  },
};

// ─────────────────────────────────────────────
// DOM REFERENCES
// ─────────────────────────────────────────────
const $ = id => document.getElementById(id);

// ─────────────────────────────────────────────
// SAMPLE CSV — for users without their own file
// ─────────────────────────────────────────────
const SAMPLE_CSV = `order_id,customer_name,email,phone,country_code,order_date,amount,product_name,payment_mode
ORD001,Aarav Sharma,aarav@gmail.com,9876543210,IN,16-04-2025,1200.00,Bluetooth Speaker,UPI
ORD002,Sarah Chen,sarah.c@yahoo.com,87654321,SG,2025-04-15,350.50,Laptop Stand,Credit Card
ORD003,John Smith,jsmith@hotmail.com,5551234567,US,04/10/2025,89.99,USB Hub,PayPal
ORD004,Priya Patel,priya@example.com,123,IN,16-04-2025,599.00,Keyboard,Debit Card
ORD005,Wei Liu,wliu@corp.cn,13900139000,CN,25-13-2025,-50.00,Mouse,Cash
ORD006,Emma Wilson,emma.w@gmail.com,7912345678,GB,01/20/2025,450.00,Monitor Stand,Credit Card
ORD007,Ravi Kumar,,9988776655,IN,2025-03-30,800.00,Headphones,UPI
ORD008,Fatima Al-Rashid,fatima@uae.ae,501234567,AE,30-03-2025,2200.00,Smart Watch,Credit Card
ORD009,Carlos Mendez,carlos@gmail.com,412345678,AU,29-03-2025,175.00,Phone Case,PayPal
ORD010,Neha Gupta,neha.g@gmail.com,9123456789,IN,28-03-2025,999.00,Earbuds,UPI
ORD001,Duplicate Order,dup@test.com,9000000000,IN,27-03-2025,100.00,Cable,Cash
ORD011,No Phone,,IN,26-03-2025,250.00,Charger,Credit Card
ORD012,Tanaka Hiroshi,tanaka@jp.com,0312345678,JP,25-03-2025,3200.00,Camera,Bank Transfer
ORD013,Alice Brown,alice@gmail.com,8800001122,IN,2025-03-24,650.00,Tripod,UPI
ORD014,Bob Test,bob@,9900001111,IN,not-a-date,750.00,Gimbal,Cash`;

// ─────────────────────────────────────────────
// CSV PARSER — handles quoted fields & commas
// ─────────────────────────────────────────────
function parseCSV(text) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const rows = [];

  function parseLine(line) {
    const fields = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i+1] === '"') { current += '"'; i++; }
        else { inQuotes = !inQuotes; }
      } else if (ch === ',' && !inQuotes) {
        fields.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    fields.push(current.trim());
    return fields;
  }

  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = parseLine(lines[0]);

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const fields = parseLine(line);
    if (fields.every(f => f === '')) continue; // skip blank rows
    const row = {};
    headers.forEach((h, idx) => { row[h] = fields[idx] ?? ''; });
    rows.push(row);
  }
  return { headers, rows };
}

// ─────────────────────────────────────────────
// VALIDATION HELPERS
// ─────────────────────────────────────────────

/** Check if a phone number has correct digit count for a country */
function validatePhone(rawPhone, countryCode) {
  if (!rawPhone || rawPhone.trim() === '') return { valid: false, error: 'Phone number is missing' };
  const digits = rawPhone.replace(/[\s\-\+\(\)\.]/g, '');
  if (!/^\d+$/.test(digits)) return { valid: false, error: `Phone "${rawPhone}" contains non-digit characters` };
  const countryUpper = (countryCode || '').trim().toUpperCase();
  const expectedLen = state.countryRules[countryUpper];
  if (expectedLen === undefined) {
    // No rule for this country — just check it's not empty
    return digits.length >= 7
      ? { valid: true }
      : { valid: false, error: `Phone too short for unknown country "${countryCode}"` };
  }
  if (digits.length !== expectedLen) {
    return {
      valid: false,
      error: `Phone "${rawPhone}" has ${digits.length} digits (${countryUpper} requires ${expectedLen})`
    };
  }
  return { valid: true };
}

/** Check if a date string matches any accepted format */
function validateDate(rawDate) {
  if (!rawDate || rawDate.trim() === '') return { valid: false, error: 'Date is missing' };
  const val = rawDate.trim();
  const formats = state.acceptedDateFormats;

  const re = {
    'DD-MM-YYYY': /^(\d{2})-(\d{2})-(\d{4})$/,
    'YYYY-MM-DD': /^(\d{4})-(\d{2})-(\d{2})$/,
    'MM/DD/YYYY': /^(\d{2})\/(\d{2})\/(\d{4})$/,
    'DD/MM/YYYY': /^(\d{2})\/(\d{2})\/(\d{4})$/,
    'YYYY/MM/DD': /^(\d{4})\/(\d{2})\/(\d{2})$/,
    'DD MMM YYYY': /^(\d{2}) ([A-Za-z]{3}) (\d{4})$/,
  };

  for (const [fmt, regex] of Object.entries(re)) {
    if (!formats.has(fmt)) continue;
    const m = val.match(regex);
    if (!m) continue;

    let day, month, year;
    if (fmt === 'DD-MM-YYYY' || fmt === 'DD/MM/YYYY') { day = +m[1]; month = +m[2]; year = +m[3]; }
    else if (fmt === 'YYYY-MM-DD' || fmt === 'YYYY/MM/DD') { year = +m[1]; month = +m[2]; day = +m[3]; }
    else if (fmt === 'MM/DD/YYYY') { month = +m[1]; day = +m[2]; year = +m[3]; }
    else if (fmt === 'DD MMM YYYY') {
      const months = { Jan:1,Feb:2,Mar:3,Apr:4,May:5,Jun:6,Jul:7,Aug:8,Sep:9,Oct:10,Nov:11,Dec:12 };
      day = +m[1]; month = months[m[2]] || 0; year = +m[3];
    }

    if (month < 1 || month > 12) continue;
    if (day < 1 || day > 31)     continue;
    if (year < 1900 || year > 2100) continue;

    // Extra check: days in month
    const maxDays = new Date(year, month, 0).getDate();
    if (day > maxDays) return { valid: false, error: `Date "${rawDate}" has invalid day ${day} for month ${month}` };

    return { valid: true };
  }
  return { valid: false, error: `Date "${rawDate}" doesn't match any accepted format` };
}

/** Basic email format check */
function validateEmail(rawEmail) {
  if (!rawEmail || rawEmail.trim() === '') return { valid: false, error: 'Email is missing' };
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(rawEmail.trim())) return { valid: false, error: `Email "${rawEmail}" is invalid` };
  return { valid: true };
}

/** Check amount is a positive number */
function validateAmount(rawAmount) {
  if (!rawAmount && rawAmount !== 0) return { valid: true }; // optional
  const val = parseFloat(rawAmount);
  if (isNaN(val)) return { valid: false, error: `Amount "${rawAmount}" is not a number` };
  if (val < 0)    return { valid: false, error: `Amount "${rawAmount}" is negative` };
  return { valid: true };
}

/** Check for empty / missing required fields */
function checkRequired(row, headers) {
  const errors = [];
  for (const h of headers) {
    const val = (row[h] || '').trim();
    // Mark totally empty rows' key fields
    if (h === state.columnMap.orderId && !val) errors.push(`Order ID is missing`);
  }
  return errors;
}

// ─────────────────────────────────────────────
// MAIN VALIDATION ENGINE
// ─────────────────────────────────────────────
function validateAllRows() {
  const seen = new Set(); // for duplicate order ID detection
  const errorCounts = {};
  const results = [];

  for (const row of state.rawRows) {
    const rowErrors = [];

    // 1. Phone validation
    const phoneCol   = state.columnMap.phone;
    const countryCol = state.columnMap.country;
    if (phoneCol) {
      const phone   = row[phoneCol] || '';
      const country = countryCol ? (row[countryCol] || '') : 'IN';
      const res = validatePhone(phone, country);
      if (!res.valid) rowErrors.push(res.error);
    }

    // 2. Date validation
    const dateCol = state.columnMap.date;
    if (dateCol) {
      const res = validateDate(row[dateCol] || '');
      if (!res.valid) rowErrors.push(res.error);
    }

    // 3. Email validation
    const emailCol = state.columnMap.email;
    if (emailCol) {
      const res = validateEmail(row[emailCol] || '');
      if (!res.valid) rowErrors.push(res.error);
    }

    // 4. Amount validation
    const amountCol = state.columnMap.amount;
    if (amountCol) {
      const res = validateAmount(row[amountCol]);
      if (!res.valid) rowErrors.push(res.error);
    }

    // 5. Duplicate order ID check
    const orderIdCol = state.columnMap.orderId;
    if (orderIdCol) {
      const oid = (row[orderIdCol] || '').trim();
      if (oid) {
        if (seen.has(oid)) rowErrors.push(`Duplicate Order ID "${oid}"`);
        else seen.add(oid);
      }
    }

    // 6. Required field check
    const reqErrors = checkRequired(row, state.headers);
    rowErrors.push(...reqErrors);

    // Tally error types for breakdown chart
    for (const e of rowErrors) {
      let key = 'Other';
      if (e.toLowerCase().includes('phone'))     key = 'Phone Invalid';
      else if (e.toLowerCase().includes('date')) key = 'Date Invalid';
      else if (e.toLowerCase().includes('email'))key = 'Email Invalid';
      else if (e.toLowerCase().includes('amount'))key = 'Amount Invalid';
      else if (e.toLowerCase().includes('duplicate'))key = 'Duplicate ID';
      else if (e.toLowerCase().includes('missing'))  key = 'Missing Field';
      errorCounts[key] = (errorCounts[key] || 0) + 1;
    }

    results.push({ ...row, __errors: rowErrors, __valid: rowErrors.length === 0 });
  }

  state.validatedRows = results;
  state.validRows     = results.filter(r => r.__valid);
  state.invalidRows   = results.filter(r => !r.__valid);
  return errorCounts;
}

// ─────────────────────────────────────────────
// UI — STEP MANAGEMENT
// ─────────────────────────────────────────────
function setStep(n) {
  ['upload-card','config-card','processing-card'].forEach((id, i) => {
    $(id).classList.toggle('hidden', i !== n - 1);
  });
  [1,2,3,4].forEach(i => {
    const el = $(`step-${i}-indicator`);
    el.classList.toggle('active', i === n);
    el.classList.toggle('done', i < n);
  });
}

// ─────────────────────────────────────────────
// UI — POPULATE COLUMN MAPPING SELECTS
// ─────────────────────────────────────────────
function populateMapping() {
  const grid = $('mapping-grid');
  grid.innerHTML = '';

  const fields = [
    { key: 'phone',   label: 'Phone Number Column' },
    { key: 'date',    label: 'Date Column' },
    { key: 'email',   label: 'Email Column' },
    { key: 'orderId', label: 'Order ID Column' },
    { key: 'amount',  label: 'Amount Column' },
    { key: 'country', label: 'Country Code Column' },
  ];

  for (const field of fields) {
    const row = document.createElement('div');
    row.className = 'mapping-row';

    const label = document.createElement('span');
    label.className = 'mapping-label';
    label.textContent = field.label;

    const select = document.createElement('select');
    select.className = 'mapping-select';
    select.dataset.field = field.key;

    const noneOpt = document.createElement('option');
    noneOpt.value = '';
    noneOpt.textContent = '— Not in file —';
    select.appendChild(noneOpt);

    for (const h of state.headers) {
      const opt = document.createElement('option');
      opt.value = h;
      opt.textContent = h;
      select.appendChild(opt);
    }

    // Auto-detect best match
    const autoMatch = autoDetect(field.key, state.headers);
    if (autoMatch) select.value = autoMatch;

    select.addEventListener('change', () => {
      state.columnMap[field.key] = select.value || null;
    });
    state.columnMap[field.key] = autoMatch || null;

    row.appendChild(label);
    row.appendChild(select);
    grid.appendChild(row);
  }
}

/** Auto-detect column names by common keywords */
function autoDetect(field, headers) {
  const patterns = {
    phone:   ['phone','mobile','contact','tel'],
    date:    ['date','signup','created','order_date','timestamp'],
    email:   ['email','mail'],
    orderId: ['order_id','orderid','id','transaction_id'],
    amount:  ['amount','price','total','value','cost'],
    country: ['country','country_code','nation'],
  };
  const kws = patterns[field] || [];
  for (const h of headers) {
    const lh = h.toLowerCase().replace(/[_\s-]/g,'');
    for (const kw of kws) {
      if (lh.includes(kw.replace('_',''))) return h;
    }
  }
  return null;
}

// ─────────────────────────────────────────────
// UI — RENDER RESULTS
// ─────────────────────────────────────────────
function renderResults(errorCounts) {
  const total   = state.validatedRows.length;
  const valid   = state.validRows.length;
  const invalid = state.invalidRows.length;
  const chunks  = Math.ceil(valid / state.chunkSize) || 1;

  $('sc-total').textContent   = total.toLocaleString();
  $('sc-valid').textContent   = valid.toLocaleString();
  $('sc-invalid').textContent = invalid.toLocaleString();
  $('sc-chunks').textContent  = chunks;

  $('dl-valid-count').textContent   = `${valid.toLocaleString()} rows`;
  $('dl-invalid-count').textContent = `${invalid.toLocaleString()} rows`;
  $('dl-all-count').textContent     = `${total.toLocaleString()} rows`;

  // Quality ring
  const pct = total > 0 ? Math.round((valid / total) * 100) : 0;
  $('quality-pct').textContent  = `${pct}%`;
  $('quality-grade').textContent = pct >= 95 ? 'Excellent' : pct >= 80 ? 'Good' : pct >= 60 ? 'Fair' : 'Poor';
  const dashOffset = 314 - (314 * pct / 100);
  $('quality-ring-fill').style.strokeDashoffset = dashOffset;
  // Color the ring
  const ringColor = pct >= 80 ? '#22c55e' : pct >= 60 ? '#facc15' : '#ef4444';
  $('quality-ring-fill').style.stroke = ringColor;

  // Error breakdown
  const eb = $('error-breakdown');
  eb.innerHTML = '';
  const maxErr = Math.max(1, ...Object.values(errorCounts));
  if (Object.keys(errorCounts).length === 0) {
    eb.innerHTML = '<p style="color:#4ade80;font-size:0.9rem;padding:8px">🎉 No errors found!</p>';
  } else {
    for (const [type, count] of Object.entries(errorCounts).sort((a,b) => b[1]-a[1])) {
      const row = document.createElement('div');
      row.className = 'error-row';
      row.innerHTML = `
        <span class="error-label">${type}</span>
        <div class="error-bar-wrap">
          <div class="error-bar" style="width:${(count/maxErr)*100}%"></div>
        </div>
        <span class="error-count">${count}</span>`;
      eb.appendChild(row);
    }
  }

  // Render table
  renderTable('all');

  $('results-area').classList.remove('hidden');
  document.getElementById('results-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ─────────────────────────────────────────────
// UI — DATA TABLE
// ─────────────────────────────────────────────
let currentFilter = 'all';

function renderTable(filter) {
  currentFilter = filter;
  const rows = filter === 'valid' ? state.validRows
             : filter === 'invalid' ? state.invalidRows
             : state.validatedRows;

  const preview = rows.slice(0, 50);

  // Build headers
  const thead = $('table-head');
  thead.innerHTML = '';
  const trh = document.createElement('tr');
  ['Status', ...state.headers, 'Errors'].forEach(h => {
    const th = document.createElement('th');
    th.textContent = h;
    trh.appendChild(th);
  });
  thead.appendChild(trh);

  // Build body
  const tbody = $('table-body');
  tbody.innerHTML = '';
  for (const row of preview) {
    const tr = document.createElement('tr');

    // Status cell
    const statusTd = document.createElement('td');
    statusTd.innerHTML = row.__valid
      ? `<span class="status-badge status-badge--valid">✓ Valid</span>`
      : `<span class="status-badge status-badge--invalid">✗ Invalid</span>`;
    tr.appendChild(statusTd);

    // Data cells
    for (const h of state.headers) {
      const td = document.createElement('td');
      td.textContent = row[h] || '';
      td.title = row[h] || '';
      tr.appendChild(td);
    }

    // Errors cell
    const errTd = document.createElement('td');
    errTd.className = 'errors-cell';
    errTd.textContent = row.__errors.join(' · ') || '';
    errTd.title = row.__errors.join('\n');
    tr.appendChild(errTd);

    tbody.appendChild(tr);
  }
}

// ─────────────────────────────────────────────
// CSV BUILDER — for download
// ─────────────────────────────────────────────
function rowsToCSV(rows, includeErrorCol) {
  const headers = includeErrorCol
    ? [...state.headers, '__validation_errors', '__status']
    : state.headers;

  const escape = v => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g,'""')}"` : s;
  };

  const lines = [headers.map(escape).join(',')];
  for (const row of rows) {
    const vals = state.headers.map(h => escape(row[h] ?? ''));
    if (includeErrorCol) {
      vals.push(escape(row.__errors.join('; ')));
      vals.push(escape(row.__valid ? 'VALID' : 'INVALID'));
    }
    lines.push(vals.join(','));
  }
  return lines.join('\r\n');
}

/** Download one or more chunks */
function downloadChunks(rows, baseFilename, includeErrors) {
  const size  = state.chunkSize;
  const total = Math.ceil(rows.length / size) || 1;

  for (let i = 0; i < total; i++) {
    const chunk = rows.slice(i * size, (i + 1) * size);
    const csv   = rowsToCSV(chunk, includeErrors);
    const blob  = new Blob([csv], { type: 'text/csv' });
    const url   = URL.createObjectURL(blob);
    const a     = document.createElement('a');
    const suffix = total > 1 ? `_part${i+1}of${total}` : '';
    a.href     = url;
    a.download = `${baseFilename}${suffix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

// ─────────────────────────────────────────────
// ANIMATED PROGRESS SIMULATION
// ─────────────────────────────────────────────
function simulateProgress(steps, doneCallback) {
  let i = 0;
  const msgs = [
    'Parsing file…',
    'Applying phone validation rules…',
    'Checking date formats…',
    'Validating emails…',
    'Checking data integrity…',
    'Detecting duplicates…',
    'Generating report…',
    'Preparing download files…',
  ];

  const tick = () => {
    if (i >= steps.length) { doneCallback(); return; }
    const pct = Math.round((i / steps.length) * 100);
    $('progress-bar').style.width = pct + '%';
    $('progress-pct').textContent = pct + '%';
    $('processing-status').textContent = msgs[i % msgs.length];
    i++;
    setTimeout(tick, steps[i - 1] || 200);
  };
  tick();
}

// ─────────────────────────────────────────────
// FILE HANDLING
// ─────────────────────────────────────────────
function handleFile(file) {
  if (!file) return;
  if (!file.name.toLowerCase().endsWith('.csv')) {
    alert('Please upload a CSV file (.csv)');
    return;
  }

  const reader = new FileReader();
  reader.onload = e => {
    const text = e.target.result;
    const { headers, rows } = parseCSV(text);

    if (headers.length === 0 || rows.length === 0) {
      alert('CSV appears empty or could not be parsed. Please check your file.');
      return;
    }

    state.headers = headers;
    state.rawRows = rows;

    $('file-name-display').textContent = file.name;
    $('file-info-display').textContent =
      `${rows.length.toLocaleString()} rows · ${(file.size / 1024).toFixed(1)} KB`;
    $('drop-zone-content').style.display = 'none';
    $('drop-zone-success').style.display = 'flex';

    // Move to config step after brief delay
    setTimeout(() => {
      populateMapping();
      setStep(2);
      $('config-card').scrollIntoView({ behavior: 'smooth' });
    }, 500);
  };
  reader.readAsText(file);
}

// ─────────────────────────────────────────────
// EVENT LISTENERS — FILE UPLOAD
// ─────────────────────────────────────────────
const fileInput  = $('file-input');
const dropZone   = $('drop-zone');

fileInput.addEventListener('change', e => {
  handleFile(e.target.files[0]);
  e.target.value = ''; // reset so same file can be re-uploaded
});

dropZone.addEventListener('click', e => {
  // Don't open file picker when clicking remove, browse link, or sample download btn
  if (e.target.closest('.remove-btn') || e.target.closest('.link-btn') || e.target.closest('.sample-btn') || e.target.closest('.sample-bar')) return;
  fileInput.click();
});

dropZone.addEventListener('dragover', e => {
  e.preventDefault(); dropZone.classList.add('drag-over');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  handleFile(file);
});

$('remove-file-btn').addEventListener('click', e => {
  e.stopPropagation();
  $('drop-zone-content').style.display = '';
  $('drop-zone-success').style.display = 'none';
  state.rawRows = [];
  state.headers = [];
});

// ─────────────────────────────────────────────
// EVENT LISTENERS — SAMPLE CSV DOWNLOAD
// ─────────────────────────────────────────────
$('sample-btn').addEventListener('click', e => {
  e.stopPropagation(); // prevent drop zone click from firing
  const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = 'sample_transactions.csv';
  a.style.display = 'none';
  document.body.appendChild(a); // must be in DOM for Firefox/Safari
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// ─────────────────────────────────────────────
// EVENT LISTENERS — CONFIG / BACK
// ─────────────────────────────────────────────
$('back-to-upload').addEventListener('click', () => setStep(1));

// ─────────────────────────────────────────────
// EVENT LISTENERS — CHUNK SLIDER
// ─────────────────────────────────────────────
$('chunk-slider').addEventListener('input', e => {
  state.chunkSize = parseInt(e.target.value);
  $('chunk-value').textContent = state.chunkSize.toLocaleString();
});

// ─────────────────────────────────────────────
// EVENT LISTENERS — DATE FORMAT CHECKBOXES
// ─────────────────────────────────────────────
document.querySelectorAll('.date-fmt-check').forEach(cb => {
  cb.addEventListener('change', () => {
    if (cb.checked) state.acceptedDateFormats.add(cb.value);
    else state.acceptedDateFormats.delete(cb.value);
  });
});

// ─────────────────────────────────────────────
// EVENT LISTENERS — COUNTRY PHONE RULE INPUTS
// ─────────────────────────────────────────────
document.querySelectorAll('.rule-input').forEach(inp => {
  inp.addEventListener('change', () => {
    const country = inp.dataset.country;
    const digits  = parseInt(inp.value);
    if (!isNaN(digits) && digits > 0) state.countryRules[country] = digits;
  });
});

// ─────────────────────────────────────────────
// EVENT LISTENERS — ADD COUNTRY MODAL
// ─────────────────────────────────────────────
$('add-country-btn').addEventListener('click', () => {
  $('modal-overlay').style.display = 'flex';
});
$('modal-cancel').addEventListener('click', () => {
  $('modal-overlay').style.display = 'none';
});
$('modal-overlay').addEventListener('click', e => {
  if (e.target === $('modal-overlay')) $('modal-overlay').style.display = 'none';
});
$('modal-confirm').addEventListener('click', () => {
  const code   = $('modal-code').value.trim().toUpperCase();
  const name   = $('modal-name').value.trim();
  const dial   = $('modal-dial').value.trim();
  const digits = parseInt($('modal-digits').value);

  if (!code || !name || isNaN(digits)) {
    alert('Please fill all fields');
    return;
  }

  state.countryRules[code] = digits;

  const rulesEl = $('country-rules');
  const row = document.createElement('div');
  row.className = 'country-rule-row';
  row.dataset.code = code;
  row.innerHTML = `
    <span class="country-flag">🌍</span>
    <span class="country-name">${name} (${dial})</span>
    <input type="number" class="rule-input" value="${digits}" min="1" max="15" data-country="${code}" />
    <span class="rule-suffix">digits</span>`;
  row.querySelector('.rule-input').addEventListener('change', inp => {
    const d = parseInt(inp.target.value);
    if (!isNaN(d) && d > 0) state.countryRules[code] = d;
  });
  rulesEl.appendChild(row);

  $('modal-overlay').style.display = 'none';
  [$('modal-code'),$('modal-name'),$('modal-dial'),$('modal-digits')].forEach(el => el.value = '');
});

// ─────────────────────────────────────────────
// EVENT LISTENERS — RUN VALIDATION
// ─────────────────────────────────────────────
$('run-validation-btn').addEventListener('click', () => {
  if (state.rawRows.length === 0) {
    alert('No data loaded. Please upload a CSV file first.');
    return;
  }

  // Show processing
  $('config-card').classList.add('hidden');
  $('processing-card').classList.remove('hidden');
  setStep(3);
  $('results-area').classList.add('hidden');

  const steps = [300, 400, 350, 300, 400, 300, 300, 200];

  simulateProgress(steps, () => {
    $('progress-bar').style.width = '100%';
    $('progress-pct').textContent = '100%';
    $('processing-status').textContent = 'Done!';

    // Actually run validation
    const errorCounts = validateAllRows();

    setTimeout(() => {
      $('processing-card').classList.add('hidden');
      setStep(4);
      renderResults(errorCounts);
    }, 500);
  });
});

// ─────────────────────────────────────────────
// EVENT LISTENERS — TABLE FILTERS
// ─────────────────────────────────────────────
['all','valid','invalid'].forEach(f => {
  $(`filter-${f}`).addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    $(`filter-${f}`).classList.add('active');
    renderTable(f);
  });
});

// ─────────────────────────────────────────────
// EVENT LISTENERS — DOWNLOADS
// ─────────────────────────────────────────────
$('dl-valid').addEventListener('click', () => {
  downloadChunks(state.validRows, 'dataflow_valid', false);
});
$('dl-invalid').addEventListener('click', () => {
  downloadChunks(state.invalidRows, 'dataflow_invalid', true);
});
$('dl-all').addEventListener('click', () => {
  downloadChunks(state.validatedRows, 'dataflow_all_annotated', true);
});

// ─────────────────────────────────────────────
// NEW VALIDATION — RESET
// ─────────────────────────────────────────────
$('new-validation-btn').addEventListener('click', () => {
  state.rawRows = [];
  state.headers = [];
  state.validatedRows = [];
  state.validRows = [];
  state.invalidRows = [];

  $('results-area').classList.add('hidden');
  $('drop-zone-content').style.display = '';
  $('drop-zone-success').style.display = 'none';
  $('progress-bar').style.width = '0%';
  $('progress-pct').textContent = '0%';

  setStep(1);
  $('upload-section').scrollIntoView({ behavior: 'smooth' });
});

// ─────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────
setStep(1);
console.log('%c DataFlow — Transaction Validation Engine Ready ', 
  'background:#6366f1;color:white;padding:4px 8px;border-radius:4px;font-weight:bold');
