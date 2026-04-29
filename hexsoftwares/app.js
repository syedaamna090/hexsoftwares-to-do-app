document.addEventListener("DOMContentLoaded", () => {

  // ================= STATE =================
  let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
  let isDark = localStorage.getItem("theme") === "dark";
  let filter = "all";
  let notified = new Set();

  // ================= ELEMENTS =================
  const list = document.getElementById("taskList");
  const themeBtn = document.getElementById("themeToggle");

  // ================= THEME INIT =================
  if (isDark) document.body.classList.add("dark");

  themeBtn.onclick = () => {
    document.body.classList.toggle("dark");
    isDark = !isDark;
    localStorage.setItem("theme", isDark ? "dark" : "light");
  };

  // ================= NOTIFICATIONS =================
  if ("Notification" in window && Notification.permission !== "granted") {
    Notification.requestPermission();
  }

  // ================= SAVE =================
  function save() {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }

  // ================= ADD TASK =================
  window.addTask = function () {
    const text = document.getElementById("taskInput").value.trim();
    const date = document.getElementById("dueDate").value;
    const priority = document.getElementById("priority").value;

    if (!text) return;

    tasks.push({
      id: Date.now(),
      text,
      date,
      priority,
      completed: false
    });

    document.getElementById("taskInput").value = "";
    document.getElementById("dueDate").value = "";

    save();
    render();
  };

  // ================= RENDER =================
  function render() {
    list.innerHTML = "";

    const filteredTasks = tasks.filter(task => {
      if (filter === "active") return !task.completed;
      if (filter === "completed") return task.completed;
      return true;
    });

    filteredTasks.forEach(task => {
      const li = document.createElement("li");

      li.className = task.priority;
      li.dataset.id = task.id;
      li.draggable = true;

      li.innerHTML = `
        <div class="task-info">
          <span class="task-text ${task.completed ? "done" : ""}">
            ${task.text}
          </span>

          <span class="task-date">
            ${task.date ? `Due: ${task.date}` : ""}
            ${task.date ? " | " : ""}
            Priority: ${task.priority}
          </span>
        </div>

        <div class="actions">
          <button onclick="startEdit(${task.id})">✏️</button>
          <button onclick="deleteTask(${task.id})">❌</button>
        </div>
      `;

      // toggle complete
      li.querySelector(".task-text").onclick = () => toggle(task.id);

      // drag
      li.addEventListener("dragstart", () => li.classList.add("dragging"));
      li.addEventListener("dragend", () => {
        li.classList.remove("dragging");
        updateOrder();
      });

      list.appendChild(li);
    });
  }

  // ================= TOGGLE COMPLETE =================
  window.toggle = function (id) {
    tasks = tasks.map(t =>
      t.id === id ? { ...t, completed: !t.completed } : t
    );

    save();
    render();
  };

  // ================= DELETE =================
  window.deleteTask = function (id) {
    tasks = tasks.filter(t => t.id !== id);
    notified.delete(id);

    save();
    render();
  };

  // ================= EDIT =================
  window.startEdit = function (id) {
    const li = document.querySelector(`li[data-id="${id}"]`);
    const task = tasks.find(t => t.id === id);

    li.innerHTML = `
      <input type="text" class="editInput" value="${task.text}">
      <button onclick="saveEdit(${id})">Save</button>
    `;
  };

  window.saveEdit = function (id) {
    const li = document.querySelector(`li[data-id="${id}"]`);
    const input = li.querySelector(".editInput");

    const newText = input.value.trim();
    if (!newText) return;

    tasks = tasks.map(t =>
      t.id === id ? { ...t, text: newText } : t
    );

    save();
    render();
  };

  // ================= FILTER =================
  window.setFilter = function (type) {
    filter = type;
    render();
  };

  // ================= DRAG & DROP =================
  list.addEventListener("dragover", e => {
    e.preventDefault();

    const dragging = document.querySelector(".dragging");
    if (!dragging) return;

    const after = getAfterElement(list, e.clientY);

    if (!after) list.appendChild(dragging);
    else list.insertBefore(dragging, after);
  });

  function getAfterElement(container, y) {
    const items = [...container.querySelectorAll("li:not(.dragging)")];

    return items.reduce((closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;

      if (offset < 0 && offset > closest.offset) {
        return { offset, element: child };
      }

      return closest;
    }, { offset: -Infinity }).element;
  }

  function updateOrder() {
    const ids = [...document.querySelectorAll("li")].map(li =>
      Number(li.dataset.id)
    );

    tasks.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    save();
  }

  // ================= NOTIFICATIONS =================
  setInterval(() => {
    const today = new Date().toISOString().split("T")[0];

    tasks.forEach(task => {
      if (
        task.date === today &&
        !task.completed &&
        Notification.permission === "granted" &&
        !notified.has(task.id)
      ) {
        new Notification("Task Reminder", {
          body: task.text
        });

        notified.add(task.id);
      }
    });
  }, 60000);

  // ================= INIT =================
  render();

});