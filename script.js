
/* ==============================
   TASKFLOW - JAVASCRIPT
============================== */

const STORAGE_KEY = "taskflow_tasks";
const THEME_KEY = "taskflow_theme";

// DOM ELEMENTS
const taskList = document.getElementById("taskList");
const taskModal = document.getElementById("taskModal");
const taskForm = document.getElementById("taskForm");

const taskName = document.getElementById("taskName");
const taskDescription = document.getElementById("taskDescription");
const taskPriority = document.getElementById("taskPriority");
const taskStatus = document.getElementById("taskStatus");
const taskDate = document.getElementById("taskDate");
const taskId = document.getElementById("taskId");

const searchInput = document.getElementById("searchInput");
const priorityFilter = document.getElementById("priorityFilter");
const sortFilter = document.getElementById("sortFilter");

const modalTitle = document.getElementById("modalTitle");
const sidebar = document.getElementById("sidebar");

// APPLICATION STATE
let tasks = loadTasks();
let currentFilter = "all";
let todayOnly = false;

// STORAGE
function loadTasks() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const data = saved ? JSON.parse(saved) : [];
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Erreur de lecture :", error);
        return [];
    }
}

function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// DATE
function formatDate(date) {
    if (!date) return "Sans échéance";

    const parts = date.split("-").map(Number);
    const parsed = new Date(parts[0], parts[1] - 1, parts[2]);

    return parsed.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function getToday() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function displayCurrentDate() {
    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("fr-FR", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });
}

// SAFE HTML
function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// STATISTICS
function updateStatistics() {
    const total = tasks.length;
    const pending = tasks.filter(t => t.status === "pending").length;
    const progress = tasks.filter(t => t.status === "progress").length;
    const completed = tasks.filter(t => t.status === "completed").length;

    const percentage = total
        ? Math.round((completed / total) * 100)
        : 0;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("progressTasks").textContent = progress;
    document.getElementById("completedTasks").textContent = completed;

    document.getElementById("pendingCount").textContent = pending;
    document.getElementById("progressPercent").textContent = percentage + "%";
    document.getElementById("progressFill").style.width = percentage + "%";
}

// TASK LABELS
function getPriorityLabel(priority) {
    const labels = {
        high: "Haute",
        medium: "Moyenne",
        low: "Basse"
    };

    return labels[priority] || "Moyenne";
}

function getStatusLabel(status) {
    const labels = {
        pending: "À faire",
        progress: "En cours",
        completed: "Terminée"
    };

    return labels[status] || "À faire";
}

// RENDER TASKS
function renderTasks() {
    let filteredTasks = [...tasks];

    // STATUS FILTER
    if (currentFilter !== "all") {
        filteredTasks = filteredTasks.filter(
            task => task.status === currentFilter
        );
    }

    // TODAY FILTER
    if (todayOnly) {
        filteredTasks = filteredTasks.filter(
            task => task.date === getToday()
        );
    }

    // SEARCH
    const search = searchInput.value.trim().toLowerCase();

    if (search) {
        filteredTasks = filteredTasks.filter(task =>
            task.name.toLowerCase().includes(search) ||
            task.description.toLowerCase().includes(search)
        );
    }

    // PRIORITY FILTER
    if (priorityFilter.value !== "all") {
        filteredTasks = filteredTasks.filter(
            task => task.priority === priorityFilter.value
        );
    }

    // SORT
    if (sortFilter.value === "newest") {
        filteredTasks.sort((a, b) => b.createdAt - a.createdAt);
    } else if (sortFilter.value === "oldest") {
        filteredTasks.sort((a, b) => a.createdAt - b.createdAt);
    } else if (sortFilter.value === "date") {
        filteredTasks.sort((a, b) => {
            if (!a.date) return 1;
            if (!b.date) return -1;
            return a.date.localeCompare(b.date);
        });
    }

    // EMPTY STATE
    if (filteredTasks.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-clipboard-list"></i>
                <h3>Aucune tâche trouvée</h3>
                <p>Ajoute une nouvelle tâche pour commencer à organiser ton travail.</p>
            </div>
        `;
    } else {
        taskList.innerHTML = filteredTasks.map(task => `
            <div class="task-item ${task.status === "completed" ? "is-completed" : ""}">

                <input
                    type="checkbox"
                    class="task-check"
                    data-action="complete"
                    data-id="${escapeHTML(task.id)}"
                    ${task.status === "completed" ? "checked" : ""}
                    aria-label="Marquer comme terminée"
                >

                <div class="task-info">
                    <h4>${escapeHTML(task.name)}</h4>
                    <p>${escapeHTML(task.description || "Aucune description")}</p>
                </div>

                <div class="task-meta">
                    <span class="priority ${task.priority}">
                        ${getPriorityLabel(task.priority)}
                    </span>

                    <span class="status-badge ${task.status}">
                        ${getStatusLabel(task.status)}
                    </span>

                    <span class="task-date">
                        <i class="far fa-calendar"></i>
                        ${formatDate(task.date)}
                    </span>
                </div>

                <div class="task-actions">
                    <button
                        data-action="edit"
                        data-id="${escapeHTML(task.id)}"
                        aria-label="Modifier"
                        title="Modifier">
                        <i class="fas fa-pen"></i>
                    </button>

                    <button
                        class="delete-task"
                        data-action="delete"
                        data-id="${escapeHTML(task.id)}"
                        aria-label="Supprimer"
                        title="Supprimer">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>

            </div>
        `).join("");
    }

    document.getElementById("taskResultCount").textContent =
        filteredTasks.length + (
            filteredTasks.length > 1 ? " tâches affichées" : " tâche affichée"
        );

    updateStatistics();
}

// MODAL
function openModal() {
    taskModal.classList.add("show");
    document.body.style.overflow = "hidden";
    taskName.focus();
}

function closeModal() {
    taskModal.classList.remove("show");
    document.body.style.overflow = "";
    taskForm.reset();
    taskId.value = "";
    modalTitle.textContent = "Nouvelle tâche";
    taskPriority.value = "medium";
    taskStatus.value = "pending";
}

document.getElementById("addTaskBtn").addEventListener("click", () => {
    closeModal();
    openModal();
});

document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);

taskModal.addEventListener("click", event => {
    if (event.target === taskModal) closeModal();
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeModal();
});

// ADD / EDIT TASK
taskForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = taskName.value.trim();

    if (!name) {
        taskName.focus();
        return;
    }

    const existingId = taskId.value;

    const taskData = {
        name,
        description: taskDescription.value.trim(),
        priority: taskPriority.value,
        status: taskStatus.value,
        date: taskDate.value
    };

    if (existingId) {
        tasks = tasks.map(task =>
            task.id === existingId
                ? { ...task, ...taskData }
                : task
        );
    } else {
        tasks.unshift({
            id: crypto.randomUUID(),
            ...taskData,
            createdAt: Date.now()
        });
    }

    saveTasks();
    renderTasks();
    closeModal();
});

// EDIT TASK
function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    taskId.value = task.id;
    taskName.value = task.name;
    taskDescription.value = task.description;
    taskPriority.value = task.priority;
    taskStatus.value = task.status;
    taskDate.value = task.date || "";

    modalTitle.textContent = "Modifier la tâche";

    openModal();
}

// DELETE TASK
function deleteTask(id) {
    const confirmed = confirm("Voulez-vous vraiment supprimer cette tâche ?");

    if (!confirmed) return;

    tasks = tasks.filter(task => task.id !== id);

    saveTasks();
    renderTasks();
}

// TASK ACTIONS
taskList.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "edit") {
        editTask(id);
    }

    if (action === "delete") {
        deleteTask(id);
    }
});

// COMPLETE TASK
taskList.addEventListener("change", event => {
    if (!event.target.matches('[data-action="complete"]')) return;

    const id = event.target.dataset.id;

    tasks = tasks.map(task => {
        if (task.id === id) {
            return {
                ...task,
                status: event.target.checked ? "completed" : "pending"
            };
        }
        return task;
    });

    saveTasks();
    renderTasks();
});

// NAVIGATION FILTERS
function setFilter(filter) {
    currentFilter = filter;
    todayOnly = false;

    document.querySelectorAll(".nav-link[data-filter], .task-tab").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.filter === filter);
    });

    const titles = {
        all: "Dashboard",
        pending: "Tâches à faire",
        progress: "Tâches en cours",
        completed: "Tâches terminées"
    };

    document.getElementById("pageTitle").textContent = titles[filter] || "Dashboard";

    renderTasks();
}

document.querySelectorAll(".nav-link[data-filter], .task-tab").forEach(button => {
    button.addEventListener("click", () => {
        setFilter(button.dataset.filter);
        sidebar.classList.remove("open");
    });
});

// ALL TASKS
document.getElementById("allTasksBtn").addEventListener("click", () => {
    setFilter("all");
});

// TODAY TASKS
document.getElementById("todayBtn").addEventListener("click", () => {
    currentFilter = "all";
    todayOnly = true;

    document.querySelectorAll(".nav-link[data-filter], .task-tab")
        .forEach(btn => btn.classList.remove("active"));

    document.getElementById("pageTitle").textContent = "Aujourd'hui";

    renderTasks();
    sidebar.classList.remove("open");
});

// SEARCH AND FILTERS
searchInput.addEventListener("input", renderTasks);
priorityFilter.addEventListener("change", renderTasks);
sortFilter.addEventListener("change", renderTasks);

// CLEAR COMPLETED TASKS
document.getElementById("clearCompleted").addEventListener("click", () => {
    const completed = tasks.filter(t => t.status === "completed").length;

    if (completed === 0) {
        alert("Aucune tâche terminée à supprimer.");
        return;
    }

    if (!confirm(`Supprimer les ${completed} tâche(s) terminée(s) ?`)) {
        return;
    }

    tasks = tasks.filter(t => t.status !== "completed");

    saveTasks();
    renderTasks();
});

// DARK MODE
function applyTheme(theme) {
    document.body.classList.toggle("dark", theme === "dark");

    const icon = theme === "dark" ? "fa-sun" : "fa-moon";

    document.querySelectorAll(
        "#themeToggle i, #topThemeToggle i"
    ).forEach(element => {
        element.className = `fas ${icon}`;
    });

    document.querySelector("#themeToggle span").textContent =
        theme === "dark" ? "Mode clair" : "Mode sombre";
    
    localStorage.setItem(THEME_KEY, theme);
}

function toggleTheme() {
    const isDark = document.body.classList.contains("dark");
    applyTheme(isDark ? "light" : "dark");
}

document.getElementById("themeToggle").addEventListener("click", toggleTheme);
document.getElementById("topThemeToggle").addEventListener("click", toggleTheme);

// MOBILE SIDEBAR
document.getElementById("mobileMenu").addEventListener("click", () => {
    sidebar.classList.toggle("open");
});

document.addEventListener("click", event => {
    if (
        window.innerWidth <= 768 &&
        sidebar.classList.contains("open") &&
        !sidebar.contains(event.target) &&
        !event.target.closest("#mobileMenu")
    ) {
        sidebar.classList.remove("open");
    }
});

// INITIALIZATION
function init() {
    displayCurrentDate();

    const savedTheme = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(savedTheme);

    renderTasks();
}

init();
