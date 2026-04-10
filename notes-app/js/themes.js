// Доступные темы
const THEMES = {
    noir: {
        name: 'Черно-золотая',
        primary: '#ffd700',
        secondary: '#ffb347',
        accent: '#ff69b4',
        background: 'linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 50%, #0d0d0d 100%)',
        cardBg: 'rgba(20, 20, 20, 0.8)',
        text: '#e5e5e5'
    },
    royal: {
        name: 'Королевская синяя',
        primary: '#4169E1',
        secondary: '#1E90FF',
        accent: '#FFD700',
        background: 'linear-gradient(135deg, #0a0a2a 0%, #1a1a4a 50%, #0d0d3a 100%)',
        cardBg: 'rgba(20, 30, 60, 0.8)',
        text: '#e5e5e5'
    },
    emerald: {
        name: 'Изумрудная',
        primary: '#50C878',
        secondary: '#2E8B57',
        accent: '#FFD700',
        background: 'linear-gradient(135deg, #0a2a1a 0%, #1a4a2a 50%, #0d3a1a 100%)',
        cardBg: 'rgba(20, 60, 30, 0.8)',
        text: '#e5e5e5'
    },
    ruby: {
        name: 'Рубиновая',
        primary: '#E0115F',
        secondary: '#DC143C',
        accent: '#FFD700',
        background: 'linear-gradient(135deg, #2a0a1a 0%, #4a1a2a 50%, #3a0d1a 100%)',
        cardBg: 'rgba(60, 20, 40, 0.8)',
        text: '#e5e5e5'
    },
    platinum: {
        name: 'Платиновая',
        primary: '#E5E4E2',
        secondary: '#C0C0C0',
        accent: '#FF69B4',
        background: 'linear-gradient(135deg, #2a2a2a 0%, #3a3a3a 50%, #2a2a2a 100%)',
        cardBg: 'rgba(50, 50, 50, 0.8)',
        text: '#e5e5e5'
    },
    dawn: {
        name: 'Утренняя заря',
        primary: '#FF8C00',
        secondary: '#FFA500',
        accent: '#FF69B4',
        background: 'linear-gradient(135deg, #1a0a2a 0%, #2a1a4a 50%, #1a0a3a 100%)',
        cardBg: 'rgba(40, 30, 50, 0.8)',
        text: '#e5e5e5'
    }
};

// Текущая тема
let currentTheme = localStorage.getItem('theme') || 'noir';

// Применение темы
function applyTheme(themeId) {
    const theme = THEMES[themeId];
    if (!theme) return;
    
    const root = document.documentElement;
    root.style.setProperty('--primary-color', theme.primary);
    root.style.setProperty('--secondary-color', theme.secondary);
    root.style.setProperty('--accent-color', theme.accent);
    root.style.setProperty('--bg-gradient', theme.background);
    root.style.setProperty('--card-bg', theme.cardBg);
    root.style.setProperty('--text-color', theme.text);
    
    localStorage.setItem('theme', themeId);
    currentTheme = themeId;
    
    showToast(`Тема "${theme.name}" применена`, 'success');
}

// Создание панели выбора темы
function createThemePanel() {
    const panelHtml = `
        <div class="theme-panel">
            <h4><i class="fas fa-palette"></i> Выбор темы</h4>
            <div class="theme-grid">
                ${Object.entries(THEMES).map(([id, theme]) => `
                    <button class="theme-btn ${currentTheme === id ? 'active' : ''}" 
                            data-theme="${id}"
                            style="background: ${theme.primary}; border-color: ${theme.accent}">
                        <i class="fas fa-palette"></i>
                        <span>${theme.name}</span>
                    </button>
                `).join('')}
            </div>
            <div class="auto-theme-toggle">
                <label>
                    <input type="checkbox" id="auto-theme" ${localStorage.getItem('autoTheme') === 'true' ? 'checked' : ''}>
                    Автоматическая смена по времени
                </label>
            </div>
        </div>
    `;
    
    return panelHtml;
}

// Автоматическая смена темы по времени
function initAutoTheme() {
    const autoTheme = localStorage.getItem('autoTheme') === 'true';
    if (!autoTheme) return;
    
    const hour = new Date().getHours();
    let themeId = 'noir';
    
    if (hour >= 6 && hour < 12) themeId = 'dawn';
    else if (hour >= 12 && hour < 18) themeId = 'royal';
    else if (hour >= 18 && hour < 22) themeId = 'ruby';
    else themeId = 'noir';
    
    applyTheme(themeId);
}

// Переключение автоматической темы
function toggleAutoTheme(enabled) {
    localStorage.setItem('autoTheme', enabled);
    if (enabled) {
        initAutoTheme();
        showToast('Автоматическая смена темы включена', 'success');
    } else {
        showToast('Автоматическая смена темы отключена', 'info');
    }
}