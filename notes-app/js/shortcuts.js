// Горячие клавиши для приложения
const SHORTCUTS = {
    'Ctrl+N': { action: 'newNote', description: 'Новая заметка' },
    'Ctrl+F': { action: 'focusSearch', description: 'Поиск' },
    'Ctrl+E': { action: 'editLastNote', description: 'Редактировать последнюю' },
    'Ctrl+D': { action: 'deleteLastNote', description: 'Удалить последнюю' },
    'Ctrl+S': { action: 'saveNote', description: 'Сохранить' },
    'Ctrl+H': { action: 'home', description: 'На главную' },
    'Ctrl+A': { action: 'about', description: 'О приложении' },
    'Escape': { action: 'clearSearch', description: 'Очистить поиск' },
    '?': { action: 'showShortcuts', description: 'Показать справку' }
};

// Инициализация горячих клавиш
function initShortcuts() {
    document.addEventListener('keydown', (e) => {
        const key = `${e.ctrlKey ? 'Ctrl+' : ''}${e.key === 'Escape' ? 'Escape' : e.key.toUpperCase()}`;
        const shortcut = SHORTCUTS[key];
        
        if (shortcut) {
            e.preventDefault();
            executeShortcut(shortcut.action);
        }
    });
}

// Выполнение действия по горячей клавише
function executeShortcut(action) {
    switch(action) {
        case 'newNote':
            document.getElementById('note-input')?.focus();
            break;
        case 'focusSearch':
            document.getElementById('search-input')?.focus();
            break;
        case 'editLastNote':
            editLastNote();
            break;
        case 'deleteLastNote':
            deleteLastNote();
            break;
        case 'saveNote':
            document.getElementById('note-form')?.dispatchEvent(new Event('submit'));
            break;
        case 'home':
            document.getElementById('home-btn')?.click();
            break;
        case 'about':
            document.getElementById('about-btn')?.click();
            break;
        case 'clearSearch':
            const searchInput = document.getElementById('search-input');
            if (searchInput) {
                searchInput.value = '';
                searchInput.dispatchEvent(new Event('input'));
            }
            break;
        case 'showShortcuts':
            showShortcutsHelp();
            break;
    }
}

// Показать справку по горячим клавишам
function showShortcutsHelp() {
    const helpHtml = `
        <div class="shortcuts-modal">
            <div class="modal-header">
                <i class="fas fa-keyboard"></i>
                <h3>Горячие клавиши</h3>
                <button class="close-modal">&times;</button>
            </div>
            <div class="modal-body">
                ${Object.entries(SHORTCUTS).map(([key, info]) => `
                    <div class="shortcut-item">
                        <kbd>${key}</kbd>
                        <span>${info.description}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = helpHtml;
    document.body.appendChild(modal);
    
    modal.querySelector('.close-modal').onclick = () => modal.remove();
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
}

// Редактирование последней заметки
async function editLastNote() {
    const notes = JSON.parse(localStorage.getItem('notes') || '[]');
    if (notes.length === 0) return;
    
    const lastNote = notes[notes.length - 1];
    const newText = prompt('Редактировать заметку:', lastNote.text);
    
    if (newText && newText !== lastNote.text) {
        await deleteNote(lastNote.id);
        await addNoteToServer(newText, lastNote.reminder);
        showToast('Заметка обновлена', 'success');
    }
}

// Удаление последней заметки
async function deleteLastNote() {
    const notes = JSON.parse(localStorage.getItem('notes') || '[]');
    if (notes.length === 0) return;
    
    const lastNote = notes[notes.length - 1];
    if (confirm('Удалить последнюю заметку?')) {
        await deleteNote(lastNote.id);
        showToast('Последняя заметка удалена', 'success');
    }
}