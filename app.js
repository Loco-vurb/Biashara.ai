"use strict";

(() => {
  const STORAGE_KEY = "biashara-iq.transactions.v1";
  const incomeCategories = ["Sales", "Services", "Other income"];
  const expenseCategories = ["Stock & supplies", "Transport", "Rent", "Utilities", "Marketing", "Salaries", "Other expense"];
  const palette = ["#4c9a6c", "#e49b85", "#91b76b", "#d0b767", "#7b9db2", "#b58aa3", "#a9b687"];
  const currency = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });
  const $ = (selector) => document.querySelector(selector);
  const today = new Date();
  const localISO = (date) => {
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 10);
  };
  const daysAgo = (days) => {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return localISO(date);
  };
  const dateLabel = new Intl.DateTimeFormat("en-KE", { day: "numeric", month: "short", year: "numeric" });
  const shortMonth = new Intl.DateTimeFormat("en-KE", { month: "short" });
  const formatMoney = (value) => `KSh ${currency.format(Math.round(value))}`;
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  const demoTransactions = [
    { id: "demo-1", description: "Weekend market sales", category: "Sales", type: "income", amount: 18400, date: daysAgo(1) },
    { id: "demo-2", description: "Fresh stock restock", category: "Stock & supplies", type: "expense", amount: 7200, date: daysAgo(2) },
    { id: "demo-3", description: "Client project payment", category: "Services", type: "income", amount: 32000, date: daysAgo(4) },
    { id: "demo-4", description: "Local delivery fuel", category: "Transport", type: "expense", amount: 1850, date: daysAgo(5) },
    { id: "demo-5", description: "Shop rent", category: "Rent", type: "expense", amount: 12000, date: daysAgo(8) },
    { id: "demo-6", description: "Daily counter sales", category: "Sales", type: "income", amount: 9600, date: daysAgo(9) },
    { id: "demo-7", description: "Electricity token", category: "Utilities", type: "expense", amount: 2400, date: daysAgo(12) },
    { id: "demo-8", description: "Social media promotion", category: "Marketing", type: "expense", amount: 3000, date: daysAgo(15) },
    { id: "demo-9", description: "Wholesale order", category: "Sales", type: "income", amount: 27600, date: daysAgo(18) },
    { id: "demo-10", description: "Part-time team wages", category: "Salaries", type: "expense", amount: 8500, date: daysAgo(21) },
    { id: "demo-11", description: "Consultation session", category: "Services", type: "income", amount: 14500, date: daysAgo(25) },
    { id: "demo-12", description: "Packaging materials", category: "Stock & supplies", type: "expense", amount: 4100, date: daysAgo(29) },
    { id: "demo-13", description: "Customer sale", category: "Sales", type: "income", amount: 12800, date: daysAgo(42) },
    { id: "demo-14", description: "Delivery costs", category: "Transport", type: "expense", amount: 2200, date: daysAgo(48) },
    { id: "demo-15", description: "Monthly service retainer", category: "Services", type: "income", amount: 22000, date: daysAgo(63) },
    { id: "demo-16", description: "Water and electricity", category: "Utilities", type: "expense", amount: 1950, date: daysAgo(76) },
    { id: "demo-17", description: "Pop-up stall sales", category: "Sales", type: "income", amount: 16700, date: daysAgo(103) },
    { id: "demo-18", description: "Business registration fee", category: "Other expense", type: "expense", amount: 3600, date: daysAgo(124) },
    { id: "demo-19", description: "Supply order payment", category: "Sales", type: "income", amount: 23900, date: daysAgo(158) },
    { id: "demo-20", description: "Product photography", category: "Marketing", type: "expense", amount: 5000, date: daysAgo(190) },
    { id: "demo-21", description: "Workshop booking", category: "Services", type: "income", amount: 18200, date: daysAgo(226) },
    { id: "demo-22", description: "Equipment repairs", category: "Other expense", type: "expense", amount: 4500, date: daysAgo(274) },
    { id: "demo-23", description: "Seasonal customer orders", category: "Sales", type: "income", amount: 35800, date: daysAgo(315) }
  ];

  function loadTransactions() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(demoTransactions));
      return [...demoTransactions];
    }
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) throw new Error("Saved transaction data is invalid.");
    return parsed;
  }

  let transactions = loadTransactions();
  let toastTimer;

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }

  function getDateBounds() {
    const range = $("#date-range").value;
    if (range === "all") return { start: "", end: "" };
    if (range === "custom") return { start: $("#date-start").value, end: $("#date-end").value };
    const end = localISO(today);
    if (range === "year") return { start: `${today.getFullYear()}-01-01`, end };
    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - Number(range) + 1);
    return { start: localISO(startDate), end };
  }

  function filteredTransactions() {
    const { start, end } = getDateBounds();
    return transactions.filter((item) => (!start || item.date >= start) && (!end || item.date <= end));
  }

  function getVisibleTransactions() {
    const query = $("#transaction-search").value.trim().toLowerCase();
    const type = $("#type-filter").value;
    return filteredTransactions()
      .filter((item) => (type === "all" || item.type === type)
        && (!query || `${item.description} ${item.category} ${item.type}`.toLowerCase().includes(query)))
      .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }

  function updateSummary(items) {
    const income = items.filter((item) => item.type === "income");
    const expenses = items.filter((item) => item.type === "expense");
    const revenue = income.reduce((sum, item) => sum + item.amount, 0);
    const costs = expenses.reduce((sum, item) => sum + item.amount, 0);
    const operatingSurplus = revenue - costs;
    const operatingSurplusMargin = revenue ? (operatingSurplus / revenue) * 100 : 0;
    $("#net-profit").textContent = formatMoney(operatingSurplus);
    $("#total-revenue").textContent = formatMoney(revenue);
    $("#total-expenses").textContent = formatMoney(costs);
    $("#profit-margin").textContent = `${operatingSurplusMargin.toFixed(1)}%`;
    $("#revenue-count").textContent = `${income.length} ${income.length === 1 ? "sale" : "sales"}`;
    $("#expense-count").textContent = `${expenses.length} ${expenses.length === 1 ? "cost" : "costs"}`;
    $("#profit-trend").textContent = operatingSurplus >= 0 ? "Positive" : "Needs a look";
    $("#margin-status").textContent = revenue ? (operatingSurplusMargin >= 20 ? "Healthy margin" : "Based on recorded revenue") : "No revenue yet";
    $("#chart-total").textContent = formatMoney(revenue);
    $("#donut-total").textContent = formatMoney(costs);
    const bounds = getDateBounds();
    const rangeText = $("#date-range").value === "all"
      ? "all activity"
      : bounds.start && bounds.end
        ? `${dateLabel.format(new Date(`${bounds.start}T00:00:00`))} – ${dateLabel.format(new Date(`${bounds.end}T00:00:00`))}`
        : "selected dates";
    $("#filter-count").textContent = rangeText;
  }

  function renderTable(items) {
    const tbody = $("#transaction-rows");
    tbody.innerHTML = items.map((item) => {
      const isIncome = item.type === "income";
      const date = dateLabel.format(new Date(`${item.date}T00:00:00`));
      return `<tr>
        <td><div class="description-cell"><span class="transaction-symbol ${isIncome ? "income" : "expense"}">${isIncome ? "↗" : "↘"}</span><span>${escapeHTML(item.description)}</span></div></td>
        <td><span class="category-tag">${escapeHTML(item.category)}</span></td>
        <td>${escapeHTML(date)}</td>
        <td><span class="type-tag ${isIncome ? "income" : "expense"}">${isIncome ? "Revenue" : "Expense"}</span></td>
        <td class="amount-cell ${isIncome ? "income" : "expense"}">${isIncome ? "+" : "−"} ${formatMoney(item.amount)}</td>
        <td><div class="row-actions">
          <button class="row-action" type="button" data-action="edit" data-id="${escapeHTML(item.id)}" aria-label="Edit ${escapeHTML(item.description)}">✎</button>
          <button class="row-action delete" type="button" data-action="delete" data-id="${escapeHTML(item.id)}" aria-label="Delete ${escapeHTML(item.description)}">×</button>
        </div></td>
      </tr>`;
    }).join("");
    const count = items.length;
    $("#table-count").textContent = String(count);
    $("#table-footer-label").textContent = `Showing ${count} ${count === 1 ? "transaction" : "transactions"}`;
    $("#transactions-empty").hidden = count !== 0;
    $("#transaction-rows").parentElement.hidden = count === 0;
  }

  function prepareCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    const context = canvas.getContext("2d");
    context.scale(ratio, ratio);
    return { context, width: rect.width, height: rect.height };
  }

  function drawRevenueChart(items) {
    const canvas = $("#revenue-chart");
    const { context: ctx, width, height } = prepareCanvas(canvas);
    const monthMap = new Map();
    for (const item of items) {
      const key = item.date.slice(0, 7);
      if (!monthMap.has(key)) monthMap.set(key, { income: 0, expense: 0 });
      monthMap.get(key)[item.type] += item.amount;
    }
    let months = [...monthMap.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-6);
    if (!months.length) {
      const current = new Date(today.getFullYear(), today.getMonth() - 5, 1);
      months = Array.from({ length: 6 }, (_, index) => {
        const date = new Date(current.getFullYear(), current.getMonth() + index, 1);
        return [`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`, { income: 0, expense: 0 }];
      });
    } else if (months.length < 6) {
      const firstDate = new Date(`${months[0][0]}-01T00:00:00`);
      const leading = Array.from({ length: 6 - months.length }, (_, index) => {
        const date = new Date(firstDate.getFullYear(), firstDate.getMonth() - (6 - months.length) + index, 1);
        return [`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`, { income: 0, expense: 0 }];
      });
      months = [...leading, ...months];
    }
    const max = Math.max(1, ...months.flatMap(([, values]) => [values.income, values.expense])) * 1.15;
    const left = 37, right = 8, top = 9, bottom = 25;
    const plotWidth = width - left - right, plotHeight = height - top - bottom;
    ctx.clearRect(0, 0, width, height);
    ctx.font = "9px Arial, sans-serif";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 3; i += 1) {
      const y = top + plotHeight * i / 3;
      ctx.strokeStyle = "#edf0ec";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(width - right, y);
      ctx.stroke();
      ctx.fillStyle = "#a0aaa3";
      ctx.textAlign = "right";
      ctx.fillText(i === 3 ? "0" : currency.format(Math.round(max * (3 - i) / 3 / 1000)) + "k", left - 7, y);
    }
    const series = [
      { key: "income", color: "#4c9a6c" },
      { key: "expense", color: "#e49b85" }
    ];
    const xAt = (index) => left + (months.length === 1 ? plotWidth / 2 : (plotWidth * index / (months.length - 1)));
    series.forEach(({ key, color }) => {
      ctx.beginPath();
      months.forEach(([, values], index) => {
        const x = xAt(index);
        const y = top + plotHeight - (values[key] / max) * plotHeight;
        if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
      months.forEach(([, values], index) => {
        const x = xAt(index);
        const y = top + plotHeight - (values[key] / max) * plotHeight;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = color;
        ctx.stroke();
      });
    });
    months.forEach(([key], index) => {
      ctx.fillStyle = "#98a39b";
      ctx.textAlign = "center";
      ctx.fillText(shortMonth.format(new Date(`${key}-01T00:00:00`)), xAt(index), height - 10);
    });
  }

  function drawExpenseChart(items) {
    const canvas = $("#expense-chart");
    const { context: ctx, width, height } = prepareCanvas(canvas);
    const grouped = new Map();
    items.filter((item) => item.type === "expense").forEach((item) => {
      grouped.set(item.category, (grouped.get(item.category) || 0) + item.amount);
    });
    const categories = [...grouped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    const total = categories.reduce((sum, [, amount]) => sum + amount, 0);
    const legend = $("#category-legend");
    $("#expense-empty").hidden = total !== 0;
    if (!total) {
      ctx.clearRect(0, 0, width, height);
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 54, 0, Math.PI * 2);
      ctx.strokeStyle = "#edf1eb";
      ctx.lineWidth = 17;
      ctx.stroke();
      legend.innerHTML = "";
      return;
    }
    let start = -Math.PI / 2;
    categories.forEach(([, amount], index) => {
      const end = start + (amount / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 55, start, end);
      ctx.strokeStyle = palette[index % palette.length];
      ctx.lineWidth = 17;
      ctx.lineCap = "butt";
      ctx.stroke();
      start = end;
    });
    legend.innerHTML = categories.map(([category], index) => `<span class="category-item"><i style="background:${palette[index % palette.length]}"></i>${escapeHTML(category)}</span>`).join("");
  }

  function render() {
    const items = filteredTransactions();
    updateSummary(items);
    renderTable(getVisibleTransactions());
    $("#revenue-empty").hidden = items.length !== 0;
    drawRevenueChart(items);
    drawExpenseChart(items);
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function openModal(item) {
    const form = $("#transaction-form");
    form.reset();
    $("#form-error").hidden = true;
    $("#transaction-id").value = item ? item.id : "";
    $("#modal-title").textContent = item ? "Edit transaction" : "Add transaction";
    $("#save-transaction").textContent = item ? "Save changes" : "Save transaction";
    const typeInput = document.querySelector(`input[name="type"][value="${item ? item.type : "income"}"]`);
    typeInput.checked = true;
    $("#description").value = item ? item.description : "";
    $("#amount").value = item ? item.amount : "";
    $("#transaction-date").value = item ? item.date : localISO(new Date());
    updateCategoryOptions(item ? item.category : "");
    $("#transaction-modal").hidden = false;
    document.body.style.overflow = "hidden";
    $("#description").focus();
  }

  function closeModal() {
    $("#transaction-modal").hidden = true;
    document.body.style.overflow = "";
  }

  function updateCategoryOptions(selected = "") {
    const type = document.querySelector('input[name="type"]:checked').value;
    const categories = type === "income" ? incomeCategories : expenseCategories;
    $("#category").innerHTML = categories.map((category) => `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`).join("");
    if (selected && categories.includes(selected)) $("#category").value = selected;
  }

  function exportCSV() {
    const items = getVisibleTransactions();
    if (!items.length) {
      showToast("There are no matching transactions to export.");
      return;
    }
    const quote = (value) => `"${String(value).replace(/"/g, '""')}"`;
    const rows = [
      ["Date", "Description", "Type", "Category", "Amount (KSh)"],
      ...items.map((item) => [item.date, item.description, item.type === "income" ? "Revenue" : "Expense", item.category, item.amount])
    ];
    const csv = rows.map((row) => row.map(quote).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `biashara-iq-transactions-${localISO(new Date())}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported ${items.length} ${items.length === 1 ? "transaction" : "transactions"} to CSV.`);
  }

  function init() {
    $("#today-label").textContent = new Intl.DateTimeFormat("en-KE", { weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(today);
    $("#date-end").value = localISO(today);
    $("#date-start").value = daysAgo(29);
    updateCategoryOptions();
    render();

    $("#date-range").addEventListener("change", (event) => {
      $("#custom-dates").hidden = event.target.value !== "custom";
      render();
    });
    $("#date-start").addEventListener("change", render);
    $("#date-end").addEventListener("change", render);
    $("#transaction-search").addEventListener("input", render);
    $("#type-filter").addEventListener("change", render);
    $("#export-csv").addEventListener("click", exportCSV);
    $("#add-transaction").addEventListener("click", () => openModal());
    $("#close-modal").addEventListener("click", closeModal);
    $("#cancel-modal").addEventListener("click", closeModal);
    $("#transaction-modal").addEventListener("click", (event) => {
      if (event.target === $("#transaction-modal")) closeModal();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !$("#transaction-modal").hidden) closeModal();
    });
    document.querySelectorAll('input[name="type"]').forEach((input) => {
      input.addEventListener("change", () => updateCategoryOptions());
    });
    $("#transaction-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const amount = Number(form.get("amount"));
      if (!Number.isFinite(amount) || amount <= 0) {
        $("#form-error").textContent = "Enter an amount greater than zero.";
        $("#form-error").hidden = false;
        return;
      }
      const id = $("#transaction-id").value;
      const item = {
        id: id || `txn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        description: String(form.get("description")).trim(),
        category: String(form.get("category")),
        type: String(form.get("type")),
        amount,
        date: String(form.get("date"))
      };
      if (!item.description || !item.date) {
        $("#form-error").textContent = "Add a description and date to save this transaction.";
        $("#form-error").hidden = false;
        return;
      }
      if (id) transactions = transactions.map((existing) => existing.id === id ? item : existing);
      else transactions.push(item);
      persist();
      closeModal();
      render();
      showToast(id ? "Transaction updated." : "Transaction added.");
    });
    $("#transaction-rows").addEventListener("click", (event) => {
      const button = event.target.closest("button[data-action]");
      if (!button) return;
      const item = transactions.find((transaction) => transaction.id === button.dataset.id);
      if (!item) return;
      if (button.dataset.action === "edit") openModal(item);
      if (button.dataset.action === "delete") {
        if (!window.confirm(`Delete "${item.description}"? This cannot be undone.`)) return;
        transactions = transactions.filter((transaction) => transaction.id !== item.id);
        persist();
        render();
        showToast("Transaction deleted.");
      }
    });
    $("#menu-toggle").addEventListener("click", () => {
      const opened = $("#sidebar").classList.toggle("open");
      $("#menu-toggle").setAttribute("aria-expanded", String(opened));
    });
    document.querySelectorAll(".nav-link").forEach((link) => {
      link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
        link.classList.add("active");
        $("#sidebar").classList.remove("open");
        $("#menu-toggle").setAttribute("aria-expanded", "false");
      });
    });
    let resizeTimer;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        drawRevenueChart(filteredTransactions());
        drawExpenseChart(filteredTransactions());
      }, 100);
    });
  }

  init();
})();
