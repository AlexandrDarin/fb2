// Категории заметок
const CATEGORIES = {
    work: { name: 'Работа', icon: 'fa-briefcase', color: '#ffd700' },
    personal: { name: 'Личное', icon: 'fa-heart', color: '#ff69b4' },
    ideas: { name: 'Идеи', icon: 'fa-lightbulb', color: '#ffb347' },
    shopping: { name: 'Покупки', icon: 'fa-shopping-cart', color: '#10b981' },
    health: { name: 'Здоровье', icon: 'fa-heartbeat', color: '#ef4444' },
    learning: { name: 'Обучение', icon: 'fa-graduation-cap', color: '#8b5cf6' }
};

// Приоритеты задач
const PRIORITIES = {
    high: { name: 'Высокий', icon: 'fa-arrow-up', color: '#ef4444', level: 3 },
    medium: { name: 'Средний', icon: 'fa-minus', color: '#ffb347', level: 2 },
    low: { name: 'Низкий', icon: 'fa-arrow-down', color: '#10b981', level: 1 }
};

// Функция для добавления категории к заметке
function addCategoryToNote(noteId, categoryId) {
    const notes = JSON.parse(localStorage.getItem('notes') || '[]');
    const noteIndex = notes.findIndex(n => n.id === noteId);
    if (noteIndex !== -1) {
        notes[noteIndex].category = categoryId;
        localStorage.setItem('notes', JSON.stringify(notes));
        return true;
    }
    return false;
}

// Функция для добавления приоритета к заметке
function addPriorityToNote(noteId, priorityId) {
    const notes = JSON.parse(localStorage.getItem('notes') || '[]');
    const noteIndex = notes.findIndex(n => n.id === noteId);
    if (noteIndex !== -1) {
        notes[noteIndex].priority = priorityId;
        localStorage.setItem('notes', JSON.stringify(notes));
        return true;
    }
    return false;
}

// Фильтрация по категории
function filterByCategory(notes, categoryId) {
    if (!categoryId) return notes;
    return notes.filter(note => note.category === categoryId);
}

// Сортировка по приоритету
function sortByPriority(notes) {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return [...notes].sort((a, b) => {
        const priorityA = priorityOrder[a.priority] || 0;
        const priorityB = priorityOrder[b.priority] || 0;
        return priorityB - priorityA;
    });
}