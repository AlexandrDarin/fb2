const socket = io();
let currentFilter = 'all';
let searchQuery = '';

const contentDiv = document.getElementById('app-content');
const homeBtn = document.getElementById('home-btn');
const aboutBtn = document.getElementById('about-btn');

function setActiveButton(activeId) {
    [homeBtn, aboutBtn].forEach(btn => btn.classList.remove('active'));
    document.getElementById(activeId).classList.add('active');
}

async function loadContent(page) {
    try {
        const response = await fetch(`/content/${page}.html`);
        const html = await response.text();
        contentDiv.innerHTML = html;
        
        if (page === 'home') {
            initNotes();
            initPushButtons();
        }
    } catch (err) {
        contentDiv.innerHTML = `<p class="is-center text-error">Ошибка загрузки страницы.</p>`;
        console.error(err);
    }
}

homeBtn.addEventListener('click', () => {
    setActiveButton('home-btn');
    loadContent('home');
});

aboutBtn.addEventListener('click', () => {
    setActiveButton('about-btn');
    loadContent('about');
});

loadContent('home');

function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

async function subscribeToPush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
    try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array('BAMS2hmPz0l-ih_ETA_rtaOnZJPHTWYy154epw8jAb7_8I0L-wuVrG87pRM-Jotz_6yMFWBEvbMo61sf3773XeY')
        });
        await fetch('/subscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(subscription)
        });
        showToast('Уведомления включены! ✨', 'success');
    } catch (err) {
        console.error('Ошибка подписки на push:', err);
    }
}

async function unsubscribeFromPush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
        await fetch('/unsubscribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ endpoint: subscription.endpoint })
        });
        await subscription.unsubscribe();
        showToast('Уведомления отключены', 'info');
    }
}

function initPushButtons() {
    const enableBtn = document.getElementById('enable-push');
    const disableBtn = document.getElementById('disable-push');
    
    if (enableBtn && disableBtn) {
        enableBtn.addEventListener('click', async () => {
            if (Notification.permission === 'denied') {
                showToast('Уведомления запрещены в настройках браузера', 'error');
                return;
            }
            if (Notification.permission === 'default') {
                const permission = await Notification.requestPermission();
                if (permission !== 'granted') {
                    showToast('Необходимо разрешить уведомления', 'error');
                    return;
                }
            }
            await subscribeToPush();
            enableBtn.style.display = 'none';
            disableBtn.style.display = 'inline-block';
        });
        
        disableBtn.addEventListener('click', async () => {
            await unsubscribeFromPush();
            disableBtn.style.display = 'none';
            enableBtn.style.display = 'inline-block';
        });
        
        // Проверяем существующую подписку
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.ready.then(async (reg) => {
                const subscription = await reg.pushManager.getSubscription();
                if (subscription) {
                    enableBtn.style.display = 'none';
                    disableBtn.style.display = 'inline-block';
                }
            });
        }
    }
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    const icon = type === 'success' ? 'fa-crown' : 'fa-info-circle';
    toast.innerHTML = `
        <i class="fas ${icon}" style="color: #ffd700"></i>
        <span>${message}</span>
    `;
    document.body.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function updateNotesCount() {
    const notes = JSON.parse(localStorage.getItem('notes') || '[]');
    const countSpan = document.getElementById('notes-count');
    if (countSpan) {
        const count = notes.length;
        let word = 'заметок';
        if (count === 1) word = 'заметка';
        if (count >= 2 && count <= 4) word = 'заметки';
        countSpan.innerHTML = `<i class="fas fa-gem" style="color: #ffd700;"></i> ${count} ${word}`;
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function filterNotes(notes) {
    let filtered = notes;
    if (currentFilter === 'reminders') {
        filtered = filtered.filter(note => note.reminder);
    }
    if (searchQuery) {
        filtered = filtered.filter(note => 
            note.text.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }
    return filtered;
}

function displayNotes(notes) {
    const list = document.getElementById('notes-list');
    const emptyState = document.getElementById('empty-state');
    
    if (!list) return;
    
    const filteredNotes = filterNotes(notes);
    
    if (filteredNotes.length === 0) {
        if (emptyState) emptyState.style.display = 'block';
        list.innerHTML = '';
        return;
    }
    
    if (emptyState) emptyState.style.display = 'none';
    
    list.innerHTML = filteredNotes.map(note => `
        <div class="note-item">
            <div class="note-text">
                <i class="fas fa-star" style="color: #ffd700; font-size: 0.75rem; margin-right: 0.5rem;"></i>
                ${escapeHtml(note.text)}
                ${note.reminder ? `<span class="reminder-badge">
                    <i class="fas fa-bell"></i> ${new Date(note.reminder).toLocaleString()}
                </span>` : ''}
            </div>
            <button class="delete-btn" data-id="${note.id}">
                <i class="fas fa-trash-alt"></i>
            </button>
        </div>
    `).join('');
    
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const id = parseInt(btn.dataset.id);
            await deleteNote(id);
            showToast('Заметка удалена', 'success');
        });
    });
    
    updateNotesCount();
}

async function deleteNote(id) {
    try {
        await fetch(`/api/notes/${id}`, {
            method: 'DELETE'
        });
    } catch (err) {
        console.error('Ошибка удаления:', err);
    }
}

async function addNoteToServer(text, reminderTimestamp = null) {
    const newNote = {
        id: Date.now(),
        text: text,
        reminder: reminderTimestamp,
        createdAt: Date.now()
    };
    
    try {
        const response = await fetch('/api/notes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newNote)
        });
        const savedNote = await response.json();
        
        const notes = JSON.parse(localStorage.getItem('notes') || '[]');
        notes.push(savedNote);
        localStorage.setItem('notes', JSON.stringify(notes));
        
        if (reminderTimestamp) {
            socket.emit('newReminder', {
                id: savedNote.id,
                text: text,
                reminderTime: reminderTimestamp
            });
            showToast('✨ Задача с напоминанием создана!', 'success');
        } else {
            socket.emit('newTask', { text, timestamp: Date.now() });
            showToast('💎 Заметка добавлена!', 'success');
        }
        
        return savedNote;
    } catch (err) {
        console.error('Ошибка добавления:', err);
        showToast('Ошибка при добавлении', 'error');
        return null;
    }
}

async function clearAllNotes() {
    if (confirm('Вы уверены, что хотите удалить все заметки? Это действие нельзя отменить.')) {
        const notes = JSON.parse(localStorage.getItem('notes') || '[]');
        for (const note of notes) {
            await deleteNote(note.id);
        }
        showToast('Все заметки удалены', 'success');
    }
}

async function exportNotes() {
    const notes = JSON.parse(localStorage.getItem('notes') || '[]');
    if (notes.length === 0) {
        showToast('Нет заметок для экспорта', 'info');
        return;
    }
    const dataStr = JSON.stringify(notes, null, 2);
    const blob = new Blob([dataStr], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `notes-noir-${new Date().toISOString().slice(0,19)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('📥 Заметки экспортированы!', 'success');
}

function initNotes() {
    const form = document.getElementById('note-form');
    const input = document.getElementById('note-input');
    const reminderForm = document.getElementById('reminder-form');
    const reminderText = document.getElementById('reminder-text');
    const reminderTime = document.getElementById('reminder-time');
    const searchInput = document.getElementById('search-input');
    const clearAllBtn = document.getElementById('clear-all-btn');
    const exportBtn = document.getElementById('export-btn');
    
    syncNotesWithServer();
    
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const text = input.value.trim();
            if (text) {
                await addNoteToServer(text);
                input.value = '';
            }
        });
    }
    
    if (reminderForm) {
        reminderForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const text = reminderText.value.trim();
            const datetime = reminderTime.value;
            if (text && datetime) {
                const timestamp = new Date(datetime).getTime();
                if (timestamp > Date.now()) {
                    await addNoteToServer(text, timestamp);
                    reminderText.value = '';
                    reminderTime.value = '';
                } else {
                    showToast('Дата напоминания должна быть в будущем', 'error');
                }
            }
        });
    }
    
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            const notes = JSON.parse(localStorage.getItem('notes') || '[]');
            displayNotes(notes);
        });
    }
    
    if (clearAllBtn) {
        clearAllBtn.addEventListener('click', clearAllNotes);
    }
    
    if (exportBtn) {
        exportBtn.addEventListener('click', exportNotes);
    }
    
    const filterBtns = document.querySelectorAll('.filter-btn');
    if (filterBtns.length) {
        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                currentFilter = btn.dataset.filter;
                filterBtns.forEach(b => {
                    b.style.background = 'none';
                    b.style.border = '1px solid rgba(255, 215, 0, 0.3)';
                    b.style.color = '#a0a0a0';
                });
                btn.style.background = '#ff69b4';
                btn.style.border = 'none';
                btn.style.color = 'white';
                const notes = JSON.parse(localStorage.getItem('notes') || '[]');
                displayNotes(notes);
            });
        });
    }
}

async function syncNotesWithServer() {
    const localNotes = JSON.parse(localStorage.getItem('notes') || '[]');
    
    try {
        const response = await fetch('/api/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(localNotes)
        });
        const serverNotes = await response.json();
        
        localStorage.setItem('notes', JSON.stringify(serverNotes));
        
        const list = document.getElementById('notes-list');
        if (list) {
            displayNotes(serverNotes);
        }
    } catch (err) {
        console.error('Ошибка синхронизации:', err);
    }
}

socket.on('notesUpdated', (notes) => {
    localStorage.setItem('notes', JSON.stringify(notes));
    const list = document.getElementById('notes-list');
    if (list) {
        displayNotes(notes);
    }
    showToast('🔄 Заметки синхронизированы', 'success');
});

socket.on('taskAdded', (task) => {
    showToast(`👑 Новая задача: ${task.text}`, 'info');
});

window.addEventListener('online', () => {
    const badge = document.getElementById('status-badge');
    badge.className = 'status-badge status-online';
    badge.innerHTML = '<i class="fas fa-gem"></i> Online';
    showToast('Соединение восстановлено', 'success');
    syncNotesWithServer();
});

window.addEventListener('offline', () => {
    const badge = document.getElementById('status-badge');
    badge.className = 'status-badge status-offline';
    badge.innerHTML = '<i class="fas fa-plug"></i> Offline';
    showToast('Нет соединения с интернетом', 'error');
});

if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
        try {
            const reg = await navigator.serviceWorker.register('/sw.js');
            console.log('SW registered, scope:', reg.scope);
        } catch (err) {
            console.log('SW registration failed:', err);
        }
    });
}