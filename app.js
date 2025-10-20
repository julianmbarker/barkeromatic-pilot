/* RiSE Systems: Barker-o-matic™ — app.js (v0.8.1 full) */

"use strict";

// Boot banner
const boot = document.getElementById("boot");
if (boot) {
  const now = new Date();
  boot.textContent = `JS OK @ ${now.toLocaleTimeString()}`;
  const bar = document.getElementById("bootbar");
  if (bar) bar.classList.add("show");
}

// ---- State ----
const KEY = "rise-barkeromatic-v081";
const def = {
  cycleWeeks: 8,
  rotaTitle: "",
  consultants: [],
  areas: [],
  alloc: {},
  currentWeek: 1,
  monFriOnly: false,
  jobplans: {},
};
let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(def));
  } catch (e) {
    return JSON.parse(JSON.stringify(def));
  }
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}
function saved() {
  save();
  const b = document.getElementById("savedBadge");
  if (b) b.style.opacity = 0.6;
}
function toast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2500);
}

// ---- Undo/Redo ----
let undoStack = [];
let redoStack = [];
function pushUndo() {
  undoStack.push(JSON.stringify(state));
  if (undoStack.length > 20) undoStack.shift();
  redoStack = [];
}
function undo() {
  if (undoStack.length === 0) return;
  redoStack.push(JSON.stringify(state));
  state = JSON.parse(undoStack.pop());
  renderAll();
}
function redo() {
  if (redoStack.length === 0) return;
  undoStack.push(JSON.stringify(state));
  state = JSON.parse(redoStack.pop());
  renderAll();
}
document.getElementById("undoBtn").onclick = undo;
document.getElementById("redoBtn").onclick = redo;

// ---- Utility ----
function uid() {
  return Math.random().toString(36).substr(2, 9);
}
function qs(sel) {
  return document.querySelector(sel);
}
function el(tag, attrs = {}, html = "") {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.innerHTML = html;
  return e;
}

// ---- Setup ----
const weeksSel = qs("#weeks");
for (let i = 1; i <= 12; i++) {
  const o = el("option", { value: i }, i);
  weeksSel.appendChild(o);
}
weeksSel.value = state.cycleWeeks;
weeksSel.onchange = (e) => {
  state.cycleWeeks = +e.target.value;
  renderWeekTabs();
  saved();
};

// ---- Consultants ----
function renderConsultants() {
  const tbody = qs("#ctable tbody");
  tbody.innerHTML = "";
  state.consultants.forEach((c, i) => {
    const tr = el("tr");
    tr.innerHTML = `
      <td class="drag">⋮⋮</td>
      <td><input value="${c.name}" data-i="${i}" data-k="name"></td>
      <td><input value="${c.init}" data-i="${i}" data-k="init" style="width:60px"></td>
      <td><input type="color" value="${c.color}" data-i="${i}" data-k="color"></td>
      <td><button data-del="${i}" class="btn ghost">✕</button></td>`;
    tbody.appendChild(tr);
  });
}
qs("#addConsultant").onclick = () => {
  state.consultants.push({ id: uid(), name: "", init: "", color: "#cccccc" });
  renderConsultants();
  saved();
};

// ---- Areas ----
function renderAreas() {
  const dcct = qs("#dcct tbody");
  const ndcct = qs("#ndcct tbody");
  dcct.innerHTML = "";
  ndcct.innerHTML = "";
  state.areas.forEach((a, i) => {
    const tr = el("tr");
    if (a.type === "dcc") {
      tr.innerHTML = `
        <td class="drag">⋮⋮</td>
        <td><input value="${a.name}" data-i="${i}" data-k="name"></td>
        <td><input value="${a.session || ""}" data-i="${i}" data-k="session"></td>
        <td><input value="${a.pa || 1}" data-i="${i}" data-k="pa" type="number" step="0.25" style="width:80px"></td>
        <td><input type="color" value="${a.color}" data-i="${i}" data-k="color"></td>
        <td><button data-del="${i}" class="btn ghost">✕</button></td>`;
      dcct.appendChild(tr);
    } else {
      tr.innerHTML = `
        <td class="drag">⋮⋮</td>
        <td><input value="${a.name}" data-i="${i}" data-k="name"></td>
        <td><input value="${a.pa || 1}" data-i="${i}" data-k="pa" type="number" step="0.25" style="width:80px"></td>
        <td><input type="color" value="${a.color}" data-i="${i}" data-k="color"></td>
        <td><button data-del="${i}" class="btn ghost">✕</button></td>`;
      ndcct.appendChild(tr);
    }
  });
}
qs("#addDCC").onclick = () => {
  state.areas.push({ id: uid(), name: "", type: "dcc", session: "", pa: 1, color: "#dddddd" });
  renderAreas();
  saved();
};
qs("#addNonDCC").onclick = () => {
  state.areas.push({ id: uid(), name: "", type: "non-dcc", pa: 1, color: "#dddddd" });
  renderAreas();
  saved();
};

// ---- Rota ----
function renderWeekTabs() {
  const wt = qs("#weekTabs");
  wt.innerHTML = "";
  for (let i = 1; i <= state.cycleWeeks; i++) {
    const b = el("button", { "data-w": i }, `w${i}`);
    if (i === state.currentWeek) b.classList.add("active");
    b.onclick = () => {
      state.currentWeek = i;
      renderRota();
      renderWeekTabs();
      saved();
    };
    wt.appendChild(b);
  }
}

function renderRota() {
  const wD = qs("#wD");
  const wN = qs("#wN");
  wD.innerHTML = "";
  wN.innerHTML = "";
  const dcc = state.areas.filter((a) => a.type === "dcc");
  const ndcc = state.areas.filter((a) => a.type === "non-dcc");
  const consultants = state.consultants;

  // Headers
  let days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  if (state.monFriOnly) days = days.slice(0, 5);
  const headRow = el("tr");
  headRow.innerHTML = "<th>Area</th>" + days.map((d) => `<th>${d}</th>`).join("");
  wD.appendChild(headRow);
  wN.appendChild(headRow.cloneNode(true));

  // DCC rows
  for (const a of dcc) {
    const row = el("tr");
    row.innerHTML = `<th>${a.name}</th>`;
    for (const d of days) {
      const key = `${state.currentWeek}-${d}-${a.id}`;
      const sel = el("select");
      sel.innerHTML = `<option value="">—</option>` + consultants.map(c => `<option value="${c.id}">${c.init}</option>`).join("");
      sel.value = state.alloc[key] || "";
      sel.onchange = (e) => {
        pushUndo();
        state.alloc[key] = e.target.value;
        saved();
      };
      const td = el("td", { class: "rota-cell" });
      td.appendChild(sel);
      row.appendChild(td);
    }
    wD.appendChild(row);
  }

  // Non-DCC rows
  for (const a of ndcc) {
    const row = el("tr");
    row.innerHTML = `<th>${a.name}</th>`;
    for (const d of days) {
      const key = `${state.currentWeek}-${d}-${a.id}`;
      const sel = el("select");
      sel.innerHTML = `<option value="">—</option>` + consultants.map(c => `<option value="${c.id}">${c.init}</option>`).join("");
      sel.value = state.alloc[key] || "";
      sel.onchange = (e) => {
        pushUndo();
        state.alloc[key] = e.target.value;
        saved();
      };
      const td = el("td", { class: "rota-cell" });
      td.appendChild(sel);
      row.appendChild(td);
    }
    wN.appendChild(row);
  }
}

// ---- Jobplans ----
function renderJobplans() {
  const jpSel = qs("#jpConsultantSelect");
  if (!jpSel) return;
  jpSel.innerHTML = `<option value="">Select consultant</option>` + state.consultants.map(c => `<option value="${c.id}">${c.name}</option>`).join("");
}

// ---- Render all ----
function renderAll() {
  renderConsultants();
  renderAreas();
  renderWeekTabs();
  renderRota();
  renderJobplans();
}

// ---- Init ----
renderAll();
toast("Boot: all systems go ✅");
