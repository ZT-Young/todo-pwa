(() => {
  const STORAGE_KEY = 'todo_list';
  let todos = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  let currentFilter = 'all';
  let editingId = null;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // Elements
  const todoInput = $('#todoInput');
  const prioritySelect = $('#prioritySelect');
  const addBtn = $('#addBtn');
  const todoList = $('#todoList');
  const emptyState = $('#emptyState');
  const stats = $('#stats');
  const footer = $('#footer');
  const editModal = $('#editModal');
  const editInput = $('#editInput');
  const editPriority = $('#editPriority');

  // Generate unique ID
  const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // Format time
  const formatTime = (ts) => {
    const d = new Date(ts);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const time = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    if (isToday) return `今天 ${time}`;
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) return `昨天 ${time}`;
    return d.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) + ' ' + time;
  };

  // Save to localStorage
  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));

  // Render
  const render = () => {
    const filtered = todos.filter(t => {
      if (currentFilter === 'pending') return !t.done;
      if (currentFilter === 'done') return t.done;
      return true;
    });

    // Stats
    const pending = todos.filter(t => !t.done).length;
    const done = todos.filter(t => t.done).length;
    stats.textContent = `${pending} 个待办 · ${done} 个已完成`;

    // Empty state
    emptyState.style.display = filtered.length ? 'none' : 'block';
    footer.style.display = todos.length ? 'flex' : 'none';

    // List
    todoList.innerHTML = filtered.map(t => `
      <li class="todo-item ${t.done ? 'done' : ''}" data-id="${t.id}">
        <div class="todo-check ${t.done ? 'done' : ''}" data-action="toggle"></div>
        <span class="priority-dot ${t.priority}"></span>
        <div class="todo-content">
          <div class="todo-text">${escapeHtml(t.text)}</div>
          <div class="todo-time">${formatTime(t.createdAt)}</div>
        </div>
        <div class="todo-actions">
          <button data-action="edit" aria-label="编辑">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
          <button class="btn-delete" data-action="delete" aria-label="删除">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path>
            </svg>
          </button>
        </div>
      </li>
    `).join('');
  };

  const escapeHtml = (str) => {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  };

  // Add todo
  const addTodo = () => {
    const text = todoInput.value.trim();
    if (!text) return;
    todos.unshift({
      id: genId(),
      text,
      priority: prioritySelect.value,
      done: false,
      createdAt: Date.now()
    });
    save();
    render();
    todoInput.value = '';
    todoInput.focus();
  };

  // Event: Add
  addBtn.addEventListener('click', addTodo);
  todoInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addTodo();
  });

  // Event: Toggle / Edit / Delete (event delegation)
  todoList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const li = btn.closest('.todo-item');
    const id = li?.dataset.id;
    if (!id) return;

    const action = btn.dataset.action;
    if (action === 'toggle') {
      const todo = todos.find(t => t.id === id);
      if (todo) todo.done = !todo.done;
      save();
      render();
    } else if (action === 'edit') {
      openEdit(id);
    } else if (action === 'delete') {
      li.classList.add('removing');
      setTimeout(() => {
        todos = todos.filter(t => t.id !== id);
        save();
        render();
      }, 300);
    }
  });

  // Filters
  $$('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      render();
    });
  });

  // Edit modal
  const openEdit = (id) => {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    editingId = id;
    editInput.value = todo.text;
    editPriority.value = todo.priority;
    editModal.classList.add('show');
    editInput.focus();
  };

  $('#editCancel').addEventListener('click', () => {
    editModal.classList.remove('show');
    editingId = null;
  });

  $('#editSave').addEventListener('click', () => {
    const text = editInput.value.trim();
    if (!text || !editingId) return;
    const todo = todos.find(t => t.id === editingId);
    if (todo) {
      todo.text = text;
      todo.priority = editPriority.value;
    }
    save();
    render();
    editModal.classList.remove('show');
    editingId = null;
  });

  editModal.addEventListener('click', (e) => {
    if (e.target === editModal) {
      editModal.classList.remove('show');
      editingId = null;
    }
  });

  // Clear buttons
  $('#clearDone').addEventListener('click', () => {
    if (!confirm('确定清除所有已完成的待办？')) return;
    todos = todos.filter(t => !t.done);
    save();
    render();
  });

  $('#clearAll').addEventListener('click', () => {
    if (!confirm('确定清空所有待办？此操作不可撤销。')) return;
    todos = [];
    save();
    render();
  });

  // Touch: swipe to delete
  let touchStartX = 0;
  todoList.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  todoList.addEventListener('touchend', (e) => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (diff < -80) {
      const li = e.target.closest('.todo-item');
      if (li) {
        const id = li.dataset.id;
        li.classList.add('removing');
        setTimeout(() => {
          todos = todos.filter(t => t.id !== id);
          save();
          render();
        }, 300);
      }
    }
  }, { passive: true });

  // Init
  render();

  // Register Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
