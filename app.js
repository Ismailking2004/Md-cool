const STORAGE_KEYS = {
  PRODUCTS: 'ds_products_v4',
  SHOPS: 'ds_shops_v4',
  BILLS: 'ds_bills_v4',
  DAILY_LOAD: 'ds_daily_load_v4',
  CLOSING_HISTORY: 'ds_closing_history_v4',
  SETTINGS: 'ds_settings_v4',
  LANG: 'ds_lang_v4'
};

let products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS)) || [];
let shops = JSON.parse(localStorage.getItem(STORAGE_KEYS.SHOPS)) || [];
let bills = JSON.parse(localStorage.getItem(STORAGE_KEYS.BILLS)) || [];
let dailyLoad = JSON.parse(localStorage.getItem(STORAGE_KEYS.DAILY_LOAD)) || [];
let closingHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.CLOSING_HISTORY)) || [];
let currentLang = localStorage.getItem(STORAGE_KEYS.LANG) || 'ta';
let settings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS)) || {
  agencyName: 'DealerStock Pro',
  upiId: '',
  gasUrl: ''
};

let currentBillCart = [];
let activeScanner = null;

const I18N = {
  ta: {
    app_subtitle: 'காலை சரக்கு & மாலை விற்பனை கணக்கு',
    morning_load_val: 'காலை ஏற்றிய சரக்கு மதிப்பு',
    evening_sales_val: 'இன்றைய விற்பனை (Sales)',
    remaining_stock_val: 'மாலை மிச்சம் மதிப்பு',
    today_profit: 'இன்றைய நிகர லாபம்',
    sec_morning: '🌅 1. காலை சரக்கு ஏற்றுதல் (Morning Load)',
    sec_evening: '🌇 2. மாலை மிச்சம் & விற்பனை கணக்கு',
    btn_scan: '📷 ஸ்கேன்',
    total_sales_today: 'மொத்த விற்பனை (Total Sales):',
    est_profit: 'மொத்த லாபம் (Total Profit):',
    btn_close_day: '✅ இன்றைய கணக்கை முடி & WhatsApp அனுப்பு',
    past_reports: 'முந்தைய நாட்கள் விற்பனை கணக்கு',
    nav_daily: 'தினசரி கணக்கு',
    nav_bill: 'கடை பில்',
    nav_stock: 'ஸ்டாக்',
    nav_ledger: 'பாக்கி',
    nav_profit: 'லாபம்'
  },
  en: {
    app_subtitle: 'Morning Load & Evening Sales Tracker',
    morning_load_val: 'Morning Load Value',
    evening_sales_val: 'Today Sold Value',
    remaining_stock_val: 'Evening Left Value',
    today_profit: 'Today Net Profit',
    sec_morning: '🌅 1. Morning Stock Load',
    sec_evening: '🌇 2. Evening Remaining & Sales Calc',
    btn_scan: '📷 Scan',
    total_sales_today: 'Total Sales:',
    est_profit: 'Total Profit:',
    btn_close_day: '✅ Close Day & Send WhatsApp',
    past_reports: 'Past Daily Closing Reports',
    nav_daily: 'Daily Calc',
    nav_bill: 'Shop Bill',
    nav_stock: 'Stock',
    nav_ledger: 'Ledger',
    nav_profit: 'Profit'
  }
};

document.addEventListener('DOMContentLoaded', () => {
  applyLanguage();
  applySettingsUI();
  refreshAllViews();
});

function toggleLanguage() {
  currentLang = currentLang === 'ta' ? 'en' : 'ta';
  localStorage.setItem(STORAGE_KEYS.LANG, currentLang);
  applyLanguage();
  refreshAllViews();
}

function applyLanguage() {
  const dict = I18N[currentLang];
  document.getElementById('lang-btn').textContent = currentLang === 'ta' ? 'English' : 'தமிழ்';
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
}

function saveToLocal() {
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  localStorage.setItem(STORAGE_KEYS.SHOPS, JSON.stringify(shops));
  localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(bills));
  localStorage.setItem(STORAGE_KEYS.DAILY_LOAD, JSON.stringify(dailyLoad));
  localStorage.setItem(STORAGE_KEYS.CLOSING_HISTORY, JSON.stringify(closingHistory));
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
}

function switchTab(tabId) {
  stopScanner();
  document.querySelectorAll('.tab-section').forEach(sec => sec.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
  document.getElementById('tab-' + tabId).classList.add('active');
  document.getElementById('nav-' + tabId).classList.add('active');
  refreshAllViews();
}

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// ========================================================
// 1. MORNING LOAD vs EVENING REMAINING -> AUTO SALES CALC
// ========================================================
function addMorningLoad() {
  const barcode = document.getElementById('load-product-select').value;
  const qty = parseInt(document.getElementById('load-qty').value);
  if (!barcode || !qty || qty <= 0) {
    alert(currentLang === 'ta' ? 'பொருள் மற்றும் எண்ணிக்கையை உள்ளிடவும்!' : 'Select product and quantity!');
    return;
  }

  const product = products.find(p => p.barcode === barcode);
  if (!product) return;

  const existing = dailyLoad.find(item => item.barcode === barcode);
  if (existing) {
    existing.morningQty += qty;
    existing.remainingQty += qty;
  } else {
    dailyLoad.push({
      barcode: product.barcode,
      name: product.name,
      buyPrice: product.buyPrice,
      sellPrice: product.sellPrice,
      morningQty: qty,
      remainingQty: qty
    });
  }

  document.getElementById('load-qty').value = '';
  saveToLocal();
  renderReconcileTable();
}

function updateRemainingQty(index, val) {
  const item = dailyLoad[index];
  if (!item) return;
  let rem = parseInt(val);
  if (isNaN(rem) || rem < 0) rem = 0;
  if (rem > item.morningQty) rem = item.morningQty;
  item.remainingQty = rem;
  saveToLocal();
  renderReconcileTable();
}

function renderReconcileTable() {
  const tbody = document.getElementById('reconcile-table-body');
  if (dailyLoad.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center">காலையில் ஏற்றிய சரக்கு எதுவும் இல்லை</td></tr>';
    document.getElementById('rec-morning-val').textContent = '₹0';
    document.getElementById('rec-sold-val').textContent = '₹0';
    document.getElementById('rec-rem-val').textContent = '₹0';
    document.getElementById('rec-profit-val').textContent = '₹0';
    document.getElementById('rec-grand-sales').textContent = '₹0.00';
    document.getElementById('rec-grand-profit').textContent = '₹0.00';
    return;
  }

  let totalMorningVal = 0;
  let totalSoldVal = 0;
  let totalRemVal = 0;
  let totalProfitVal = 0;

  tbody.innerHTML = dailyLoad.map((item, idx) => {
    const soldQty = Math.max(0, item.morningQty - item.remainingQty);
    const soldAmount = soldQty * item.sellPrice;
    const itemProfit = soldQty * (item.sellPrice - item.buyPrice);

    totalMorningVal += item.morningQty * item.sellPrice;
    totalSoldVal += soldAmount;
    totalRemVal += item.remainingQty * item.sellPrice;
    totalProfitVal += itemProfit;

    return `
      <tr>
        <td><strong>${item.name}</strong><br><small style="color:#6b7280;">₹${item.sellPrice}</small></td>
        <td><strong>${item.morningQty}</strong></td>
        <td>
          <input type="number" class="rem-input" value="${item.remainingQty}" min="0" max="${item.morningQty}" 
            onchange="updateRemainingQty(${idx}, this.value)">
        </td>
        <td><strong class="text-success">${soldQty}</strong></td>
        <td><strong>₹${soldAmount}</strong></td>
      </tr>
    `;
  }).join('');

  document.getElementById('rec-morning-val').textContent = `₹${totalMorningVal}`;
  document.getElementById('rec-sold-val').textContent = `₹${totalSoldVal}`;
  document.getElementById('rec-rem-val').textContent = `₹${totalRemVal}`;
  document.getElementById('rec-profit-val').textContent = `₹${totalProfitVal}`;
  document.getElementById('rec-grand-sales').textContent = `₹${totalSoldVal.toFixed(2)}`;
  document.getElementById('rec-grand-profit').textContent = `₹${totalProfitVal.toFixed(2)}`;
}

function buildClosingReportText(encodeNewline) {
  const nl = encodeNewline ? '%0A' : '
';
  const today = new Date().toLocaleDateString('en-CA');
  let totalSales = 0;
  let totalProfit = 0;

  const lines = dailyLoad.map((it, i) => {
    const sold = Math.max(0, it.morningQty - it.remainingQty);
    const amt = sold * it.sellPrice;
    totalSales += amt;
    totalProfit += sold * (it.sellPrice - it.buyPrice);
    return `${i + 1}. ${it.name}: காலை ${it.morningQty} | மிச்சம் ${it.remainingQty} | விற்பனை ${sold} = ₹${amt}`;
  }).join(nl);

  return `*${settings.agencyName}* - தினசரி விற்பனை கணக்கு${nl}` +
    `📅 தேதி: ${today}${nl}` +
    `--------------------------------${nl}` +
    `${lines}${nl}` +
    `--------------------------------${nl}` +
    `💰 *மொத்த விற்பனை (Sales): ₹${totalSales}*${nl}` +
    `📈 *மொத்த லாபம் (Profit): ₹${totalProfit}*`;
}

function copyClosingReport() {
  if (dailyLoad.length === 0) return alert('கணக்கு எதுவும் இல்லை!');
  const text = buildClosingReportText(false);
  navigator.clipboard.writeText(text).then(() => alert('✅ இன்றைய விற்பனை கணக்கு காப்பி செய்யப்பட்டது!'));
}

function finalizeDayClosing() {
  if (dailyLoad.length === 0) return alert('முதலில் காலை சரக்கை உள்ளிடவும்!');
  if (!confirm('இன்றைய விற்பனை கணக்கை உறுதி செய்து, விற்ற அளவை ஸ்டாக்கில் இருந்து கழிக்கலாமா?')) return;

  let totalSales = 0;
  let totalProfit = 0;

  dailyLoad.forEach(item => {
    const soldQty = Math.max(0, item.morningQty - item.remainingQty);
    totalSales += soldQty * item.sellPrice;
    totalProfit += soldQty * (item.sellPrice - item.buyPrice);

    const prod = products.find(p => p.barcode === item.barcode);
    if (prod) {
      prod.qty = Math.max(0, prod.qty - soldQty);
    }
  });

  const reportObj = {
    date: new Date().toLocaleDateString('en-CA'),
    totalSales,
    totalProfit,
    itemsCount: dailyLoad.length
  };

  closingHistory.unshift(reportObj);
  const waMsg = buildClosingReportText(true);

  dailyLoad = [];
  saveToLocal();
  refreshAllViews();

  window.open(`https://wa.me/?text=${waMsg}`, '_blank');
}

function renderClosingHistory() {
  const container = document.getElementById('closing-history-list');
  if (closingHistory.length === 0) {
    container.innerHTML = '<p class="empty-msg">முந்தைய பதிவுகள் இல்லை.</p>';
    return;
  }
  container.innerHTML = closingHistory.slice(0, 10).map(r => `
    <div class="list-item">
      <div class="item-info">
        <h4>📅 ${r.date}</h4>
        <div class="item-meta">விற்பனை: ₹${r.totalSales} | லாபம்: ₹${r.totalProfit}</div>
      </div>
      <span class="badge badge-success">Completed</span>
    </div>
  `).join('');
}

// ========================================================
// 2. BARCODE SCANNER
// ========================================================
function toggleScanner(mode) {
  if (activeScanner) stopScanner();
  else startScanner(mode);
}

function startScanner(mode) {
  stopScanner();
  const readerId = 'reader-' + mode;
  const readerEl = document.getElementById(readerId);
  readerEl.style.display = 'block';

  activeScanner = new Html5Qrcode(readerId);
  activeScanner.start(
    { facingMode: "environment" },
    { fps: 10, qrbox: { width: 250, height: 150 } },
    (decodedText) => {
      handleBarcodeScanned(decodedText, mode);
      stopScanner();
    },
    () => {}
  ).catch(() => {
    alert("Camera permission needed or select item manually.");
    readerEl.style.display = 'none';
  });
}

function stopScanner() {
  if (activeScanner) {
    activeScanner.stop().then(() => { activeScanner.clear(); activeScanner = null; }).catch(() => { activeScanner = null; });
  }
  ['reader-load', 'reader-bill', 'reader-stock'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });
}

function handleBarcodeScanned(code, mode) {
  if (mode === 'stock') {
    document.getElementById('prod-barcode').value = code;
    const existing = products.find(p => p.barcode === code);
    if (existing) {
      document.getElementById('prod-name').value = existing.name;
      document.getElementById('prod-mrp').value = existing.mrp || existing.sellPrice;
      document.getElementById('prod-buy').value = existing.buyPrice;
      document.getElementById('prod-sell').value = existing.sellPrice;
      document.getElementById('prod-qty').value = existing.qty;
      document.getElementById('prod-min').value = existing.minAlert;
      previewProductProfit();
    }
  } else if (mode === 'load') {
    const product = products.find(p => p.barcode === code);
    if (product) {
      document.getElementById('load-product-select').value = product.barcode;
      document.getElementById('load-qty').focus();
    } else {
      alert(`Barcode (${code}) ஸ்டாக்கில் இல்லை!`);
    }
  } else if (mode === 'bill') {
    const product = products.find(p => p.barcode === code);
    if (product) {
      document.getElementById('bill-product-select').value = product.barcode;
      addItemToBill();
    } else {
      alert(`Barcode (${code}) ஸ்டாக்கில் இல்லை!`);
    }
  }
}

// ========================================================
// 3. PRODUCTS & STOCK
// ========================================================
function previewProductProfit() {
  const buy = parseFloat(document.getElementById('prod-buy').value) || 0;
  const sell = parseFloat(document.getElementById('prod-sell').value) || 0;
  const profit = sell - buy;
  const margin = buy > 0 ? ((profit / buy) * 100).toFixed(1) : 0;
  document.getElementById('prod-profit-preview').textContent = `Profit: ₹${profit.toFixed(2)} (${margin}%)`;
}

function saveProduct(e) {
  e.preventDefault();
  const barcode = document.getElementById('prod-barcode').value.trim();
  const name = document.getElementById('prod-name').value.trim();
  const mrp = parseFloat(document.getElementById('prod-mrp').value) || 0;
  const buyPrice = parseFloat(document.getElementById('prod-buy').value);
  const sellPrice = parseFloat(document.getElementById('prod-sell').value);
  const qty = parseInt(document.getElementById('prod-qty').value);
  const minAlert = parseInt(document.getElementById('prod-min').value) || 10;

  const idx = products.findIndex(p => p.barcode === barcode);
  const itemObj = { barcode, name, mrp, buyPrice, sellPrice, qty, minAlert, updatedAt: new Date().toISOString() };

  if (idx >= 0) products[idx] = itemObj;
  else products.push(itemObj);

  saveToLocal();
  document.getElementById('product-form').reset();
  refreshAllViews();
  alert('Saved!');
}

function deleteProduct(barcode) {
  if (!confirm('Delete item?')) return;
  products = products.filter(p => p.barcode !== barcode);
  saveToLocal();
  refreshAllViews();
}

function renderStockList() {
  const query = (document.getElementById('stock-search').value || '').toLowerCase();
  const container = document.getElementById('stock-list');
  const filtered = products.filter(p => p.name.toLowerCase().includes(query) || p.barcode.includes(query));

  if (filtered.length === 0) {
    container.innerHTML = '<p class="empty-msg">பொருட்கள் எதுவும் இல்லை.</p>';
    return;
  }

  container.innerHTML = filtered.map(p => {
    const isLow = p.qty <= p.minAlert;
    return `
      <div class="list-item">
        <div class="item-info">
          <h4>${p.name}</h4>
          <div class="item-meta">MRP: ₹${p.mrp || p.sellPrice} | Buy: ₹${p.buyPrice} | Rate: ₹${p.sellPrice}</div>
        </div>
        <div style="text-align:right;">
          <span class="badge ${isLow ? 'badge-danger' : 'badge-success'}">ஸ்டாக்: ${p.qty}</span>
          <div style="margin-top:6px;">
            <button class="btn btn-sm btn-outline" onclick="editProduct('${p.barcode}')">✏️</button>
            <button class="btn btn-sm btn-danger" onclick="deleteProduct('${p.barcode}')">🗑️</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function editProduct(barcode) {
  const p = products.find(item => item.barcode === barcode);
  if (!p) return;
  document.getElementById('prod-barcode').value = p.barcode;
  document.getElementById('prod-name').value = p.name;
  document.getElementById('prod-mrp').value = p.mrp || p.sellPrice;
  document.getElementById('prod-buy').value = p.buyPrice;
  document.getElementById('prod-sell').value = p.sellPrice;
  document.getElementById('prod-qty').value = p.qty;
  document.getElementById('prod-min').value = p.minAlert;
  previewProductProfit();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ========================================================
// 4. SHOP BILLING & LEDGER
// ========================================================
function selectPaymentMethod(method) {
  document.getElementById('selected-payment-method').value = method;
  document.querySelectorAll('.pay-pill').forEach(btn => btn.classList.remove('active'));
  document.getElementById('pay-' + method).classList.add('active');
  if (method === 'UPI') openQrModal();
}

function openQrModal() {
  const qrArea = document.getElementById('qr-display-area');
  const upiLabel = document.getElementById('qr-upi-label');
  if (!settings.upiId) {
    qrArea.innerHTML = '<p style="color:#dc2626;">Settings (⚙️) சென்று உங்கள் UPI ID-ஐ சேர்க்கவும்.</p>';
    upiLabel.textContent = '';
  } else {
    const upiUri = `upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=${encodeURIComponent(settings.agencyName)}&cu=INR`;
    const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiUri)}`;
    qrArea.innerHTML = `<img src="${qrImgUrl}" alt="UPI QR" style="border-radius:12px;">`;
    upiLabel.textContent = `UPI ID: ${settings.upiId}`;
  }
  openModal('qrModal');
}

function saveNewShop(e) {
  e.preventDefault();
  const name = document.getElementById('shop-name').value.trim();
  const phone = document.getElementById('shop-phone').value.replace(/\D/g, '');
  const area = document.getElementById('shop-area').value.trim();

  shops.push({ id: 'SHOP-' + Date.now(), name, phone, area, balance: 0 });
  saveToLocal();
  e.target.reset();
  closeModal('addShopModal');
  refreshAllViews();
}

function populateDropdowns() {
  const prodOptions = '<option value="">-- பொருளைத் தேர்வு செய்க --</option>' + 
    products.map(p => `<option value="${p.barcode}">${p.name} (₹${p.sellPrice} | ஸ்டாக்: ${p.qty})</option>`).join('');

  document.getElementById('load-product-select').innerHTML = prodOptions;
  document.getElementById('bill-product-select').innerHTML = prodOptions;

  document.getElementById('bill-shop-select').innerHTML = '<option value="">-- கடையைத் தேர்வு செய்க --</option>' + 
    shops.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
}

function addItemToBill() {
  const barcode = document.getElementById('bill-product-select').value;
  const qty = parseInt(document.getElementById('bill-item-qty').value) || 1;
  if (!barcode) return;

  const product = products.find(p => p.barcode === barcode);
  if (!product || product.qty < qty) return alert('போதுமான ஸ்டாக் இல்லை!');

  const existing = currentBillCart.find(c => c.barcode === barcode);
  if (existing) existing.qty += qty;
  else {
    currentBillCart.push({
      barcode: product.barcode,
      name: product.name,
      mrp: product.mrp || product.sellPrice,
      buyPrice: product.buyPrice,
      sellPrice: product.sellPrice,
      qty
    });
  }
  document.getElementById('bill-item-qty').value = 1;
  renderBillCart();
}

function removeCartItem(idx) {
  currentBillCart.splice(idx, 1);
  renderBillCart();
}

function renderBillCart() {
  const tbody = document.getElementById('bill-cart-body');
  if (currentBillCart.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center">-</td></tr>';
    document.getElementById('bill-grand-total').textContent = '₹0.00';
    document.getElementById('bill-total-profit').textContent = '₹0.00';
    return;
  }

  let grandTotal = 0;
  let totalProfit = 0;

  tbody.innerHTML = currentBillCart.map((item, idx) => {
    const lineTotal = item.sellPrice * item.qty;
    grandTotal += lineTotal;
    totalProfit += (item.sellPrice - item.buyPrice) * item.qty;
    return `
      <tr>
        <td><strong>${item.name}</strong></td>
        <td>₹${item.mrp}</td>
        <td>${item.qty}</td>
        <td>₹${item.sellPrice}</td>
        <td><strong>₹${lineTotal}</strong></td>
        <td><button class="btn btn-sm btn-danger" onclick="removeCartItem(${idx})">✖</button></td>
      </tr>
    `;
  }).join('');

  document.getElementById('bill-grand-total').textContent = `₹${grandTotal.toFixed(2)}`;
  document.getElementById('bill-total-profit').textContent = `₹${totalProfit.toFixed(2)}`;
}

function confirmAndGenerateBill() {
  const shopId = document.getElementById('bill-shop-select').value;
  if (!shopId || currentBillCart.length === 0) return alert('கடை மற்றும் பொருட்களைத் தேர்வு செய்க!');

  const shop = shops.find(s => s.id === shopId);
  const paymentMethod = document.getElementById('selected-payment-method').value || 'CASH';

  let grandTotal = 0;
  let totalProfit = 0;

  currentBillCart.forEach(item => {
    grandTotal += item.sellPrice * item.qty;
    totalProfit += (item.sellPrice - item.buyPrice) * item.qty;
    const prod = products.find(p => p.barcode === item.barcode);
    if (prod) prod.qty = Math.max(0, prod.qty - item.qty);
  });

  if (paymentMethod === 'CREDIT') {
    shop.balance = (shop.balance || 0) + grandTotal;
  }

  const billRecord = {
    billNo: 'INV-' + Math.floor(1000 + Math.random() * 9000),
    date: new Date().toLocaleDateString('en-CA'),
    shopId: shop.id,
    shopName: shop.name,
    shopPhone: shop.phone,
    items: [...currentBillCart],
    totalAmount: grandTotal,
    profitAmount: totalProfit,
    status: paymentMethod
  };

  bills.unshift(billRecord);
  saveToLocal();
  sendWhatsAppBill(billRecord);

  currentBillCart = [];
  renderBillCart();
  refreshAllViews();
}

function sendWhatsAppBill(bill) {
  let itemLines = bill.items.map((it, i) => 
    `${i+1}. ${it.name} | MRP:₹${it.mrp} | Qty:${it.qty} x Rate:₹${it.sellPrice} = ₹${it.qty * it.sellPrice}`
  ).join('%0A');
  let upiText = settings.upiId ? `%0A💳 *UPI ID:* ${settings.upiId}` : '';
  let message = `*${settings.agencyName}*%0ABill: *${bill.billNo}* | ${bill.date}%0AShop: *${bill.shopName}*%0A----------------%0A${itemLines}%0A----------------%0A*All Total Amount: ₹${bill.totalAmount}*%0APayment: *${bill.status}*${upiText}`;
  const phone = bill.shopPhone.startsWith('91') ? bill.shopPhone : '91' + bill.shopPhone;
  window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
}

function renderRecentBills() {
  const container = document.getElementById('recent-bills-list');
  if (bills.length === 0) {
    container.innerHTML = '<p class="empty-msg">-</p>';
    return;
  }
  container.innerHTML = bills.slice(0, 8).map((b, idx) => `
    <div class="list-item">
      <div class="item-info">
        <h4>${b.shopName} (${b.billNo})</h4>
        <div class="item-meta">${b.date} | ₹${b.totalAmount} | ${b.status}</div>
      </div>
      <button class="btn btn-sm btn-whatsapp" onclick='sendWhatsAppBill(bills[${idx}])'>📲</button>
    </div>
  `).join('');
}

function renderLedgerList() {
  const container = document.getElementById('ledger-list');
  if (shops.length === 0) {
    container.innerHTML = '<p class="empty-msg">-</p>';
    return;
  }
  container.innerHTML = shops.map(s => `
    <div class="list-item">
      <div class="item-info">
        <h4>${s.name}</h4>
        <div class="item-meta text-danger" style="font-weight:700;">பாக்கி: ₹${s.balance || 0}</div>
      </div>
      <div style="display:flex; gap:5px;">
        <button class="btn btn-sm btn-success" onclick="recordShopPayment('${s.id}')">💵</button>
        <button class="btn btn-sm btn-whatsapp" onclick="sendPaymentReminder('${s.id}')">🔔</button>
      </div>
    </div>
  `).join('');
}

function recordShopPayment(shopId) {
  const shop = shops.find(s => s.id === shopId);
  if (!shop) return;
  const amount = parseFloat(prompt(`${shop.name} - பெறப்பட்ட தொகை:`));
  if (!amount || amount <= 0) return;
  shop.balance = Math.max(0, (shop.balance || 0) - amount);
  saveToLocal();
  refreshAllViews();
}

function sendPaymentReminder(shopId) {
  const shop = shops.find(s => s.id === shopId);
  if (!shop) return;
  const phone = shop.phone.startsWith('91') ? shop.phone : '91' + shop.phone;
  const msg = `வணக்கம் *${shop.name}*, *${settings.agencyName}* நிறுவனத்திற்கு செலுத்த வேண்டிய பாக்கி தொகை: *₹${shop.balance || 0}*.`;
  window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
}

function calculateDealerProfit() {
  const buy = parseFloat(document.getElementById('calc-buy').value) || 0;
  const sell = parseFloat(document.getElementById('calc-sell').value) || 0;
  const qty = parseInt(document.getElementById('calc-qty').value) || 1;
  const unitProfit = sell - buy;
  const marginPct = buy > 0 ? ((unitProfit / buy) * 100).toFixed(1) : 0;
  document.getElementById('res-unit-profit').textContent = `₹${unitProfit.toFixed(2)}`;
  document.getElementById('res-margin-pct').textContent = `${marginPct}%`;
  document.getElementById('res-total-profit').textContent = `₹${(unitProfit * qty).toFixed(2)}`;
}

function saveSettings(e) {
  e.preventDefault();
  settings.agencyName = document.getElementById('set-agency-name').value || 'DealerStock Pro';
  settings.upiId = document.getElementById('set-upi-id').value.trim();
  settings.gasUrl = document.getElementById('set-gas-url').value.trim();
  saveToLocal();
  applySettingsUI();
  closeModal('settingsModal');
  alert('Saved!');
}

function applySettingsUI() {
  document.getElementById('header-shop-name').textContent = settings.agencyName;
  document.getElementById('set-agency-name').value = settings.agencyName;
  document.getElementById('set-upi-id').value = settings.upiId;
  document.getElementById('set-gas-url').value = settings.gasUrl;
}

function refreshAllViews() {
  populateDropdowns();
  renderReconcileTable();
  renderClosingHistory();
  renderStockList();
  renderRecentBills();
  renderLedgerList();
}
