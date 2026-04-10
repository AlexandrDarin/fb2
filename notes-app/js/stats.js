// Статистика использования
function getStats() {
    const notes = JSON.parse(localStorage.getItem('notes') || '[]');
    const now = Date.now();
    const today = new Date().setHours(0, 0, 0, 0);
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    
    // Статистика по заметкам
    const stats = {
        total: notes.length,
        withReminders: notes.filter(n => n.reminder).length,
        withPriority: notes.filter(n => n.priority).length,
        withCategory: notes.filter(n => n.category).length,
        createdToday: notes.filter(n => n.createdAt >= today).length,
        createdThisWeek: notes.filter(n => n.createdAt >= weekAgo).length,
        byCategory: {},
        byPriority: { high: 0, medium: 0, low: 0 },
        longestNote: '',
        longestNoteLength: 0,
        favoriteTime: getFavoriteTime(notes),
        streak: calculateStreak(notes)
    };
    
    // Подсчет по категориям
    notes.forEach(note => {
        if (note.category) {
            stats.byCategory[note.category] = (stats.byCategory[note.category] || 0) + 1;
        }
        if (note.priority) {
            stats.byPriority[note.priority]++;
        }
        if (note.text.length > stats.longestNoteLength) {
            stats.longestNoteLength = note.text.length;
            stats.longestNote = note.text;
        }
    });
    
    return stats;
}

// Любимое время для создания заметок
function getFavoriteTime(notes) {
    const hours = Array(24).fill(0);
    notes.forEach(note => {
        const hour = new Date(note.createdAt).getHours();
        hours[hour]++;
    });
    const maxHour = hours.indexOf(Math.max(...hours));
    return `${maxHour}:00 - ${maxHour + 1}:00`;
}

// Расчет непрерывной серии (стрик)
function calculateStreak(notes) {
    if (notes.length === 0) return 0;
    
    const dates = [...new Set(notes.map(n => 
        new Date(n.createdAt).toDateString()
    ))].sort();
    
    let streak = 1;
    let currentStreak = 1;
    
    for (let i = 1; i < dates.length; i++) {
        const prevDate = new Date(dates[i-1]);
        const currDate = new Date(dates[i]);
        const diffDays = (currDate - prevDate) / (1000 * 60 * 60 * 24);
        
        if (diffDays === 1) {
            currentStreak++;
            streak = Math.max(streak, currentStreak);
        } else if (diffDays > 1) {
            currentStreak = 1;
        }
    }
    
    return streak;
}

// Отображение статистики
function displayStats() {
    const stats = getStats();
    const statsHtml = `
        <div class="stats-grid">
            <div class="stat-card">
                <i class="fas fa-tasks"></i>
                <div class="stat-number">${stats.total}</div>
                <div class="stat-label">Всего заметок</div>
            </div>
            <div class="stat-card">
                <i class="fas fa-bell"></i>
                <div class="stat-number">${stats.withReminders}</div>
                <div class="stat-label">С напоминанием</div>
            </div>
            <div class="stat-card">
                <i class="fas fa-chart-line"></i>
                <div class="stat-number">${stats.streak}</div>
                <div class="stat-label">Дней подряд</div>
            </div>
            <div class="stat-card">
                <i class="fas fa-clock"></i>
                <div class="stat-number">${stats.favoriteTime}</div>
                <div class="stat-label">Любимое время</div>
            </div>
        </div>
        <div class="achievement-badge ${stats.total >= 10 ? 'unlocked' : 'locked'}">
            <i class="fas ${stats.total >= 10 ? 'fa-crown' : 'fa-lock'}"></i>
            <span>${stats.total >= 10 ? 'Мастер заметок' : '10 заметок до достижения'}</span>
        </div>
    `;
    
    const statsContainer = document.getElementById('stats-container');
    if (statsContainer) {
        statsContainer.innerHTML = statsHtml;
    }
}