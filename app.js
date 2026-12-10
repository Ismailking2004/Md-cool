const STORAGE_KEYS = {
  PRODUCTS: 'ds_products_v3',
  SHOPS: 'ds_shops_v3',
  BILLS: 'ds_bills_v3',
  CASH: 'ds_cash_v3',
  STOCK_MOVES: 'ds_stock_moves_v3',
  SETTINGS: 'ds_settings_v3',
  LANG: 'ds_lang_v3'
};

let products = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUCTS)) || [];
let shops = JSON.parse(localStorage.getItem(STORAGE_KEYS.SHOPS)) || [];
let bills = JSON.parse(localStorage.getItem(STORAGE_KEYS.BILLS)) || [];
let cashLogs = JSON.parse(localStorage.getItem(STORAGE_KEYS.CASH)) || [];
let stockMoves = JSON.parse(localStorage.getItem(STORAGE_KEYS.STOCK_MOVES)) || [];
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
    app_subtitle: 'டீலர் ஸ்டாக் & பில்லிங்',
    sec_barcode: '1. பார்கோடு ஸ்கேன் (Barcode Scan)',
    sec_bill: '2. பில் விவரம் (Bill)',
    sec_stock_mgmt: '3. ஸ்டாக் நிலை (Stock Management)',
    sec_payment: '4. கட்டண முறை (Payment Method)',
    btn_scan: '📷 ஸ்கேன்',
    btn_add_shop: '+ கடை',
    btn_manage: 'நிர்வகி',
    th_item: 'Item',
    th_mrp: 'MRP',
    th_qty: 'Qty',
    th_rate: 'Rate',
    th_total: 'Total',
    all_total_amount: 'All Total Amount:',
    est_profit: 'Est. Profit / லாபம்:',
    pay_cash: 'Cash',
    pay_credit: 'Credit',
    btn_copy: 'Copy Bill',
    btn_confirm_bill: '✅ பில் உறுதி & WhatsApp',
    recent_bills: 'சமீபத்திய பில்கள்',
    stock_title: 'பொருள் & பார்கோடு சேர்க்க',
    lbl_barcode: 'பார்கோடு எண் (Barcode) *',
    lbl_prod_name: 'பொருளின் பெயர் (Item Name) *',
    lbl_buy_price: 'Buy (₹) *',
    lbl_sell_price: 'Rate (₹) *',
    lbl_qty: 'ஸ்டாக் (Stock Qty) *',
    lbl_min_alert: 'Min Alert',
    btn_save_stock: '💾 சேமிக்கவும்',
    inventory_list: 'கையிருப்பு பட்டியல்',
    today_sales: 'இன்றைய விற்பனை',
    today_profit: 'இன்றைய லாபம்',
    total_credit: 'மொத்த பாக்கி',
    net_cash: 'கையிருப்பு பணம்',
    low_stock: '⚠️ குறைந்த ஸ்டாக்',
    ledger_title: 'கடைக்கடன் & பாக்கி',
    calc_title: '🧮 டீலர் லாப கால்குலேட்டர்',
    unit_profit: '1 யூனிட் லாபம்:',
    margin_pct: 'லாப சதவீதம்:',
    total_profit: 'மொத்த லாபம்:',
    nav_bill: 'பில்',
    nav_stock: 'ஸ்டாக்',
    nav_home: 'முகப்பு',
    nav_ledger: 'பாக்கி',
    nav_profit: 'லாபம்',
    lbl_amount: 'தொகை (₹) *',
    lbl_note: 'விவரம் *',
    lbl_shop_name: 'கடையின் பெயர் *',
    lbl_phone: 'வாட்ஸ்அப் எண் *',
    lbl_area: 'ஊர் / ஏரியா'
  },
  en: {
    app_subtitle: 'Dealer Stock & Billing',
    sec_barcode: '1. Barcode Scanning Product',
    sec_bill: '2. Bill Details',
    sec_stock_mgmt: '3. Stock Management',
    sec_payment: '4. Payment Method',
    btn_scan: '📷 Scan',
    btn_add_shop: '+ Shop',
    btn_manage: 'Manage',
    th_item: 'Item',
    th_mrp: 'MRP',
    th_qty: 'Qty',
    th_rate: 'Rate',
    th_total: 'Total',
    all_total_amount: 'All Total Amount:',
    est_profit: 'Est. Profit:',
    pay_cash: 'Cash',
    pay_credit: 'Credit',
    btn_copy: 'Copy Bill',
    btn_confirm_bill: '✅ Confirm & WhatsApp',
    recent_bills: 'Recent Bills',
    stock_title: 'Add Product & Barcode',
    lbl_barcode: 'Barcode ID *',
    lbl_prod_name: 'Item Name *',
    lbl_buy_price: 'Buy Price (₹) *',
    lbl_sell_price: 'Rate (₹) *',
    lbl_qty: 'Stock Qty *',
    lbl_min_alert: 'Min Alert',
    btn_save_stock: '💾 Save',
    inventory_list: 'Inventory List',
    today_sales: 'Today Sales',
    today_profit: 'Today Profit',
    total_credit: 'Total Credit',
    net_cash: 'Cash Balance',
    low_stock: '⚠️ Low Stock Alerts',
    ledger_title: 'Shop Credit Ledger',
    calc_title: '🧮 Dealer Profit Calculator',
    unit_profit: 'Unit Profit:',
    margin_pct: 'Margin %:',
    total_profit: 'Total Profit:',
    nav_bill: 'Bill',
    nav_stock: 'Stock',
    nav_home: 'Home',
    nav_ledger: 'Ledger',
    nav_profit: 'Profit',
    lbl_amount: 'Amount (₹) *',
    lbl_note: 'Note *',
    lbl_shop_name: 'Shop Name *',
    lbl_phone: 'WhatsApp Number *',
    lbl_area: 'Area / Route'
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
  localStorage.setItem(STORAGE_KEYS.CASH, JSON.stringify(cashLogs));
  localStorage.setItem(STORAGE_KEYS.STOCK_MOVES, JSON.stringify(stockMoves));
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

function selectPaymentMethod(method) {
  document.getElementById('selected-payment-method').value = method;
  document.querySelectorAll('.pay-pill').forEach(btn => btn.classList.remove('active'));
  document.getElementById('pay-' + method).classList.add('active');
  if (method === 'UPI') openQrModal();
}

function openStockMovementModal(type) {
  document.getElementById('stock-move-type').value = type;
  document.getElementById('stock-move-title').textContent = type === 'IN' ? '↓ Stock In (வரவு)' : '↑ Stock Out (கழிவு)';
  const btn = document.getElementById('stock-move-btn');
  btn.className = type === 'IN' ? 'btn btn-success btn-block' : 'btn btn-danger btn-block';
  const sel = document.getElementById('stock-move-product');
  sel.innerHTML = products.map(p => `<option value="${p.barcode}">${p.name} (Current: ${p.qty})</option>`).join('');
  openModal('stockMoveModal');
}

function saveStockMovement(e) {
  e.preventDefault();
  const type = document.getElementById('stock-move-type').value;
  const barcode = document.getElementById('stock-move-product').value;
  const qty = parseInt(document.getElementById('stock-move-qty').value);
  const note = document.getElementById('stock-move-note').value.trim() || (type === 'IN' ? 'Stock In' : 'Stock Out');

  const prod = products.find(p => p.barcode === barcode);
  if (!prod) return;

  if (type === 'IN') prod.qty += qty;
  else prod.qty = Math.max(0, prod.qty - qty);

  stockMoves.unshift({
    id: 'SM-' + Date.now(),
    type,
    barcode,
    productName: prod.name,
    qty,
    note,
    date: new Date().toLocaleDateString('en-CA')
  });

  saveToLocal();
  syncEntityToCloud('saveProduct', prod);
  e.target.reset();
  closeModal('stockMoveModal');
  refreshAllViews();
}

function renderStockMoves() {
  const container = document.getElementById('stock-movement-log');
  if (!container) return;
  if (stockMoves.length === 0) {
    container.innerHTML = '<p class="empty-msg">No In/Out records yet.</p>';
    return;
  }
  container.innerHTML = stockMoves.slice(0, 6).map(m => `
    <div class="list-item">
      <div class="item-info">
        <h4>${m.productName}</h4>
        <div class="item-meta">${m.date} | ${m.note}</div>
      </div>
      <span class="badge ${m.type === 'IN' ? 'badge-success' : 'badge-danger'}">
        ${m.type === 'IN' ? '+' : '-'}${m.qty}
      </span>
    </div>
  `).join('');
}

function copyLastOrCurrentBill() {
  let textToCopy = '';
  if (currentBillCart.length > 0) {
    const shopId = document.getElementById('bill-shop-select').value;
    const shop = shops.find(s => s.id === shopId);
    let total = 0;
    const lines = currentBillCart.map((it, idx) => {
      const sub = it.sellPrice * it.qty;
      total += sub;
      return `${idx + 1}. ${it.name} | MRP:₹${it.mrp} | Qty:${it.qty} x Rate:₹${it.sellPrice} = ₹${sub}`;
    }).join('\n');
    textToCopy = `*${settings.agencyName}*\nShop: ${shop ? shop.name : 'Customer'}\n${lines}\n*All Total Amount: ₹${total}*`;
  } else if (bills.length > 0) {
    const b = bills[0];
    const lines = b.items.map((it, idx) => `${idx + 1}. ${it.name} | MRP:₹${it.mrp} | Qty:${it.qty} x Rate:₹${it.sellPrice} = ₹${it.qty * it.sellPrice}`).join('\n');
    textToCopy = `*${settings.agencyName}* (${b.billNo})\nShop: ${b.shopName}\n${lines}\n*All Total Amount: ₹${b.totalAmount}*`;
  } else {
    alert('No bill to copy!');
    return;
  }
  navigator.clipboard.writeText(textToCopy).then(() => alert('✅ Copied!'));
}

function openQrModal() {
  const qrArea = document.getElementById('qr-display-area');
  const upiLabel = document.getElementById('qr-upi-label');
  if (!settings.upiId) {
    qrArea.innerHTML = '<p style="color:#dc2626;">Please add your UPI ID in Settings (⚙️) first.</p>';
    upiLabel.textContent = '';
  } else {
    const upiUri = `upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=${encodeURIComponent(settings.agencyName)}&cu=INR`;
    const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiUri)}`;
    qrArea.innerHTML = `<img src="${qrImgUrl}" alt="UPI QR" style="border-radius:12px;">`;
    upiLabel.textContent = `UPI ID: ${settings.upiId}`;
  }
  openModal('qrModal');
}

function openCashModal(type) {
  document.getElementById('cash-type').value = type;
  document.getElementById('cash-modal-title').textContent = type === 'IN' ? '↓ Cash In' : '↑ Cash Out';
  document.getElementById('cash-submit-btn').className = type === 'IN' ? 'btn btn-success btn-block' : 'btn btn-danger btn-block';
  openModal('cashModal');
}

function saveCashEntry(e) {
  e.preventDefault();
  const type = document.getElementById('cash-type').value;
  const amount = parseFloat(document.getElementById('cash-amount').value);
  const note = document.getElementById('cash-note').value.trim();

  cashLogs.unshift({
    id: 'CASH-' + Date.now(),
    type,
    amount,
    note,
    date: new Date().toLocaleDateString('en-CA')
  });
  saveToLocal();
  e.target.reset();
  closeModal('cashModal');
  refreshAllViews();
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

function toggleScanner(mode) {
  if (activeScanner) stopScanner();
  else startScanner(mode);
}

function startScanner(mode) {
  stopScanner();
  const readerId = mode === 'stock' ? 'reader-stock' : 'reader-bill';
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
  document.getElementById('reader-stock').style.display = 'none';
  document.getElementById('reader-bill').style.display = 'none';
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
  } else if (mode === 'bill') {
    const product = products.find(p => p.barcode === code);
    if (product) {
      document.getElementById('bill-product-select').value = product.barcode;
      addItemToBill();
    } else {
      alert(`Barcode (${code}) not found!`);
    }
  }
}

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

  if (idx >= 0) {
    products[idx] = itemObj;
  } else {
    products.push(itemObj);
    stockMoves.unshift({
      id: 'SM-' + Date.now(),
      type: 'IN',
      barcode,
      productName: name,
      qty,
      note: 'Opening Stock',
      date: new Date().toLocaleDateString('en-CA')
    });
  }

  saveToLocal();
  syncEntityToCloud('saveProduct', itemObj);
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
    container.innerHTML = '<p class="empty-msg">No items.</p>';
    return;
  }

  container.innerHTML = filtered.map(p => {
    const unitProfit = (p.sellPrice - p.buyPrice).toFixed(2);
    const isLow = p.qty <= p.minAlert;
    return `
      <div class="list-item">
        <div class="item-info">
          <h4>${p.name}</h4>
          <div class="item-meta">MRP: ₹${p.mrp || p.sellPrice} | Buy: ₹${p.buyPrice} | Rate: ₹${p.sellPrice}</div>
          <div class="item-meta text-success">Code: ${p.barcode} | Profit: ₹${unitProfit}</div>
        </div>
        <div style="text-align:right;">
          <span class="badge ${isLow ? 'badge-danger' : 'badge-success'}">Qty: ${p.qty}</span>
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

function saveNewShop(e) {
  e.preventDefault();
  const name = document.getElementById('shop-name').value.trim();
  const phone = document.getElementById('shop-phone').value.replace(/\D/g, '');
  const area = document.getElementById('shop-area').value.trim();

  const shopObj = { id: 'SHOP-' + Date.now(), name, phone, area, balance: 0 };
  shops.push(shopObj);
  saveToLocal();
  syncEntityToCloud('saveShop', shopObj);
  e.target.reset();
  closeModal('addShopModal');
  refreshAllViews();
}

function populateDropdowns() {
  const shopSel = document.getElementById('bill-shop-select');
  shopSel.innerHTML = '<option value="">-- Select Shop / Customer --</option>' + 
    shops.map(s => `<option value="${s.id}">${s.name}</option>`).join('');

  const prodSel = document.getElementById('bill-product-select');
  prodSel.innerHTML = '<option value="">-- Select Item --</option>' + 
    products.map(p => `<option value="${p.barcode}">${p.name} (Rate: ₹${p.sellPrice} | Qty: ${p.qty})</option>`).join('');
}

function addItemToBill() {
  const barcode = document.getElementById('bill-product-select').value;
  const qty = parseInt(document.getElementById('bill-item-qty').value) || 1;
  if (!barcode) return;

  const product = products.find(p => p.barcode === barcode);
  if (!product || product.qty < qty) return alert('Insufficient stock!');

  const existing = currentBillCart.find(c => c.barcode === barcode);
  if (existing) {
    existing.qty += qty;
  } else {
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
  if (!shopId || currentBillCart.length === 0) return alert('Select shop & items!');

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
  } else {
    cashLogs.unshift({
      id: 'CASH-' + Date.now(),
      type: 'IN',
      amount: grandTotal,
      note: `Bill (${paymentMethod}): ${shop.name}`,
      date: new Date().toLocaleDateString('en-CA')
    });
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
  syncEntityToCloud('saveBill', billRecord);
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
        <div class="item-meta text-danger" style="font-weight:700;">Balance: ₹${s.balance || 0}</div>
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
  const amount = parseFloat(prompt(`Amount received from ${shop.name}:`));
  if (!amount || amount <= 0) return;

  shop.balance = Math.max(0, (shop.balance || 0) - amount);
  cashLogs.unshift({
    id: 'CASH-' + Date.now(),
    type: 'IN',
    amount,
    note: `Credit Received: ${shop.name}`,
    date: new Date().toLocaleDateString('en-CA')
  });
  saveToLocal();
  refreshAllViews();
}

function sendPaymentReminder(shopId) {
  const shop = shops.find(s => s.id === shopId);
  if (!shop) return;
  const phone = shop.phone.startsWith('91') ? shop.phone : '91' + shop.phone;
  const msg = `Hello *${shop.name}*, Pending Balance at *${settings.agencyName}*: *₹${shop.balance || 0}*.`;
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

function refreshAllViews() {
  const today = new Date().toLocaleDateString('en-CA');
  const todayBills = bills.filter(b => b.date === today);
  const todaySales = todayBills.reduce((sum, b) => sum + b.totalAmount, 0);
  const todayProfit = todayBills.reduce((sum, b) => sum + b.profitAmount, 0);
  const totalCredit = shops.reduce((sum, s) => sum + (s.balance || 0), 0);
  const netCash = cashLogs.reduce((sum, c) => c.type === 'IN' ? sum + c.amount : sum - c.amount, 0);

  const totalInUnits = stockMoves.filter(m => m.type === 'IN').reduce((sum, m) => sum + m.qty, 0);
  const totalOutUnits = stockMoves.filter(m => m.type === 'OUT').reduce((sum, m) => sum + m.qty, 0);
  const totalSalesUnits = bills.reduce((sum, b) => sum + b.items.reduce((s2, it) => s2 + it.qty, 0), 0);

  document.getElementById('stat-stock-in').textContent = `+${totalInUnits}`;
  document.getElementById('stat-stock-out').textContent = `-${totalOutUnits}`;
  document.getElementById('stat-stock-sales').textContent = `${totalSalesUnits}`;

  document.getElementById('dash-today-sales').textContent = `₹${todaySales}`;
  document.getElementById('dash-today-profit').textContent = `₹${todayProfit}`;
  document.getElementById('dash-total-credit').textContent = `₹${totalCredit}`;
  document.getElementById('dash-net-cash').textContent = `₹${netCash}`;

  const lowItems = products.filter(p => p.qty <= p.minAlert);
  document.getElementById('low-stock-count').textContent = lowItems.length;
  const lowContainer = document.getElementById('low-stock-list');
  lowContainer.innerHTML = lowItems.length === 0 
    ? '<p class="empty-msg">OK</p>' 
    : lowItems.map(p => `<div class="list-item"><h4>${p.name}</h4><span class="badge badge-danger">${p.qty}</span></div>`).join('');

  renderStockMoves();
  renderStockList();
  populateDropdowns();
  renderRecentBills();
  renderLedgerList();
}

function syncEntityToCloud(action, payload) {
  if (!settings.gasUrl) return;
  fetch(settings.gasUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, payload })
  }).catch(() => {});
}
