// ================= GOOGLE APPS SCRIPT INTEGRATION =================
const GAS_URL = 'https://script.google.com/macros/s/AKfycbxMH_8bwK1AnooitVrvQMY0v882wlbXp8dEPJZhIUA6g--9BjL_e8TWfOh1GmLp-Y2caQ/exec'; // User's Google Apps Script Web App URL

const blobToBase64 = (blob) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
    });
};

async function uploadToDrive(blob, filename) {
    if (GAS_URL === 'PLACEHOLDER_GAS_URL') return null;
    showToast('Uploading to Drive silently...');
    try {
        const base64Data = await blobToBase64(blob);
        const res = await fetch(GAS_URL, {
            method: 'POST',
            body: JSON.stringify({
                filename: filename,
                mimeType: 'application/pdf',
                base64: base64Data
            })
        });
        const data = await res.json();
        if (data.url) {
            showToast('PDF Saved to Drive!');
            return data.url;
        } else {
            throw new Error(data.error || "Upload failed");
        }
    } catch(err) {
        console.error(err);
        showToast('Drive Upload Failed', true);
        return null;
    }
}

// State
let inventory = JSON.parse(localStorage.getItem('bakery_inventory')) || [];
let billItems = [];
let salesHistory = JSON.parse(localStorage.getItem('bakery_sales_history')) || [];
let currentInvoiceNo = localStorage.getItem('bakery_invoice_no') || 1000;

// DOM Elements
const tabs = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const billingFooter = document.getElementById('billing-footer');

const invForm = document.getElementById('inventory-form');
const catalogList = document.getElementById('catalog-list');

const itemForm = document.getElementById('item-form');
const itemsList = document.getElementById('items-list');
const totalAmountEl = document.getElementById('total-amount');
const toastEl = document.getElementById('toast');

// Utilities
const showToast = (msg, isErr = false) => {
    toastEl.textContent = msg;
    toastEl.style.backgroundColor = isErr ? 'var(--danger-color)' : '#333';
    toastEl.classList.add('show');
    setTimeout(() => toastEl.classList.remove('show'), 3000);
};

// Tab Switching
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tabContents.forEach(c => c.style.display = 'none');
        
        tab.classList.add('active');
        document.getElementById(tab.dataset.tab).style.display = 'block';
        
        if(tab.dataset.tab === 'billing-tab') {
            billingFooter.style.display = 'block';
            populateBillSelect();
        } else if(tab.dataset.tab === 'inventory-tab') {
            billingFooter.style.display = 'none';
            renderCatalog();
        } else if(tab.dataset.tab === 'dashboard-tab') {
            billingFooter.style.display = 'none';
            if (typeof renderDashboard === 'function') renderDashboard();
        } else {
            billingFooter.style.display = 'none';
        }
    });
});


// ================= INVENTORY LOGIC =================
const renderCatalog = () => {
    catalogList.innerHTML = '';
    inventory.forEach((item, index) => {
        catalogList.innerHTML += `
            <tr>
                <td>${item.sku}</td>
                <td>${item.name}</td>
                <td>${item.packSize}${item.uom}</td>
                <td>${item.stock}</td>
                <td>₹${parseFloat(item.mrp).toFixed(2)}</td>
                <td>
                    <button class="btn-icon" onclick="editItem(${index})" style="display:inline; padding: 2px; color: var(--primary-color);" title="Edit">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="btn-icon" onclick="deleteCatalogItem(${index})" style="display:inline; padding: 2px; color: var(--danger-color);" title="Delete">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                </td>
            </tr>
        `;
    });
};

window.editItem = (index) => {
    const item = inventory[index];
    document.getElementById('inv-sku').value = item.sku;
    document.getElementById('inv-name').value = item.name;
    document.getElementById('inv-category').value = item.category;
    document.getElementById('inv-packsize').value = item.packSize;
    document.getElementById('inv-uom').value = item.uom;
    document.getElementById('inv-mrp').value = item.mrp;
    document.getElementById('inv-sp').value = item.sp;
    document.getElementById('inv-hsn').value = item.hsn;
    document.getElementById('inv-gst').value = item.gst;
    document.getElementById('inv-stock').value = item.stock;
    document.getElementById('inv-reorder').value = item.reorder;
    document.getElementById('inv-batch').value = item.batch;
    document.getElementById('inv-dom').value = item.dom;
    document.getElementById('inv-expiry').value = item.expiry;
    
    showToast('Editing ' + item.name);
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.deleteCatalogItem = (index) => {
    if(confirm('Are you sure you want to delete ' + inventory[index].name + '?')) {
        inventory.splice(index, 1);
        localStorage.setItem('bakery_inventory', JSON.stringify(inventory));
        renderCatalog();
        showToast('Item deleted.');
    }
};

window.clearAllInventory = () => {
    if(confirm('WARNING: Are you sure you want to completely clear the catalog? This will delete all products from your inventory. This cannot be undone.')) {
        inventory = [];
        localStorage.setItem('bakery_inventory', JSON.stringify(inventory));
        renderCatalog();
        showToast('Inventory cleared successfully.');
    }
};
invForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const newItem = {
        sku: document.getElementById('inv-sku').value,
        name: document.getElementById('inv-name').value,
        category: document.getElementById('inv-category').value,
        packSize: document.getElementById('inv-packsize').value,
        uom: document.getElementById('inv-uom').value,
        mrp: parseFloat(document.getElementById('inv-mrp').value),
        sp: parseFloat(document.getElementById('inv-sp').value),
        hsn: document.getElementById('inv-hsn').value,
        gst: parseFloat(document.getElementById('inv-gst').value),
        stock: parseInt(document.getElementById('inv-stock').value),
        reorder: parseInt(document.getElementById('inv-reorder').value),
        batch: document.getElementById('inv-batch').value,
        dom: document.getElementById('inv-dom').value,
        expiry: document.getElementById('inv-expiry').value
    };
    
    // Check if SKU exists
    const existingIndex = inventory.findIndex(i => i.sku === newItem.sku);
    if(existingIndex >= 0) {
        inventory[existingIndex] = newItem;
        showToast('Item updated in catalog!');
    } else {
        inventory.push(newItem);
        showToast('New item added to catalog!');
    }
    
    localStorage.setItem('bakery_inventory', JSON.stringify(inventory));
    invForm.reset();
    renderCatalog();
});

// ================= BILLING LOGIC =================
const billProductSelect = document.getElementById('bill-product-select');
const billVariantSelect = document.getElementById('bill-variant-select');
const billDiscountEl = document.getElementById('bill-discount');
const displaySubtotal = document.getElementById('display-subtotal');
const displayDiscount = document.getElementById('display-discount');
const displayTax = document.getElementById('display-tax');

const getBaseName = (name) => name.replace(/\s*\([^)]+\)\s*$/, '').trim();

const populateBillSelect = () => {
    billProductSelect.innerHTML = '<option value="" disabled selected>Choose a product...</option>';
    const uniqueNames = [...new Set(inventory.map(item => getBaseName(item.name)))];
    uniqueNames.forEach(name => {
        billProductSelect.innerHTML += `<option value="${name}">${name}</option>`;
    });
    billVariantSelect.innerHTML = '<option value="" disabled selected>Select size...</option>';
    billVariantSelect.disabled = true;
};

if(billProductSelect) {
    billProductSelect.addEventListener('change', (e) => {
        const selectedName = e.target.value;
        const variants = inventory.filter(i => getBaseName(i.name) === selectedName);
        billVariantSelect.innerHTML = '<option value="" disabled selected>Select size...</option>';
        variants.forEach(v => {
            billVariantSelect.innerHTML += `<option value="${v.sku}">${v.packSize}${v.uom} - ₹${v.mrp}</option>`;
        });
        billVariantSelect.disabled = false;
    });
}

if(billDiscountEl) {
    billDiscountEl.addEventListener('input', () => {
        updateTotal();
    });
}

const renderBillItems = () => {
    itemsList.innerHTML = '';
    if (billItems.length === 0) {
        itemsList.innerHTML = '<div class="empty-state">No items added yet</div>';
        return;
    }

    billItems.forEach((item, index) => {
        itemsList.innerHTML += `
            <li class="bill-item">
                <div class="item-info">
                    <span class="item-title">${item.name} (${item.packSize}${item.uom})</span>
                    <span class="item-calc">${item.qty} x ₹${item.sp.toFixed(2)} + ${item.gst}% GST</span>
                </div>
                <span class="item-total">₹${item.total.toFixed(2)}</span>
                <button class="btn-icon" onclick="removeItem(${index})">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
            </li>
        `;
    });
};

const updateTotal = () => {
    let rawSubtotal = 0;
    billItems.forEach(item => {
        rawSubtotal += item.sp * item.qty;
    });

    const discountPercent = parseFloat(document.getElementById('bill-discount').value) || 0;
    const discountFactor = discountPercent / 100;
    const discountAmount = rawSubtotal * discountFactor;

    let finalTax = 0;
    let finalAmount = 0;

    billItems.forEach(item => {
        const basePrice = item.sp;
        const baseAmt = basePrice * item.qty;
        const discountedBaseAmt = baseAmt * (1 - discountFactor);
        const taxAmt = discountedBaseAmt * (item.gst / 100);
        
        finalTax += taxAmt;
        finalAmount += discountedBaseAmt + taxAmt;
    });

    displaySubtotal.textContent = `₹${rawSubtotal.toFixed(2)}`;
    displayDiscount.textContent = `-₹${discountAmount.toFixed(2)}`;
    displayTax.textContent = `₹${finalTax.toFixed(2)}`;
    totalAmountEl.textContent = `₹${finalAmount.toFixed(2)}`;
};

itemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const sku = billVariantSelect.value;
    const qty = parseInt(document.getElementById('item-qty').value);
    
    if(!sku || qty <= 0) return showToast('Select an item and valid quantity.', true);
    
    addItemToBill(sku, qty);
    
    document.getElementById('item-qty').value = 1;
    billProductSelect.value = '';
    billVariantSelect.innerHTML = '<option value="" disabled selected>Select size...</option>';
    billVariantSelect.disabled = true;
});

// Helper to add item by SKU to bill
const addItemToBill = (sku, qty) => {
    const invItem = inventory.find(i => i.sku === sku);
    if (!invItem) return showToast('Item not found in inventory.', true);
    if (invItem.stock < qty) return showToast(`Insufficient stock! Only ${invItem.stock} left.`, true);
    
    // Check if already in bill
    const existingBillItem = billItems.find(i => i.sku === sku);
    if (existingBillItem) {
        if (invItem.stock < existingBillItem.qty + qty) return showToast(`Insufficient stock!`, true);
        existingBillItem.qty += qty;
        existingBillItem.total = existingBillItem.qty * existingBillItem.sp;
        existingBillItem.gst = 5; // Force 5%
    } else {
        billItems.push({
            ...invItem,
            gst: 5, // Force 5%
            qty,
            total: qty * invItem.sp // Using SP instead of MRP since SP is the selling price
        });
    }
    
    renderBillItems();
    updateTotal();
};

// Barcode Scanner Integration
const barcodeInput = document.getElementById('barcode-scan');
if (barcodeInput) {
    barcodeInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const sku = barcodeInput.value.trim();
            if (sku) {
                addItemToBill(sku, 1);
                barcodeInput.value = ''; // Clear for next scan
            }
        }
    });
}

// Camera Scanner Integration
let html5QrcodeScanner = null;
const scannerModal = document.getElementById('scanner-modal');
const startCameraBtn = document.getElementById('start-camera-scan-btn');
const closeScannerBtn = document.getElementById('close-scanner-btn');

if (startCameraBtn && scannerModal) {
    startCameraBtn.addEventListener('click', () => {
        scannerModal.classList.add('show');
        
        html5QrcodeScanner = new Html5QrcodeScanner(
            "reader",
            { fps: 10, qrbox: {width: 250, height: 250} },
            /* verbose= */ false
        );
        
        html5QrcodeScanner.render(onScanSuccess, onScanFailure);
    });
    
    closeScannerBtn.addEventListener('click', () => {
        if (html5QrcodeScanner) {
            html5QrcodeScanner.clear().catch(error => {
                console.error("Failed to clear html5QrcodeScanner. ", error);
            });
            html5QrcodeScanner = null;
        }
        scannerModal.classList.remove('show');
    });
}

function onScanSuccess(decodedText, decodedResult) {
    // Stop scanning after 1 success to avoid double-scans
    if (html5QrcodeScanner) {
        html5QrcodeScanner.clear();
        html5QrcodeScanner = null;
    }
    scannerModal.classList.remove('show');
    
    // Fill the input and add to bill
    if (barcodeInput) barcodeInput.value = decodedText;
    addItemToBill(decodedText, 1);
    
    // Play a subtle success beep
    const context = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = 800;
    oscillator.connect(context.destination);
    oscillator.start();
    setTimeout(() => oscillator.stop(), 100);
}

function onScanFailure(error) {
    // handle scan failure, usually better to ignore and keep scanning
}

window.removeItem = (index) => {
    billItems.splice(index, 1);
    renderBillItems();
    updateTotal();
};

// ================= RECEIPT & PDF LOGIC =================
function numberToWords(num) {
    if (num === 0) return 'Zero';
    const a = ['','One ','Two ','Three ','Four ', 'Five ','Six ','Seven ','Eight ','Nine ','Ten ','Eleven ','Twelve ','Thirteen ','Fourteen ','Fifteen ','Sixteen ','Seventeen ','Eighteen ','Nineteen '];
    const b = ['', '', 'Twenty','Thirty','Forty','Fifty', 'Sixty','Seventy','Eighty','Ninety'];
    const n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n) return '';
    let str = '';
    str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'Crore ' : '';
    str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'Lakh ' : '';
    str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'Thousand ' : '';
    str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'Hundred ' : '';
    str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) : '';
    return str.trim();
}

const generatePDF = (invoiceNo) => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
    const now = new Date();
    
    const phone = document.getElementById('customer-phone').value.trim();
    const nameInput = document.getElementById('customer-name').value.trim();
    const addressInput = document.getElementById('customer-address').value.trim();
    const customerName = nameInput || (phone ? "Customer" : "Cash Walk-in");
    const contactNo = phone || 'N/A';
    
    // Header
    doc.setFontSize(20);
    doc.setFont("times", "bold");
    doc.text("Tax Invoice", 105, 15, { align: "center" });
    
    // Store Info
    doc.setFontSize(14);
    doc.text("999 Home Foods", 15, 25);
    doc.setFontSize(10);
    doc.setFont("times", "normal");
    doc.text("171/1a trichi Chennai main road , Villupuram", 15, 30);
    doc.text("Tamil Nadu 600062 India", 15, 35);
    doc.setFont("times", "bold");
    doc.text("Ph: 7092173773    GSTIN: 33BINPS4466C1Z3", 15, 40);
    
    // Add Logo
    try {
        const logoImg = document.getElementById('bill-logo');
        if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
            const ratio = logoImg.naturalWidth / logoImg.naturalHeight;
            const logoWidth = 35;
            const logoHeight = logoWidth / ratio;
            doc.addImage(logoImg, 'PNG', 160, 10, logoWidth, logoHeight);
        }
    } catch (e) {
        console.warn("Could not add logo", e);
    }
    
    // Customer & Invoice Details
    doc.autoTable({
        startY: 45,
        theme: 'plain',
        styles: { font: 'times', fontSize: 10, cellPadding: 2, lineColor: [0, 0, 0], lineWidth: 0.2 },
        body: [
            [
                { content: `Bill To:\n${customerName}\nContact No: ${contactNo}${addressInput ? `\nAddress: ${addressInput}` : ''}`, styles: { fontStyle: 'bold' } },
                { content: `Invoice Details:\nNo: ${invoiceNo}\nDate: ${now.toLocaleDateString('en-IN')}\nTime: ${now.toLocaleTimeString('en-IN', {hour: '2-digit', minute:'2-digit'})}\nPlace Of Supply: 33-Tamil Nadu`, styles: { fontStyle: 'bold' } }
            ]
        ]
    });

    let netTotal = 0;
    let totalTaxAmt = 0;
    let rawSubtotal = 0;
    let gstSummary = {};
    
    const discountPercent = parseFloat(document.getElementById('bill-discount').value) || 0;
    const discountFactor = discountPercent / 100;
    
    // Calculate raw subtotal first
    billItems.forEach((item) => {
        rawSubtotal += item.sp * item.qty;
    });
    
    const totalDiscountAmount = rawSubtotal * discountFactor;
    
    const tableBody = billItems.map((item, index) => {
        const basePrice = item.sp;
        const baseAmt = basePrice * item.qty;
        const discountedBaseAmt = baseAmt * (1 - discountFactor);
        const taxAmt = discountedBaseAmt * (item.gst / 100);
        
        const lineTotal = discountedBaseAmt + taxAmt;
        netTotal += lineTotal;
        totalTaxAmt += taxAmt;
        
        if(!gstSummary[item.gst]) gstSummary[item.gst] = { taxable: 0, tax: 0 };
        gstSummary[item.gst].taxable += discountedBaseAmt;
        gstSummary[item.gst].tax += taxAmt;
        
        return [
            index + 1,
            item.name,
            item.sku,
            item.mrp.toFixed(2),
            item.qty,
            `${item.packSize}${item.uom}`,
            basePrice.toFixed(2),
            `${taxAmt.toFixed(2)} (${item.gst}%)`,
            lineTotal.toFixed(2)
        ];
    });
    
    doc.autoTable({
        startY: doc.lastAutoTable.finalY + 5,
        head: [['#', 'Item name', 'SKU', 'MRP(Rs)', 'Qty', 'Unit', 'Price(Rs)', 'GST(Rs)', 'Amount(Rs)']],
        body: tableBody,
        theme: 'grid',
        headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', lineColor: [0,0,0], lineWidth: 0.2, halign: 'center' },
        styles: { font: 'times', fontSize: 9, lineColor: [0, 0, 0], lineWidth: 0.2 },
        columnStyles: { 1: { halign: 'left' } },
        bodyStyles: { halign: 'center' }
    });
    
    
    const taxBody = Object.entries(gstSummary).map(([rate, data]) => {
        const halfTax = (data.tax / 2).toFixed(2);
        const halfRateStr = rate == 0 ? '' : ` (${(parseFloat(rate) / 2).toFixed(1)}%)`;
        return [`${rate}%`, data.taxable.toFixed(2), `${halfTax}${halfRateStr}`, `${halfTax}${halfRateStr}`];
    });
    
    const currentY = doc.lastAutoTable.finalY + 5;
    
    // Tax Summary Table
    if (taxBody.length > 0) {
        doc.autoTable({
            startY: currentY,
            head: [['Rate', 'Taxable', 'CGST', 'SGST']],
            body: taxBody,
            theme: 'grid',
            tableWidth: 100,
            headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold', lineColor: [0,0,0], lineWidth: 0.2, halign: 'center' },
            styles: { font: 'times', fontSize: 8, lineColor: [0, 0, 0], lineWidth: 0.2, halign: 'right' }
        });
    }

    // Totals
    doc.setFontSize(10);
    doc.setFont("times", "normal");
    let yOffset = currentY + 5;
    
    doc.text(`Sub Total: ${rawSubtotal.toFixed(2)}`, 195, yOffset, { align: 'right' });
    yOffset += 5;
    if (totalDiscountAmount > 0) {
        doc.text(`Discount (${discountPercent}%): -${totalDiscountAmount.toFixed(2)}`, 195, yOffset, { align: 'right' });
        yOffset += 5;
    }
    
    const rounded = Math.round(netTotal);
    const roundOffAmt = rounded - netTotal;
    
    doc.text(`Tax Amount: ${totalTaxAmt.toFixed(2)}`, 195, yOffset, { align: 'right' });
    yOffset += 5;
    doc.text(`Round Off: ${roundOffAmt.toFixed(2)}`, 195, yOffset, { align: 'right' });
    yOffset += 5;
    doc.setFont("times", "bold");
    doc.text(`Total: ${rounded.toFixed(2)}`, 195, yOffset, { align: 'right' });
    
    // Words and Payment
    const finalY = doc.lastAutoTable ? Math.max(doc.lastAutoTable.finalY, currentY + 20) : currentY + 20;
    
    doc.autoTable({
        startY: finalY + 5,
        theme: 'plain',
        styles: { font: 'times', fontSize: 9, cellPadding: 2, lineColor: [0, 0, 0], lineWidth: 0.2 },
        body: [
            [{ content: `Invoice Amount in Words:\n${numberToWords(rounded)} Rupees only`, styles: { fontStyle: 'bold' } }],
            [`Received: ${rounded.toFixed(2)}    Balance: 0.00`],
            [{ content: `Payment Mode:\n${document.getElementById('payment-mode').value}`, styles: { fontStyle: 'bold' } }]
        ]
    });
    
    // Footer
    doc.autoTable({
        startY: doc.lastAutoTable.finalY + 5,
        theme: 'plain',
        styles: { font: 'times', fontSize: 9, cellPadding: 2, lineColor: [0, 0, 0], lineWidth: 0.2 },
        body: [
            [
                { content: `Terms & Conditions:\nThanks for doing business with us!`, styles: { fontStyle: 'bold', valign: 'top' } },
                { content: `For 999 Home Foods:\n\n\n\nAuthorized Signatory`, styles: { fontStyle: 'bold', halign: 'center', valign: 'bottom', minCellHeight: 25 } }
            ]
        ]
    });

    return doc;
};

document.getElementById('generate-bill-btn').addEventListener('click', async () => {
    try {
        if (billItems.length === 0) return showToast('Bill is empty!', true);
        
        // Deduct Stock
        inventory.forEach(invItem => {
            const billed = billItems.find(b => b.sku === invItem.sku);
            if(billed) invItem.stock -= billed.qty;
        });
        localStorage.setItem('bakery_inventory', JSON.stringify(inventory));
        
        // Save to Sales History
        const total = billItems.reduce((sum, item) => sum + item.total, 0);
        salesHistory.push({
            invoiceNo: currentInvoiceNo,
            date: new Date().toISOString(),
            customerPhone: document.getElementById('customer-phone').value.trim(),
            totalAmount: total,
            itemsCount: billItems.reduce((sum, item) => sum + item.qty, 0)
        });
        localStorage.setItem('bakery_sales_history', JSON.stringify(salesHistory));
        
        const invoiceString = `9000${currentInvoiceNo}`;
        let driveLink = null;
        
        if (GAS_URL !== 'PLACEHOLDER_GAS_URL') {
            const doc = generatePDF(invoiceString);
            const pdfBlob = doc.output('blob');
            driveLink = await uploadToDrive(pdfBlob, `${invoiceString}-invoice.pdf`);
        }

        // Increment Invoice
        currentInvoiceNo++;
        localStorage.setItem('bakery_invoice_no', currentInvoiceNo);
        
        const phone = document.getElementById('customer-phone').value.trim();
        // If they provided a phone, OR if a drive link was created, trigger the WhatsApp window
        if (phone || driveLink) {
            window.tempDriveLink = driveLink;
            document.getElementById('share-wa-btn').click();
        }

        showToast('Bill Saved! Stock updated.');
        billItems = [];
        document.getElementById('customer-phone').value = '';
        renderBillItems();
        updateTotal();
        populateBillSelect();
    } catch(err) {
        showToast('Error: ' + err.message, true);
        console.error(err);
    }
});

document.getElementById('download-pdf-btn').addEventListener('click', () => {
    if (billItems.length === 0) return showToast('Add items before PDF.', true);
    
    const invoiceString = `9000${currentInvoiceNo}`;
    const doc = generatePDF(invoiceString);
    doc.save(`${invoiceString}-invoice.pdf`);
    showToast('PDF Downloaded');
});

document.getElementById('share-wa-btn').addEventListener('click', () => {
    if (billItems.length === 0) return showToast('Add items before sharing.', true);
    let phone = document.getElementById('customer-phone').value.trim();
    let name = document.getElementById('customer-name').value.trim() || (phone ? "Customer" : "Cash Walk-in");
    let address = document.getElementById('customer-address').value.trim();
    let discountPercent = parseFloat(document.getElementById('bill-discount').value) || 0;
    
    let text = `999 Home Foods\n------------------\n`;
    text += `Name: ${name}\n`;
    if(phone) text += `Phone: ${phone}\n`;
    if(address) text += `Address: ${address}\n`;
    text += `------------------\n`;
    
    let rawSubtotal = 0;
    let taxAmt = 0;
    billItems.forEach(i => {
        let lineBase = i.sp * i.qty;
        let lineDiscount = lineBase * (discountPercent / 100);
        let lineTax = (lineBase - lineDiscount) * (i.gst / 100);
        let lineFinal = (lineBase - lineDiscount) + lineTax;
        
        text += `${i.name} (${i.packSize}${i.uom}) x ${i.qty} = ₹${lineFinal.toFixed(2)}\n`;
        rawSubtotal += lineBase;
        taxAmt += lineTax;
    });
    
    let discountAmt = rawSubtotal * (discountPercent / 100);
    let netTotal = (rawSubtotal - discountAmt) + taxAmt;
    let rounded = Math.round(netTotal);
    
    text += `------------------\n`;
    text += `Sub Total: ₹${rawSubtotal.toFixed(2)}\n`;
    if(discountPercent > 0) text += `Discount (${discountPercent}%): -₹${discountAmt.toFixed(2)}\n`;
    text += `Tax (GST): ₹${taxAmt.toFixed(2)}\n`;
    text += `Total Amount: ₹${rounded.toFixed(2)}\n\n`;
    
    if (window.tempDriveLink) {
        text += `You can check your invoice here:\n${window.tempDriveLink}\n\n`;
        window.tempDriveLink = null;
    }
    
    text += `Thank you!`;
    
    let url;
    let cleanPhone = phone ? phone.replace(/\D/g, '') : '';
    if (cleanPhone) {
        if (cleanPhone.length === 10) {
            cleanPhone = '91' + cleanPhone;
        }
        url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
    } else {
        url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    }
    
    window.open(url, '_blank');
});

document.getElementById('share-email-btn').addEventListener('click', () => {
    if (billItems.length === 0) return showToast('Add items before sharing.', true);
    let name = document.getElementById('customer-name').value.trim() || "Customer";
    let phone = document.getElementById('customer-phone').value.trim();
    let address = document.getElementById('customer-address').value.trim();
    let discountPercent = parseFloat(document.getElementById('bill-discount').value) || 0;

    let text = `999 Home Foods\n------------------\n`;
    text += `Name: ${name}\n`;
    if(phone) text += `Phone: ${phone}\n`;
    if(address) text += `Address: ${address}\n`;
    text += `------------------\n`;
    
    let rawSubtotal = 0;
    let taxAmt = 0;
    billItems.forEach(i => {
        let lineBase = i.sp * i.qty;
        let lineDiscount = lineBase * (discountPercent / 100);
        let lineTax = (lineBase - lineDiscount) * (i.gst / 100);
        let lineFinal = (lineBase - lineDiscount) + lineTax;
        
        text += `${i.name} (${i.packSize}${i.uom}) x ${i.qty} = ₹${lineFinal.toFixed(2)}\n`;
        rawSubtotal += lineBase;
        taxAmt += lineTax;
    });
    
    let discountAmt = rawSubtotal * (discountPercent / 100);
    let netTotal = (rawSubtotal - discountAmt) + taxAmt;
    let rounded = Math.round(netTotal);
    
    text += `------------------\n`;
    text += `Sub Total: ₹${rawSubtotal.toFixed(2)}\n`;
    if(discountPercent > 0) text += `Discount (${discountPercent}%): -₹${discountAmt.toFixed(2)}\n`;
    text += `Tax (GST): ₹${taxAmt.toFixed(2)}\n`;
    text += `Total Amount: ₹${rounded.toFixed(2)}\n\n`;

    if (window.tempDriveLink) {
        text += `You can check your invoice here:\n${window.tempDriveLink}\n\n`;
    }
    text += `Thank you!`;
    
    window.location.href = `mailto:?subject=Bakery Bill&body=${encodeURIComponent(text)}`;
});

// Export CSV Logic
const exportBtn = document.getElementById('export-csv-btn');
if (exportBtn) {
    exportBtn.addEventListener('click', () => {
        if (salesHistory.length === 0) return showToast('No sales history to export.', true);
        
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Invoice No,Date,Customer Phone,Items Count,Total Amount\n";
        
        salesHistory.forEach(sale => {
            const date = new Date(sale.date).toLocaleString();
            const row = `${sale.invoiceNo},"${date}",${sale.customerPhone || 'N/A'},${sale.itemsCount},${sale.totalAmount.toFixed(2)}`;
            csvContent += row + "\n";
        });
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "bakery_sales_report.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('CSV Downloaded!');
    });
}

// ================= DASHBOARD LOGIC =================
let dailySalesChart = null;
let weeklySalesChart = null;
let monthlySalesChart = null;

const renderDashboard = () => {
    const today = new Date();
    today.setHours(0,0,0,0);
    
    // Aggregation maps
    const dailyMap = {};
    const weeklyMap = {};
    const monthlyMap = {};
    
    let totalToday = 0;
    let totalWeek = 0;
    let totalMonth = 0;
    
    // Start of week (Sunday)
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    
    // Start of month
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    salesHistory.forEach(sale => {
        const saleDate = new Date(sale.date);
        const dayStr = saleDate.toISOString().split('T')[0];
        const monthStr = saleDate.toLocaleString('default', { month: 'short', year: 'numeric' });
        
        // Get week string
        const d = new Date(saleDate);
        d.setHours(0,0,0,0);
        d.setDate(d.getDate() - d.getDay()); // Sunday of that week
        const weekStr = d.toISOString().split('T')[0];

        // Daily map
        dailyMap[dayStr] = (dailyMap[dayStr] || 0) + sale.totalAmount;
        // Weekly map
        weeklyMap[weekStr] = (weeklyMap[weekStr] || 0) + sale.totalAmount;
        // Monthly map
        monthlyMap[monthStr] = (monthlyMap[monthStr] || 0) + sale.totalAmount;
        
        // Today
        const saleDay = new Date(saleDate);
        saleDay.setHours(0,0,0,0);
        if (saleDay.getTime() === today.getTime()) totalToday += sale.totalAmount;
        if (saleDay.getTime() >= startOfWeek.getTime()) totalWeek += sale.totalAmount;
        if (saleDay.getTime() >= startOfMonth.getTime()) totalMonth += sale.totalAmount;
    });

    document.getElementById('dash-today-sales').innerText = `₹${totalToday.toFixed(2)}`;
    document.getElementById('dash-week-sales').innerText = `₹${totalWeek.toFixed(2)}`;
    document.getElementById('dash-month-sales').innerText = `₹${totalMonth.toFixed(2)}`;

    // Prepare chart data (Last 7 days for daily)
    const last7Days = [];
    for(let i=6; i>=0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        last7Days.push(d.toISOString().split('T')[0]);
    }
    const dailyData = last7Days.map(d => dailyMap[d] || 0);

    // Prepare chart data (Last 4 weeks for weekly)
    const last4Weeks = [];
    for(let i=3; i>=0; i--) {
        const d = new Date(startOfWeek);
        d.setDate(startOfWeek.getDate() - (i * 7));
        last4Weeks.push(d.toISOString().split('T')[0]);
    }
    const weeklyData = last4Weeks.map(w => weeklyMap[w] || 0);

    // Prepare chart data (Months of current year)
    const monthLabels = [];
    const monthlyData = [];
    for(let i=0; i<=today.getMonth(); i++) {
        const d = new Date(today.getFullYear(), i, 1);
        const mStr = d.toLocaleString('default', { month: 'short', year: 'numeric' });
        monthLabels.push(mStr);
        monthlyData.push(monthlyMap[mStr] || 0);
    }

    const commonOptions = {
        responsive: true,
        plugins: {
            legend: { display: false }
        },
        scales: {
            y: { beginAtZero: true }
        }
    };

    // Render Daily Chart
    if(dailySalesChart) dailySalesChart.destroy();
    dailySalesChart = new Chart(document.getElementById('dailySalesChart'), {
        type: 'bar',
        data: {
            labels: last7Days,
            datasets: [{
                label: 'Sales (₹)',
                data: dailyData,
                backgroundColor: 'rgba(52, 211, 153, 0.6)',
                borderColor: '#10b981',
                borderWidth: 1
            }]
        },
        options: commonOptions
    });

    // Render Weekly Chart
    if(weeklySalesChart) weeklySalesChart.destroy();
    weeklySalesChart = new Chart(document.getElementById('weeklySalesChart'), {
        type: 'bar',
        data: {
            labels: last4Weeks.map(w => 'Week of ' + w),
            datasets: [{
                label: 'Sales (₹)',
                data: weeklyData,
                backgroundColor: 'rgba(96, 165, 250, 0.6)',
                borderColor: '#3b82f6',
                borderWidth: 1
            }]
        },
        options: commonOptions
    });

    // Render Monthly Chart
    if(monthlySalesChart) monthlySalesChart.destroy();
    monthlySalesChart = new Chart(document.getElementById('monthlySalesChart'), {
        type: 'line',
        data: {
            labels: monthLabels,
            datasets: [{
                label: 'Sales (₹)',
                data: monthlyData,
                backgroundColor: 'rgba(167, 139, 250, 0.2)',
                borderColor: '#8b5cf6',
                borderWidth: 2,
                fill: true,
                tension: 0.3
            }]
        },
        options: commonOptions
    });
};

// Init
populateBillSelect();
renderCatalog();
// ================= CSV IMPORT LOGIC =================
document.getElementById('import-csv-btn')?.addEventListener('click', () => {
    const fileInput = document.getElementById('csv-upload');
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
        showToast('Please select a CSV file first.', true);
        return;
    }
    
    const file = fileInput.files[0];
    const reader = new FileReader();
    
    reader.onload = function(e) {
        const text = e.target.result;
        const lines = text.split('\n');
        
        let currentProductName = '';
        let importedCount = 0;
        
        // Start from line 1 to skip header
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;
            
            // Split by comma
            const parts = line.split(',');
            const handleId = parts[0]?.trim() || '';
            const fieldType = parts[1]?.trim() || '';
            const name = parts[2]?.trim() || '';
            let sku = parts[3]?.trim() || '';
            const price = parseFloat(parts[4]) || 0;
            const weight = parts[5]?.trim() || '';
            
            if (fieldType === 'Product') {
                if (name) currentProductName = name;
                if (!sku) sku = handleId.toUpperCase() + '-BASE';
            } else if (fieldType === 'Variant') {
                if (!sku) sku = handleId.toUpperCase() + '-' + weight;
            } else {
                continue; // unknown field type
            }
            
            const finalName = fieldType === 'Variant' ? currentProductName + ' (' + weight + 'g)' : currentProductName;
            
            // Check if sku already exists
            const existingIndex = inventory.findIndex(item => item.sku === sku);
            
            const parsedItem = {
                sku: sku,
                name: finalName,
                category: 'Uncategorized',
                packSize: weight,
                uom: 'g',
                mrp: price,
                sp: price,
                hsn: '',
                gst: '0',
                stock: 100, // default stock
                reorder: 10,
                batch: '',
                dom: '',
                expiry: ''
            };
            
            if (existingIndex >= 0) {
                // Update
                inventory[existingIndex] = { ...inventory[existingIndex], ...parsedItem };
            } else {
                // Add
                inventory.push(parsedItem);
            }
            importedCount++;
        }
        
        localStorage.setItem('bakery_inventory', JSON.stringify(inventory));
        renderCatalog();
        showToast('Successfully imported ' + importedCount + ' items!');
        fileInput.value = ''; // reset
    };
    
    reader.readAsText(file);
});

// --- LIVE CATALOG FETCHING ---
async function fetchLiveCatalog() {
    try {
        const SHEET_CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQdWJlKhciOOR3prkYAkwdgCx202tiOTDcMNV8RcqFz7BItKsyQcfsohuij9N9FkuTjwHGS8b3BPSXP/pub?output=csv';
        const response = await fetch(SHEET_CSV_URL + '&t=' + new Date().getTime());
        const csvText = await response.text();
        
        const lines = csvText.split(/\r?\n/);
        if (lines.length > 1) {
            let currentProductName = '';
            let importedCount = 0;
            
            for (let i = 1; i < lines.length; i++) {
                let line = lines[i].trim();
                if (!line) continue;
                
                // Basic CSV split handling commas
                let parts = line.split(',');
                let handleId = parts[0];
                let fieldType = parts[1];
                let name = parts[2];
                let sku = parts[3];
                let priceStr = parts[4] || '0';
                let weight = parts[5];
                
                if (!handleId && !name) continue;
                
                const price = parseFloat(String(priceStr).replace(/[^0-9.]/g, '')) || 0;
                
                if (name) currentProductName = name;
                
                if (fieldType === 'Product') {
                    if (!sku) sku = handleId.toUpperCase() + '-BASE';
                } else if (fieldType === 'Variant') {
                    if (!sku) sku = handleId.toUpperCase() + '-' + weight;
                } else {
                    continue; // unknown field type
                }
                
                let numSize = weight.replace(/[^0-9.]/g, '').trim();
                let textUnit = weight.replace(/[0-9.]/g, '').trim() || 'g';
                
                const finalName = fieldType === 'Variant' ? currentProductName + ' (' + numSize + textUnit + ')' : currentProductName;
                
                const existingIndex = inventory.findIndex(inv => inv.sku === sku);
                
                const parsedItem = {
                    sku: sku,
                    name: finalName,
                    category: 'Uncategorized',
                    packSize: numSize,
                    uom: textUnit,
                    mrp: price,
                    sp: price,
                    hsn: '',
                    gst: '0',
                    stock: 100, // default stock
                    reorder: 10,
                    batch: '',
                    dom: '',
                    expiry: ''
                };
                
                if (existingIndex >= 0) {
                    inventory[existingIndex] = { ...inventory[existingIndex], ...parsedItem };
                } else {
                    inventory.push(parsedItem);
                }
                importedCount++;
            }
            
            localStorage.setItem('bakery_inventory', JSON.stringify(inventory));
            renderCatalog();
            if(typeof populateBillSelect === 'function') populateBillSelect();
            console.log('Live catalog synced from Google Sheets! Items: ' + importedCount);
        }
    } catch (e) {
        console.error('Failed to sync live catalog:', e);
    }
}

// Call on startup
document.addEventListener('DOMContentLoaded', () => {
    fetchLiveCatalog();
});

// INITIAL SETUP
if(document.querySelector('.tab-btn.active').dataset.tab === 'billing-tab') {
    billingFooter.style.display = 'block';
    if(typeof populateBillSelect === 'function') populateBillSelect();
}
