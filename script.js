// ── STATE ──
let tasks = JSON.parse(localStorage.getItem("taskflow_tasks")) || seedTasks();
let editingId = null;
let currentFilter = "all";

function seedTasks() {
  return [
    { id: uid(), title: "Complete JavaScript assignment", desc: "Finish DOM manipulation exercises from the course.", priority: "high", category: "study", due: tomorrow(), completed: false, createdAt: Date.now() - 86400000 },
    { id: uid(), title: "Morning workout session", desc: "30 min run + stretching.", priority: "medium", category: "health", due: today(), completed: false, createdAt: Date.now() - 3600000 },
    { id: uid(), title: "Read Clean Code — Chapter 5", desc: "", priority: "low", category: "study", due: "", completed: true, createdAt: Date.now() - 172800000 },
    { id: uid(), title: "Push project to GitHub", desc: "Commit task manager app and update README.", priority: "high", category: "work", due: today(), completed: false, createdAt: Date.now() },
  ];
}

// ── HELPERS ──
function uid() { return "_" + Math.random().toString(36).slice(2, 10); }
function today() { return new Date().toISOString().split("T")[0]; }
function tomorrow() { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().split("T")[0]; }
function save() { localStorage.setItem("taskflow_tasks", JSON.stringify(tasks)); }

function formatDue(due) {
  if (!due) return null;
  const d = new Date(due + "T00:00:00");
  const t = new Date(); t.setHours(0,0,0,0);
  const diff = Math.round((d - t) / 86400000);
  if (diff < 0)  return { label: `Overdue by ${Math.abs(diff)}d`, overdue: true };
  if (diff === 0) return { label: "Due Today", overdue: false };
  if (diff === 1) return { label: "Due Tomorrow", overdue: false };
  return { label: `Due ${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`, overdue: false };
}

// ── DOM REFS ──
const taskList      = document.getElementById("taskList");
const emptyState    = document.getElementById("emptyState");
const modalOverlay  = document.getElementById("modalOverlay");
const modalTitleEl  = document.getElementById("modalTitle");
const openModalBtn  = document.getElementById("openModalBtn");
const closeModalBtn = document.getElementById("closeModalBtn");
const cancelBtn     = document.getElementById("cancelBtn");
const saveBtn       = document.getElementById("saveBtn");
const searchInput   = document.getElementById("searchInput");
const sortSelect    = document.getElementById("sortSelect");
const clearBtn      = document.getElementById("clearCompleted");
const toast         = document.getElementById("toast");
const progressFill  = document.getElementById("progressFill");
const progressLabel = document.getElementById("progressLabel");
const headerTitle   = document.getElementById("headerTitle");
const headerSub     = document.getElementById("headerSub");

// Form fields
const fTitle    = document.getElementById("taskTitle");
const fDesc     = document.getElementById("taskDesc");
const fPriority = document.getElementById("taskPriority");
const fCategory = document.getElementById("taskCategory");
const fDue      = document.getElementById("taskDue");
const charCount = document.getElementById("charCount");

// ── RENDER ──
function render() {
  const q = searchInput.value.trim().toLowerCase();
  let data = tasks.filter(t => {
    if (q && !t.title.toLowerCase().includes(q) && !t.desc.toLowerCase().includes(q)) return false;
    if (currentFilter === "active")    return !t.completed;
    if (currentFilter === "completed") return t.completed;
    if (currentFilter === "high")      return t.priority === "high" && !t.completed;
    return true;
  });

  // Sort
  const sort = sortSelect.value;
  if (sort === "newest")   data.sort((a, b) => b.createdAt - a.createdAt);
  if (sort === "oldest")   data.sort((a, b) => a.createdAt - b.createdAt);
  if (sort === "az")       data.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "priority") {
    const w = { high: 0, medium: 1, low: 2 };
    data.sort((a, b) => w[a.priority] - w[b.priority]);
  }
  if (sort === "dueDate") {
    data.sort((a, b) => {
      if (!a.due && !b.due) return 0;
      if (!a.due) return 1;
      if (!b.due) return -1;
      return a.due.localeCompare(b.due);
    });
  }

  if (data.length === 0) {
    taskList.innerHTML = "";
    emptyState.style.display = "block";
  } else {
    emptyState.style.display = "none";
    taskList.innerHTML = data.map(taskCard).join("");
  }

  updateBadges();
  updateProgress();
}

function taskCard(t) {
  const dueInfo = formatDue(t.due);
  const priorityEmoji = { high: "🔴", medium: "🟡", low: "🟢" }[t.priority];
  return `
  <div class="task-card priority-${t.priority} ${t.completed ? "completed-card" : ""}" data-id="${t.id}">
    <button class="task-check ${t.completed ? "checked" : ""}" data-action="toggle" data-id="${t.id}">
      ${t.completed ? "✓" : ""}
    </button>
    <div class="task-content">
      <div class="task-title ${t.completed ? "done" : ""}">${escHtml(t.title)}</div>
      ${t.desc ? `<div class="task-desc">${escHtml(t.desc)}</div>` : ""}
      <div class="task-meta">
        <span class="tag tag-priority-${t.priority}">${priorityEmoji} ${t.priority}</span>
        <span class="tag tag-category">${t.category}</span>
        ${dueInfo ? `<span class="tag tag-due ${dueInfo.overdue ? "overdue" : ""}">📅 ${dueInfo.label}</span>` : ""}
      </div>
    </div>
    <div class="task-actions">
      <button class="icon-btn" data-action="edit" data-id="${t.id}" title="Edit">✏️</button>
      <button class="icon-btn delete" data-action="delete" data-id="${t.id}" title="Delete">🗑️</button>
    </div>
  </div>`;
}

function escHtml(str) {
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

// ── BADGES & PROGRESS ──
function updateBadges() {
  document.getElementById("badgeAll").textContent       = tasks.length;
  document.getElementById("badgeActive").textContent    = tasks.filter(t => !t.completed).length;
  document.getElementById("badgeCompleted").textContent = tasks.filter(t => t.completed).length;
  document.getElementById("badgeHigh").textContent      = tasks.filter(t => t.priority === "high" && !t.completed).length;
}

function updateProgress() {
  const total = tasks.length;
  const done  = tasks.filter(t => t.completed).length;
  const pct   = total === 0 ? 0 : Math.round((done / total) * 100);
  progressFill.style.width  = pct + "%";
  progressLabel.textContent = `${done} of ${total} done`;
}

// ── EVENT DELEGATION ──
taskList.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;

  if (action === "toggle") {
    const t = tasks.find(t => t.id === id);
    t.completed = !t.completed;
    save(); render();
    showToast(t.completed ? "✅ Task completed!" : "🔵 Task reopened.");
  }
  if (action === "delete") {
    if (!confirm("Delete this task?")) return;
    tasks = tasks.filter(t => t.id !== id);
    save(); render();
    showToast("🗑 Task deleted.");
  }
  if (action === "edit") {
    const t = tasks.find(t => t.id === id);
    openModal(t);
  }
});

// ── SIDEBAR FILTERS ──
document.querySelectorAll(".nav-item").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    const labels = { all: ["All Tasks", "Manage and track everything"], active: ["Active Tasks", "Tasks still in progress"], completed: ["Completed", "Tasks you have finished 🎉"], high: ["High Priority", "Urgent tasks needing attention 🔴"] };
    const [title, sub] = labels[currentFilter];
    headerTitle.textContent = title;
    headerSub.textContent   = sub;
    render();
  });
});

// ── CLEAR COMPLETED ──
clearBtn.addEventListener("click", () => {
  const count = tasks.filter(t => t.completed).length;
  if (count === 0) return showToast("No completed tasks to clear.");
  if (!confirm(`Delete ${count} completed task(s)?`)) return;
  tasks = tasks.filter(t => !t.completed);
  save(); render();
  showToast(`🗑 Cleared ${count} completed task(s).`);
});

// ── SEARCH & SORT ──
searchInput.addEventListener("input", render);
sortSelect.addEventListener("change", render);

// ── MODAL ──
function openModal(task = null) {
  editingId = task ? task.id : null;
  modalTitleEl.textContent = task ? "Edit Task" : "New Task";
  fTitle.value    = task ? task.title    : "";
  fDesc.value     = task ? task.desc     : "";
  fPriority.value = task ? task.priority : "medium";
  fCategory.value = task ? task.category : "personal";
  fDue.value      = task ? task.due      : "";
  charCount.textContent = `${fTitle.value.length}/80`;
  modalOverlay.classList.add("open");
  setTimeout(() => fTitle.focus(), 100);
}

function closeModal() { modalOverlay.classList.remove("open"); editingId = null; }

openModalBtn.addEventListener("click", () => openModal());
closeModalBtn.addEventListener("click", closeModal);
cancelBtn.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => { if (e.target === modalOverlay) closeModal(); });

fTitle.addEventListener("input", () => { charCount.textContent = `${fTitle.value.length}/80`; });

saveBtn.addEventListener("click", () => {
  const title = fTitle.value.trim();
  if (!title) { fTitle.style.borderColor = "var(--danger)"; fTitle.focus(); return; }
  fTitle.style.borderColor = "";

  if (editingId) {
    const t = tasks.find(t => t.id === editingId);
    t.title    = title;
    t.desc     = fDesc.value.trim();
    t.priority = fPriority.value;
    t.category = fCategory.value;
    t.due      = fDue.value;
    showToast("✏️ Task updated!");
  } else {
    tasks.unshift({ id: uid(), title, desc: fDesc.value.trim(), priority: fPriority.value, category: fCategory.value, due: fDue.value, completed: false, createdAt: Date.now() });
    showToast("🎉 New task added!");
  }
  save(); closeModal(); render();
});

// ── TOAST ──
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

// ── INIT ──
render();
