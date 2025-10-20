/* RiSE Systems: Barker-o-matic™ — app.js (v0.8.1 full stable) */

"use strict";

// ===== Boot banner =====
const boot = document.getElementById("boot");
if (boot) {
  const now = new Date();
  boot.textContent = `JS OK @ ${now.toLocaleTimeString()}`;
  boot.classList.add("ver");
}

// ===== State =====
const KEY = "risesystems-data";
const def = {
  cycleWeeks: 8,
  rotaTitle: "",
  consultants: [],
  areas: [],
  alloc: {},
  currentWeek: 1,
  monFriOnly: false
};

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : structuredClone(def);
  } catch (e) {
    return structuredClone(def);
  }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}

function saved() {
  save();
  const b = document.getElementById("savedBadge");
  if (!b) return;
  b.style.opacity = 1;
  setTimeout(() => (b.style.opacity = 0.6), 800);
}

function toast(m) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = m;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 1800);
}

// ===== Undo / Redo =====
const history = [];
let hIndex = -1;
function pushHistory() {
  const snapshot = JSON.stringify(state);
  if (history[hIndex] === snapshot) return;
  history.splice(hIndex + 1);
  history.push(snapshot);
  if (history.length > 30) history.shift();
  hIndex = history.length - 1;
}
function undo() {
  if (hIndex > 0) {
    hIndex--;
    state = JSON.parse(history[hIndex]);
    renderAll();
  }
}
function redo() {
  if (hIndex < history.length - 1) {
    hIndex++;
    state = JSON.parse(history[hIndex]);
    renderAll();
  }
}

// ===== Elements =====
const tabs = document.querySelectorAll(".tab");
const sections = document.querySelectorAll("main > section");
tabs.forEach((t) =>
  t.addEventListener("click", () => {
    tabs.forEach((b) => b.classList.remove("active"));
    t.classList.add("active");
    sections.forEach((s) => (s.style.display = s.id === t.dataset.tab ? "" : "none"));
  })
);

document.getElementById("undoBtn").onclick = undo;
document.getElementById("redoBtn").onclick = redo;

// ===== Setup Tab =====
const cTable = document.querySelector("#ctable tbody");
const dcct = document.querySelector("#dcct tbody");
const ndcct = document.querySelector("#ndcct tbody");
const rotaTitle = document.getElementById("rotaTitle");
const weeks = document.getElementById("weeks");

function renderConsultants() {
  cTable.innerHTML = "";
  state.consultants.forEach((c, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="drag">⋮⋮</td>
      <td><input value="${c.name}" data-i="${i}" data-f="name"></td>
      <td><input value="${c.init}" data-i="${i}" data-f="init" maxlength="3" style="text-transform:uppercase"></td>
      <td><input type="color" value="${c.colour}" data-i="${i}" data-f="colour"></td>
      <td><button data-del="${i}" class="btn ghost">×</button></td>`;
    cTable.appendChild(tr);
  });
  document.getElementById("ccount").textContent = `${state.consultants.length} consultants`;
}

function renderAreas() {
  dcct.innerHTML = "";
  ndcct.innerHTML = "";
  state.areas.forEach((a, i) => {
    const table = a.type === "DCC" ? dcct : ndcct;
    const tr = document.createElement("tr");
    const paField =
      a.type === "DCC"
        ? `<td><input value="${a.session || ""}" data-i="${i}" data-f="session" placeholder="AM/PM"></td>`
        : "";
    tr.innerHTML = `
      <td class="drag">⋮⋮</td>
      <td><input value="${a.name}" data-i="${i}" data-f="name"></td>
      ${paField}
      <td><input value="${a.pa || ""}" data-i="${i}" data-f="pa" style="width:60px"></td>
      <td><input type="color" value="${a.colour}" data-i="${i}" data-f="colour"></td>
      <td><button data-del="${i}" class="btn ghost">×</button></td>`;
    table.appendChild(tr);
  });
}

function renderWeeks() {
  weeks.innerHTML = "";
  for (let i = 1; i <= 12; i++) {
    const o = document.createElement("option");
    o.value = i;
    o.textContent = i;
    if (i === state.cycleWeeks) o.selected = true;
    weeks.appendChild(o);
  }
}

function setupHandlers() {
  // Add consultant
  document.getElementById("addConsultant").onclick = () => {
    state.consultants.push({
      name: "New Consultant",
      init: "XX",
      colour: "#777777"
    });
    saved();
    renderConsultants();
    pushHistory();
  };

  // Add DCC/Non-DCC
  document.getElementById("addDCC").onclick = () => {
    state.areas.push({
      type: "DCC",
      name: "New DCC",
      session: "AM",
      pa: 1,
      colour: "#B3C0FF"
    });
    saved();
    renderAreas();
    pushHistory();
  };
  document.getElementById("addNonDCC").onclick = () => {
    state.areas.push({
      type: "Non-DCC",
      name: "New Non-DCC",
      pa: 0.5,
      colour: "#FFD699"
    });
    saved();
    renderAreas();
    pushHistory();
  };

  // Input change handling
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.i && t.dataset.f) {
      const idx = +t.dataset.i;
      const f = t.dataset.f;
      if (state.consultants[idx]) state.consultants[idx][f] = t.value;
      if (state.areas[idx]) state.areas[idx][f] = t.value;
      saved();
      pushHistory();
    }
    if (t.id === "rotaTitle") {
      state.rotaTitle = t.value;
      saved();
      pushHistory();
    }
    if (t.id === "weeks") {
      state.cycleWeeks = +t.value;
      saved();
      pushHistory();
    }
  });

  // Delete buttons
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.dataset.del) {
      const idx = +t.dataset.del;
      if (confirm("Delete this item?")) {
        if (state.consultants[idx]) state.consultants.splice(idx, 1);
        if (state.areas[idx]) state.areas.splice(idx, 1);
        saved();
        renderConsultants();
        renderAreas();
        pushHistory();
      }
    }
  });
}

// ===== Rota Tab =====
const wD = document.getElementById("wD");
const wN = document.getElementById("wN");

function renderRota() {
  if (!wD || !wN) return;
  wD.innerHTML = "";
  wN.innerHTML = "";
  const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const buildTable = (areas, table) => {
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    headRow.innerHTML = `<th>Area</th>${weekDays.map((d) => `<th>${d}</th>`).join("")}`;
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    areas.forEach((a) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${a.name}</td>${weekDays
        .map(
          (d) => `
          <td class="rota-cell">
            <div class="pillwrap">
              <div class="pill" style="border-color:${a.colour}">
                <div class="dot" style="background:${a.colour}"></div>
                <div class="txt"><span class="name"></span></div>
              </div>
            </div>
            <select><option value=""></option>${state.consultants
              .map((c) => `<option value="${c.name}">${c.name}</option>`)
              .join("")}</select>
          </td>`
        )
        .join("")}`;
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
  };

  buildTable(state.areas.filter((a) => a.type === "DCC"), wD);
  buildTable(state.areas.filter((a) => a.type === "Non-DCC"), wN);
}

// ===== Rendering =====
function renderAll() {
  rotaTitle.value = state.rotaTitle;
  renderWeeks();
  renderConsultants();
  renderAreas();
  renderRota();
}

setupHandlers();
renderAll();
pushHistory();

toast("Boot: all systems go ✅");
