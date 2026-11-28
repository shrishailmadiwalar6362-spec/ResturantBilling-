
// KIRANA BILLING SYSTEM

let products = JSON.parse(localStorage.getItem("products")) || [];
let bills = JSON.parse(localStorage.getItem("bills")) || [];
let cart = [];

// Save data
function saveData() {
  localStorage.setItem("products", JSON.stringify(products));
  localStorage.setItem("bills", JSON.stringify(bills));
}

// Navigation
function showPage(page) {
  document.querySelectorAll(".page").forEach(p => {
    p.classList.add("hidden");
  });

  document.getElementById(page).classList.remove("hidden");

  if (page === "dashboard") updateDashboard();
  if (page === "billing") updateProductSelect();
  if (page === "products") displayProducts();
  if (page === "reports") displayReports();
}

// Add product
function addProduct() {
  const name = document.getElementById("pname").value.trim();
  const price = Number(document.getElementById("pprice").value);
  const stock = Number(document.getElementById("pstock").value);
  const tax = Number(document.getElementById("ptax").value);

  if (!name || !Number.isFinite(price) || price <= 0 ||
      !Number.isInteger(stock) || stock < 0) {
    alert("Enter valid product details");
    return;
  }

  products.push({
    id: Date.now(),
    name,
    price,
    stock,
    tax
  });

  saveData();

  document.getElementById("pname").value = "";
  document.getElementById("pprice").value = "";
  document.getElementById("pstock").value = "";

  displayProducts();
  updateProductSelect();
  updateDashboard();

  alert("Product added successfully!");
}

// Display products
function displayProducts() {
  const list = document.getElementById("productList");

  list.innerHTML = products.map(p => `
    <div class="item">
      <b>${escapeHTML(p.name)}</b><br>
      Price: ₹${p.price.toFixed(2)} |
      Stock: ${p.stock} |
      GST: ${p.tax}%
      <br>
      <button onclick="deleteProduct(${p.id})">
        Delete
      </button>
    </div>
  `).join("") || "No products available";
}

// Delete product
function deleteProduct(id) {
  if (cart.some(item => item.id === id)) {
    alert("Remove this product from the bill first.");
    return;
  }

  if (confirm("Delete this product?")) {
    products = products.filter(p => p.id !== id);
    saveData();
    displayProducts();
    updateProductSelect();
    updateDashboard();
  }
}

// Fill product dropdown
function updateProductSelect() {
  const select = document.getElementById("productSelect");

  select.innerHTML = products.map(p => `
    <option value="${p.id}">
      ${escapeHTML(p.name)} - ₹${p.price} (Stock: ${p.stock})
    </option>
  `).join("");
}

// Add item to cart
function addToCart() {
  const id = Number(document.getElementById("productSelect").value);
  const quantity = Number(document.getElementById("quantity").value);

  const product = products.find(p => p.id === id);

  if (!product || !Number.isInteger(quantity) || quantity <= 0) {
    alert("Select a product and valid quantity");
    return;
  }

  const existing = cart.find(item => item.id === id);
  const alreadyAdded = existing ? existing.quantity : 0;

  if (alreadyAdded + quantity > product.stock) {
    alert("Insufficient stock!");
    return;
  }

  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      tax: product.tax,
      quantity
    });
  }

  document.getElementById("quantity").value = 1;
  renderCart();
}

// Remove cart item
function removeCartItem(id) {
  cart = cart.filter(item => item.id !== id);
  renderCart();
}

// Safe text for HTML
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Calculate and display bill
function renderCart() {
  const gstType = document.getElementById("gstType").value;
  const discount = Number(document.getElementById("discount").value) || 0;

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  const taxable = gstType === "gst"
    ? cart.reduce((sum, item) =>
        sum + item.price * item.quantity, 0)
    : subtotal;

  const gst = gstType === "gst"
    ? cart.reduce((sum, item) =>
        sum + item.price * item.quantity * item.tax / 100, 0)
    : 0;

  const validDiscount = Math.min(
    Math.max(0, discount),
    subtotal + gst
  );

  const total = subtotal + gst - validDiscount;

  document.getElementById("cartItems").innerHTML =
    cart.map(item => `
      <div class="item">
        ${escapeHTML(item.name)}
        × ${item.quantity}
        = ₹${(item.price * item.quantity).toFixed(2)}
        <button onclick="removeCartItem(${item.id})">
          Remove
        </button>
      </div>
    `).join("") || "No products added";

  document.getElementById("billTotal").innerHTML = `
    Subtotal: ₹${subtotal.toFixed(2)}<br>
    GST: ₹${gst.toFixed(2)}<br>
    Discount: ₹${validDiscount.toFixed(2)}<br>
    Grand Total: ₹${total.toFixed(2)}
  `;
}

// Complete bill
function completeBill() {
  if (cart.length === 0) {
    alert("Please add products first");
    return;
  }

  const customer = document.getElementById("customer").value.trim();
  const phone = document.getElementById("phone").value.trim();
  const gstType = document.getElementById("gstType").value;
  const discount = Number(document.getElementById("discount").value) || 0;

  if (phone && !/^[0-9]{10}$/.test(phone)) {
    alert("Enter a valid 10-digit phone number");
    return;
  }

  for (const item of cart) {
    const product = products.find(p => p.id === item.id);
    if (!product || product.stock < item.quantity) {
      alert("Stock changed. Please check your cart.");
      return;
    }
  }

  const subtotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  const gst = gstType === "gst"
    ? cart.reduce((sum, item) =>
        sum + item.price * item.quantity * item.tax / 100, 0)
    : 0;

  const actualDiscount = Math.min(
    Math.max(0, discount), subtotal + gst
  );

  const total = subtotal + gst - actualDiscount;

  const bill = {
    billNo: "REST" + Date.now(),
    date: new Date().toLocaleString("en-IN"),
    customer: customer || "Walk-in Customer",
    phone,
    gstType,
    items: cart.map(item => ({ ...item })),
    subtotal,
    gst,
    discount: actualDiscount,
    total
  };

  // Reduce stock
  cart.forEach(item => {
    const product = products.find(p => p.id === item.id);
    product.stock -= item.quantity;
  });

  bills.push(bill);
  saveData();

  printBill(bill);

  cart = [];
  document.getElementById("customer").value = "";
  document.getElementById("phone").value = "";
  document.getElementById("discount").value = 0;

  renderCart();
  updateDashboard();
  updateProductSelect();
  displayProducts();
}

// Print invoice
function printBill(bill) {
  const area = document.getElementById("printArea");

  area.innerHTML = `
    <div style="padding:20px;font-family:Arial">
      <h2 style="text-align:center">VAMSHI DHABA</h2>
      <p style="text-align:center">Restarunt Billing Invoice</p>
      <hr>

      <p>Bill No: ${escapeHTML(bill.billNo)}</p>
      <p>Date: ${escapeHTML(bill.date)}</p>
      <p>Customer: ${escapeHTML(bill.customer)}</p>
      <p>Phone: ${escapeHTML(bill.phone || "-")}</p>
      <p>Billing: ${bill.gstType === "gst" ? "GST" : "Non-GST"}</p>

      <table width="100%" border="1" cellspacing="0" cellpadding="7">
        <tr>
          <th>Product</th>
          <th>Qty</th>
          <th>Price</th>
          <th>GST</th>
          <th>Total</th>
        </tr>

        ${bill.items.map(item => `
          <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>${item.quantity}</td>
            <td>₹${item.price.toFixed(2)}</td>
            <td>${bill.gstType === "gst" ? item.tax + "%" : "-"}</td>
            <td>₹${(item.price * item.quantity *
              (1 + (bill.gstType === "gst" ? item.tax : 0) / 100)
              ).toFixed(2)}</td>
          </tr>
        `).join("")}
      </table>

      <p>Subtotal: ₹${bill.subtotal.toFixed(2)}</p>
      <p>GST: ₹${bill.gst.toFixed(2)}</p>
      <p>Discount: ₹${bill.discount.toFixed(2)}</p>
      <h3>Grand Total: ₹${bill.total.toFixed(2)}</h3>

      <hr>
      <p style="text-align:center">Thank You! Visit Again.</p>
    </div>
  `;

  window.print();
}

// Dashboard
function updateDashboard() {
  const today = new Date().toDateString();

  const totalSales = bills
    .filter(b => new Date(b.date).toDateString() === today)
    .reduce((sum, b) => sum + b.total, 0);

  document.getElementById("totalSales").textContent =
    "₹" + totalSales.toFixed(2);

  document.getElementById("totalBills").textContent =
    bills.filter(b =>
      new Date(b.date).toDateString() === today
    ).length;

  document.getElementById("totalProducts").textContent =
    products.length;
}

// Reports
function displayReports() {
  const list = document.getElementById("reportList");

  list.innerHTML = bills.slice().reverse().map(b => `
    <div class="item">
      <b>${escapeHTML(b.billNo)}</b><br>
      Customer: ${escapeHTML(b.customer)}<br>
      Date: ${escapeHTML(b.date)}<br>
      Type: ${b.gstType.toUpperCase()}<br>
      Amount: ₹${b.total.toFixed(2)}
      <br>
      <button onclick="reprintBill('${b.billNo}')">
        Print Again
      </button>
    </div>
  `).join("") || "No sales yet";
}

// Reprint old invoice
function reprintBill(billNo) {
  const bill = bills.find(b => b.billNo === billNo);
  if (bill) printBill(bill);
}

// Start app
updateDashboard();
updateProductSelect();
