// AI функции для умной работы с заметками

// Автоматическая категоризация на основе текста
function autoCategorize(text) {
    const keywords = {
        work: ['работа', 'проект', 'дедлайн', 'встреча', 'отчет', 'задача', 'бизнес'],
        personal: ['личное', 'семья', 'друг', 'встретиться', 'позвонить', 'дом'],
        ideas: ['идея', 'проект', 'создать', 'разработать', 'придумать', 'инновация'],
        shopping: ['купить', 'магазин', 'продукты', 'покупка', 'товар', 'цена'],
        health: ['здоровье', 'спорт', 'тренировка', 'бег', 'фитнес', 'диета', 'врач'],
        learning: ['учить', 'курс', 'лекция', 'книга', 'статья', 'образование']
    };
    
    let bestCategory = null;
    let maxMatches = 0;
    
    for (const [category, words] of Object.entries(keywords)) {
        const matches = words.filter(word => text.toLowerCase().includes(word)).length;
        if (matches > maxMatches) {
            maxMatches = matches;
            bestCategory = category;
        }
    }
    
    return bestCategory;
}

// Генерация заголовка для заметки
function generateTitle(text) {
    const words = text.split(' ');
    if (words.length <= 5) return text;
    return words.slice(0, 5).join(' ') + '...';
}

// Поиск похожих заметок
function findSimilarNotes(noteId, notes) {
    const targetNote = notes.find(n => n.id === noteId);
    if (!targetNote) return [];
    
    const similar = [];
    for (const note of notes) {
        if (note.id === noteId) continue;
        
        let similarity = 0;
        const targetWords = targetNote.text.toLowerCase().split(' ');
        const noteWords = note.text.toLowerCase().split(' ');
        
        targetWords.forEach(word => {
            if (noteWords.includes(word)) similarity++;
        });
        
        if (similarity > 0) {
            similar.push({ ...note, similarity });
        }
    }
    
    return similar.sort((a, b) => b.similarity - a.similarity).slice(0, 3);
}

// Суммаризация длинных заметок
function summarizeNote(text, maxLength = 100) {
    if (text.length <= maxLength) return text;
    
    const sentences = text.split(/[.!?]+/);
    let summary = '';
    
    for (const sentence of sentences) {
        if ((summary + sentence).length <= maxLength) {
            summary += sentence + '.';
        } else {
            break;
        }
    }
    
    return summary || text.slice(0, maxLength) + '...';
}

// Умные напоминания
function suggestReminderTime(text) {
    const urgencyKeywords = {
        high: ['срочно', 'важно', 'дедлайн', 'сегодня', 'завтра'],
        medium: ['скоро', 'на днях', 'на этой неделе'],
        low: ['потом', 'когда-нибудь', 'возможно']
    };
    
    for (const [level, words] of Object.entries(urgencyKeywords)) {
        if (words.some(word => text.toLowerCase().includes(word))) {
            const delays = { high: 1, medium: 3, low: 7 };
            const reminderDate = new Date();
            reminderDate.setDate(reminderDate.getDate() + delays[level]);
            return reminderDate.getTime();
        }
    }
    
    return null;
}

// Добавление AI подсказок в интерфейс
function addAISuggestions() {
    const input = document.getElementById('note-input');
    if (!input) return;
    
    const suggestionBox = document.createElement('div');
    suggestionBox.className = 'ai-suggestions';
    suggestionBox.style.display = 'none';
    input.parentNode.appendChild(suggestionBox);
    
    input.addEventListener('input', debounce(async () => {
        const text = input.value.trim();
        if (text.length < 3) {
            suggestionBox.style.display = 'none';
            return;
        }
        
        const category = autoCategorize(text);
        const reminder = suggestReminderTime(text);
        
        if (category || reminder) {
            suggestionBox.innerHTML = `
                <div class="suggestion-title">
                    <i class="fas fa-robot"></i> AI подсказки
                </div>
                ${category ? `
                    <div class="suggestion-item" data-action="categorize" data-value="${category}">
                        <i class="fas fa-tag"></i> Категория: ${CATEGORIES[category]?.name}
                    </div>
                ` : ''}
                ${reminder ? `
                    <div class="suggestion-item" data-action="reminder" data-value="${reminder}">
                        <i class="fas fa-bell"></i> Добавить напоминание?
                    </div>
                ` : ''}
            `;
            suggestionBox.style.display = 'block';
            
            // Обработчики для подсказок
            suggestionBox.querySelectorAll('.suggestion-item').forEach(item => {
                item.addEventListener('click', () => {
                    const action = item.dataset.action;
                    const value = item.dataset.value;
                    
                    if (action === 'categorize') {
                        showCategorySelector(value);
                    } else if (action === 'reminder') {
                        setReminderFromAI(parseInt(value));
                    }
                    
                    suggestionBox.style.display = 'none';
                });
            });
        } else {
            suggestionBox.style.display = 'none';
        }
    }, 500));
}

// Debounce функция
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}