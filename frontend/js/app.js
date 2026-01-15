// ==================== CONFIG ====================

const API_URL = 'http://localhost:5000/api';

// ==================== GLOBAL STATE ====================

let habits = [];
let currentHabit = null;

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    loadDashboard();
});

function initializeApp() {
    updateDateDisplay();
    setInterval(updateDateDisplay, 60000); // Aktualizuj co minutę
}

function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', handleNavigation);
    });

    // Add Habit Form
    document.getElementById('addHabitForm').addEventListener('submit', handleAddHabit);

    // Modal
    const modal = document.getElementById('habitModal');
    document.querySelector('.modal-close').addEventListener('click', () => {
        closeModal();
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
}

// ==================== NAVIGATION ====================

function handleNavigation(e) {
    const view = e.currentTarget.dataset.view;

    // Update active button
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    e.currentTarget.classList.add('active');

    // Update active view
    document.querySelectorAll('.view').forEach(view => {
        view.classList.remove('active');
    });
    document.getElementById(view).classList.add('active');

    // Load view data
    if (view === 'dashboard') loadDashboard();
    if (view === 'habits') loadHabits();
    if (view === 'stats') loadStats();
}

// ==================== DASHBOARD ====================

async function loadDashboard() {
    try {
        // Pobrań wszystkie nawyki
        const response = await fetch(`${API_URL}/habits`);
        habits = await response.json();

        // Pobrań summary stats
        const statsResponse = await fetch(`${API_URL}/stats/summary`);
        const stats = await statsResponse.json();

        // Update stats cards
        document.getElementById('totalHabits').textContent = stats.total_habits;
        document.getElementById('todayCompletion').textContent = stats.today_completion + '%';

        // Liczenie największego streaka
        let maxStreak = 0;
        for (let habit of habits) {
            const habitStats = habit.stats || {};
            if (habitStats.streak > maxStreak) {
                maxStreak = habitStats.streak;
            }
        }
        document.getElementById('currentStreak').textContent = maxStreak;

        // Renderuj nawyki na dzisiaj
        renderTodayHabits();
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

function renderTodayHabits() {
    const container = document.getElementById('todayHabits');
    container.innerHTML = '';

    if (habits.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary);">Brak nawyków</p>';
        return;
    }

    const today = new Date().toISOString().split('T')[0];

    habits.forEach(habit => {
        const todayLog = (habit.logs || []).find(log => log.date === today);
        const isCompleted = todayLog && todayLog.completed;

        const element = document.createElement('div');
        element.className = `habit-item ${isCompleted ? 'completed' : ''}`;
        element.style.borderLeftColor = habit.color;

        element.innerHTML = `
            <div class="habit-info">
                <div class="habit-name">${habit.name}</div>
                <div class="habit-category">${habit.category}</div>
            </div>
            <input type="checkbox" class="checkbox" ${isCompleted ? 'checked' : ''} 
                   onchange="toggleHabitToday(${habit.id}, this.checked)">
        `;

        container.appendChild(element);
    });
}

async function toggleHabitToday(habitId, completed) {
    try {
        const today = new Date().toISOString().split('T')[0];
        await fetch(`${API_URL}/habits/${habitId}/log`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                date: today,
                completed: completed
            })
        });
        loadDashboard();
    } catch (error) {
        console.error('Error toggling habit:', error);
    }
}

// ==================== HABITS ====================

async function loadHabits() {
    try {
        const response = await fetch(`${API_URL}/habits`);
        habits = await response.json();
        renderHabits();
    } catch (error) {
        console.error('Error loading habits:', error);
    }
}

function renderHabits() {
    const container = document.getElementById('habitsList');
    const emptyState = document.getElementById('emptyState');

    if (habits.length === 0) {
        container.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }

    container.style.display = 'grid';
    emptyState.style.display = 'none';
    container.innerHTML = '';

    habits.forEach(habit => {
        const stats = habit.stats || { completed_days: 0, total_days: 0, completion_rate: 0, streak: 0 };
        
        const card = document.createElement('div');
        card.className = 'habit-card';
        card.style.borderColor = habit.color;

        card.innerHTML = `
            <div class="habit-header">
                <div>
                    <div class="habit-title">${habit.name}</div>
                    <div class="habit-category-badge">${habit.category}</div>
                </div>
                <div class="habit-actions">
                    <button class="btn-small" onclick="showEditForm(${habit.id})">✏️</button>
                    <button class="btn-small" onclick="deleteHabit(${habit.id})">🗑️</button>
                </div>
            </div>

            <p style="color: var(--text-secondary); font-size: 13px; margin-bottom: 10px;">
                ${habit.description || 'Brak opisu'}
            </p>

            <div class="habit-stats-mini">
                <div class="stat-mini">
                    <div class="stat-mini-value">${stats.completion_rate}%</div>
                    <div class="stat-mini-label">Wykonanie</div>
                </div>
                <div class="stat-mini">
                    <div class="stat-mini-value">${stats.streak}</div>
                    <div class="stat-mini-label">Seria</div>
                </div>
            </div>

            <button class="btn btn-secondary" style="width: 100%; margin-top: 15px;" 
                    onclick="showHabitDetails(${habit.id})">
                Szczegóły →
            </button>
        `;

        container.appendChild(card);
    });
}

async function handleAddHabit(e) {
    e.preventDefault();

    const name = document.getElementById('habitName').value;
    const description = document.getElementById('habitDescription').value;
    const category = document.getElementById('habitCategory').value;
    const color = document.querySelector('input[name="color"]:checked').value;

    try {
        const response = await fetch(`${API_URL}/habits`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, description, category, color })
        });

        if (response.ok) {
            // Reset form
            e.target.reset();
            // Refresh data
            loadHabits();
            loadDashboard();
            // Show success message
            alert('✅ Nawyk dodany!');
        } else {
            alert('❌ Błąd: Nawyk z taką nazwą już istnieje');
        }
    } catch (error) {
        console.error('Error adding habit:', error);
        alert('❌ Błąd podczas dodawania nawyku');
    }
}

async function deleteHabit(habitId) {
    if (!confirm('Czy na pewno chcesz usunąć ten nawyk?')) return;

    try {
        await fetch(`${API_URL}/habits/${habitId}`, { method: 'DELETE' });
        loadHabits();
        loadDashboard();
    } catch (error) {
        console.error('Error deleting habit:', error);
    }
}

// ==================== HABIT DETAILS MODAL ====================

async function showHabitDetails(habitId) {
    try {
        const response = await fetch(`${API_URL}/habits/${habitId}`);
        const habit = await response.json();
        currentHabit = habit;

        const stats = habit.stats || { completed_days: 0, total_days: 0, completion_rate: 0, streak: 0 };

        let calendarHtml = renderCalendar(habit.logs || []);

        const modalBody = document.getElementById('modalBody');
        modalBody.innerHTML = `
            <h2 style="color: ${habit.color}; margin-bottom: 10px;">${habit.name}</h2>
            <div style="color: var(--text-secondary); font-size: 13px; margin-bottom: 20px;">
                ${habit.category}
            </div>

            ${habit.description ? `
            <div style="background: rgba(0,0,0,0.3); padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 3px solid ${habit.color};">
                <h4 style="color: var(--secondary); margin-bottom: 10px; font-size: 14px;">📝 Opis</h4>
                <p style="color: var(--text-primary); font-size: 14px; line-height: 1.5;">${habit.description}</p>
            </div>
            ` : ''}

            <div class="stat-card" style="background: none; border-color: ${habit.color}; margin-bottom: 20px;">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                    <div>
                        <div style="font-size: 24px; color: ${habit.color}; font-weight: bold;">${stats.streak}</div>
                        <div style="color: var(--text-secondary); font-size: 12px;">Seria</div>
                    </div>
                    <div>
                        <div style="font-size: 24px; color: ${habit.color}; font-weight: bold;">${stats.completion_rate}%</div>
                        <div style="color: var(--text-secondary); font-size: 12px;">Wykonanie</div>
                    </div>
                </div>
            </div>

            <div style="margin-bottom: 20px;">
                <h4 style="color: var(--secondary); margin-bottom: 10px;">Progres (ostatnie 30 dni)</h4>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${stats.completion_rate}%; background-color: ${habit.color};"></div>
                </div>
                <div style="text-align: right; color: var(--text-secondary); font-size: 12px;">
                    ${stats.completed_days} / ${stats.total_days} dni
                </div>
            </div>

            <h4 style="color: var(--secondary); margin-bottom: 10px;">Kalendarz (ostatnie 30 dni)</h4>
            ${calendarHtml}

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 20px;">
                <button class="btn btn-primary" onclick="openMarkModal(${habitId})">
                    Zaznacz dziś ✓
                </button>
                <button class="btn btn-secondary" onclick="editHabitFromModal(${habitId})">
                    ✏️ Edytuj
                </button>
            </div>
        `;

        document.getElementById('habitModal').classList.add('active');
    } catch (error) {
        console.error('Error loading habit details:', error);
    }
}

function renderCalendar(logs) {
    const today = new Date();
    let html = '<div class="calendar">';

    // Days of week header
    const daysOfWeek = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
    html += '<div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px; margin-bottom: 10px;">';
    daysOfWeek.forEach(day => {
        html += `<div style="text-align: center; color: var(--text-secondary); font-size: 11px; font-weight: bold;">${day}</div>`;
    });
    html += '</div>';

    // Calendar grid
    html += '<div class="calendar-grid">';

    for (let i = 29; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];

        const log = logs.find(l => l.date === dateStr);
        const isCompleted = log && log.completed;
        const isToday = dateStr === today.toISOString().split('T')[0];

        const classes = [
            'calendar-day',
            isCompleted ? 'completed' : '',
            isToday ? 'today' : ''
        ].filter(c => c).join(' ');

        html += `<div class="${classes}">${date.getDate()}</div>`;
    }

    html += '</div></div>';
    return html;
}

function closeModal() {
    document.getElementById('habitModal').classList.remove('active');
    currentHabit = null;
}

function openMarkModal(habitId) {
    const today = new Date().toISOString().split('T')[0];
    const habit = habits.find(h => h.id === habitId);
    const todayLog = (habit.logs || []).find(log => log.date === today);

    const notes = prompt('Dodaj notatkę (opcjonalnie):', todayLog?.notes || '');
    if (notes !== null) {
        toggleHabitToday(habitId, true);
        closeModal();
    }
}

function editHabit(habitId) {
    editHabitFromModal(habitId);
}

async function showEditForm(habitId) {
    try {
        const response = await fetch(`${API_URL}/habits/${habitId}`);
        const habit = await response.json();
        currentHabit = habit;
        editHabitFromModal(habitId);
    } catch (error) {
        console.error('Error loading habit:', error);
        alert('❌ Błąd podczas załadowania nawyku');
    }
}

function editHabitFromModal(habitId) {
    const habit = currentHabit || habits.find(h => h.id === habitId);
    if (!habit) {
        console.error('Habit not found:', habitId);
        return;
    }

    const modalBody = document.getElementById('modalBody');
    
    modalBody.innerHTML = `
        <button class="modal-close" onclick="closeModal()" style="position: absolute; top: 15px; right: 15px; background: none; border: none; color: var(--text-primary); font-size: 28px; cursor: pointer;">&times;</button>
        
        <h2 style="color: ${habit.color}; margin-bottom: 20px;">✏️ Edytuj: ${habit.name}</h2>
        
        <form id="editHabitForm" class="form-container">
            <div class="form-group">
                <label for="editHabitName">Nazwa nawyku *</label>
                <input type="text" id="editHabitName" value="${habit.name}" required>
            </div>

            <div class="form-group">
                <label for="editHabitDescription">Opis</label>
                <textarea id="editHabitDescription">${habit.description || ''}</textarea>
            </div>

            <div class="form-group">
                <label for="editHabitCategory">Kategoria</label>
                <select id="editHabitCategory">
                    <option value="Zdrowie" ${habit.category === 'Zdrowie' ? 'selected' : ''}>🏃 Zdrowie</option>
                    <option value="Producktywność" ${habit.category === 'Producktywność' ? 'selected' : ''}>💼 Produktywność</option>
                    <option value="Rozwój" ${habit.category === 'Rozwój' ? 'selected' : ''}>📚 Rozwój</option>
                    <option value="Relaksacja" ${habit.category === 'Relaksacja' ? 'selected' : ''}>🧘 Relaksacja</option>
                    <option value="Hobby" ${habit.category === 'Hobby' ? 'selected' : ''}>🎮 Hobby</option>
                    <option value="Inne" ${habit.category === 'Inne' ? 'selected' : ''}>📌 Inne</option>
                </select>
            </div>

            <div class="form-group">
                <label>Kolor</label>
                <div class="color-picker">
                    <input type="radio" name="editColor" value="#ff006e" id="editColor1" ${habit.color === '#ff006e' ? 'checked' : ''}>
                    <label for="editColor1" style="background: #ff006e;"></label>

                    <input type="radio" name="editColor" value="#00f5ff" id="editColor2" ${habit.color === '#00f5ff' ? 'checked' : ''}>
                    <label for="editColor2" style="background: #00f5ff;"></label>

                    <input type="radio" name="editColor" value="#ffbe0b" id="editColor3" ${habit.color === '#ffbe0b' ? 'checked' : ''}>
                    <label for="editColor3" style="background: #ffbe0b;"></label>

                    <input type="radio" name="editColor" value="#8338ec" id="editColor4" ${habit.color === '#8338ec' ? 'checked' : ''}>
                    <label for="editColor4" style="background: #8338ec;"></label>

                    <input type="radio" name="editColor" value="#3a86ff" id="editColor5" ${habit.color === '#3a86ff' ? 'checked' : ''}>
                    <label for="editColor5" style="background: #3a86ff;"></label>

                    <input type="radio" name="editColor" value="#06ffa5" id="editColor6" ${habit.color === '#06ffa5' ? 'checked' : ''}>
                    <label for="editColor6" style="background: #06ffa5;"></label>
                </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 20px;">
                <button type="submit" class="btn btn-primary">💾 Zapisz zmiany</button>
                <button type="button" class="btn btn-secondary" onclick="closeModal()">Anuluj</button>
            </div>
        </form>
    `;

    document.getElementById('habitModal').classList.add('active');

    // Setup form submission
    setTimeout(() => {
        const form = document.getElementById('editHabitForm');
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();

                const name = document.getElementById('editHabitName').value;
                const description = document.getElementById('editHabitDescription').value;
                const category = document.getElementById('editHabitCategory').value;
                const color = document.querySelector('input[name="editColor"]:checked').value;

                try {
                    const response = await fetch(`${API_URL}/habits/${habitId}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name, description, category, color })
                    });

                    const data = await response.json();

                    if (response.ok) {
                        loadHabits();
                        loadDashboard();
                        closeModal();
                        alert('✅ Nawyk zaktualizowany!');
                    } else {
                        if (data.error) {
                            alert('❌ Błąd: ' + data.error);
                        } else {
                            alert('❌ Błąd: Nie udało się zaktualizować nawyku');
                        }
                    }
                } catch (error) {
                    console.error('Error updating habit:', error);
                    alert('❌ Błąd podczas aktualizacji nawyku: ' + error.message);
                }
            });
        }
    }, 0);
}

// ==================== STATS ====================

async function loadStats() {
    try {
        const response = await fetch(`${API_URL}/habits`);
        habits = await response.json();
        renderStats();
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

function renderStats() {
    const container = document.getElementById('statsContent');
    container.innerHTML = '';

    if (habits.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary);">Brak danych do wyświetlenia</p>';
        return;
    }

    habits.forEach(habit => {
        const stats = habit.stats || { completed_days: 0, total_days: 0, completion_rate: 0, streak: 0 };

        const item = document.createElement('div');
        item.className = 'stats-item';
        item.style.borderColor = habit.color;

        item.innerHTML = `
            <div class="stats-item-header">
                <span class="stats-item-title">${habit.name}</span>
                <span style="font-size: 14px; color: ${habit.color};">${stats.completion_rate}%</span>
            </div>

            <div class="progress-bar">
                <div class="progress-fill" style="width: ${stats.completion_rate}%; background-color: ${habit.color};"></div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px;">
                <div style="text-align: center;">
                    <div style="font-size: 18px; font-weight: bold; color: ${habit.color};">${stats.completed_days}</div>
                    <div style="font-size: 11px; color: var(--text-secondary);">Dni Wykonane</div>
                </div>
                <div style="text-align: center;">
                    <div style="font-size: 18px; font-weight: bold; color: var(--secondary);">${stats.total_days}</div>
                    <div style="font-size: 11px; color: var(--text-secondary);">Razem Dni</div>
                </div>
                <div style="text-align: center;">
                    <div style="font-size: 18px; font-weight: bold; color: var(--accent);">${stats.streak}</div>
                    <div style="font-size: 11px; color: var(--text-secondary);">Seria</div>
                </div>
            </div>
        `;

        container.appendChild(item);
    });
}

// ==================== UTILITIES ====================

function updateDateDisplay() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const date = new Date().toLocaleDateString('pl-PL', options);
    const element = document.getElementById('dateDisplay');
    if (element) {
        element.textContent = date;
    }
}
