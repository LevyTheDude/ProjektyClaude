import sqlite3
import json
from datetime import datetime, timedelta

class Database:
    def __init__(self, db_path='habits.db'):
        self.db_path = db_path
        self.init_db()
    
    def init_db(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Tabela nawyków
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS habits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                description TEXT,
                color TEXT DEFAULT '#ff006e',
                category TEXT DEFAULT 'Inne',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Tabela logów (śledzenie wykonania)
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                habit_id INTEGER NOT NULL,
                date DATE NOT NULL,
                completed BOOLEAN DEFAULT 0,
                notes TEXT,
                FOREIGN KEY(habit_id) REFERENCES habits(id) ON DELETE CASCADE
            )
        ''')
        
        conn.commit()
        conn.close()
    
    def get_connection(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn
    
    # HABITS
    def add_habit(self, name, description='', color='#ff006e', category='Inne'):
        conn = self.get_connection()
        cursor = conn.cursor()
        try:
            cursor.execute('''
                INSERT INTO habits (name, description, color, category)
                VALUES (?, ?, ?, ?)
            ''', (name, description, color, category))
            conn.commit()
            habit_id = cursor.lastrowid
            conn.close()
            return {'id': habit_id, 'name': name, 'description': description, 'color': color, 'category': category}
        except sqlite3.IntegrityError:
            conn.close()
            return None
    
    def get_all_habits(self):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM habits ORDER BY created_at DESC')
        habits = [dict(row) for row in cursor.fetchall()]
        conn.close()
        return habits
    
    def get_habit(self, habit_id):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM habits WHERE id = ?', (habit_id,))
        habit = cursor.fetchone()
        conn.close()
        return dict(habit) if habit else None
    
    def update_habit(self, habit_id, name=None, description=None, color=None, category=None):
        conn = self.get_connection()
        cursor = conn.cursor()
        
        # Get current habit to check if name is changing
        cursor.execute('SELECT name FROM habits WHERE id = ?', (habit_id,))
        current = cursor.fetchone()
        if not current:
            conn.close()
            return None
        
        current_name = current['name']
        
        # Build update query dynamically
        updates = []
        params = []
        
        # Only check UNIQUE constraint for name if it's actually changing
        if name and name != current_name:
            # Check if new name already exists
            cursor.execute('SELECT id FROM habits WHERE name = ? AND id != ?', (name, habit_id))
            if cursor.fetchone():
                conn.close()
                return None
            updates.append('name = ?')
            params.append(name)
        elif name and name == current_name:
            # Name is not changing, don't include it in update
            pass
        
        if description is not None:
            updates.append('description = ?')
            params.append(description)
        if color:
            updates.append('color = ?')
            params.append(color)
        if category:
            updates.append('category = ?')
            params.append(category)
        
        if updates:
            params.append(habit_id)
            query = f"UPDATE habits SET {', '.join(updates)} WHERE id = ?"
            cursor.execute(query, params)
            conn.commit()
        
        conn.close()
        return self.get_habit(habit_id)
    
    def delete_habit(self, habit_id):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM habits WHERE id = ?', (habit_id,))
        conn.commit()
        conn.close()
    
    # LOGS
    def log_habit(self, habit_id, date, completed=True, notes=''):
        conn = self.get_connection()
        cursor = conn.cursor()
        
        # Sprawdzam czy już istnieje log dla tego dnia
        cursor.execute('SELECT id FROM logs WHERE habit_id = ? AND date = ?', (habit_id, date))
        existing = cursor.fetchone()
        
        if existing:
            cursor.execute('''
                UPDATE logs SET completed = ?, notes = ? WHERE habit_id = ? AND date = ?
            ''', (completed, notes, habit_id, date))
        else:
            cursor.execute('''
                INSERT INTO logs (habit_id, date, completed, notes)
                VALUES (?, ?, ?, ?)
            ''', (habit_id, date, completed, notes))
        
        conn.commit()
        conn.close()
        return True
    
    def get_logs_for_habit(self, habit_id, days=30):
        conn = self.get_connection()
        cursor = conn.cursor()
        
        start_date = (datetime.now() - timedelta(days=days)).strftime('%Y-%m-%d')
        cursor.execute('''
            SELECT * FROM logs WHERE habit_id = ? AND date >= ? ORDER BY date DESC
        ''', (habit_id, start_date))
        
        logs = [dict(row) for row in cursor.fetchall()]
        conn.close()
        return logs
    
    def get_streak(self, habit_id):
        """Liczy aktualny streak (ilość dni bez przerwy)"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT date FROM logs WHERE habit_id = ? AND completed = 1 
            ORDER BY date DESC LIMIT 1
        ''', (habit_id,))
        
        last_completed = cursor.fetchone()
        if not last_completed:
            conn.close()
            return 0
        
        last_date = datetime.strptime(last_completed[0], '%Y-%m-%d').date()
        today = datetime.now().date()
        
        if (today - last_date).days > 1:
            conn.close()
            return 0
        
        # Liczymy wstecz
        streak = 0
        current_date = today if (today - last_date).days == 0 else last_date
        
        while True:
            cursor.execute('''
                SELECT completed FROM logs WHERE habit_id = ? AND date = ?
            ''', (habit_id, current_date.strftime('%Y-%m-%d')))
            
            log = cursor.fetchone()
            if log and log[0]:
                streak += 1
                current_date -= timedelta(days=1)
            else:
                break
        
        conn.close()
        return streak
    
    def get_stats(self, habit_id, days=30):
        """Statystyki dla nawyku"""
        conn = self.get_connection()
        cursor = conn.cursor()
        
        start_date = (datetime.now() - timedelta(days=days)).strftime('%Y-%m-%d')
        
        cursor.execute('''
            SELECT COUNT(*) as total, SUM(completed) as completed 
            FROM logs WHERE habit_id = ? AND date >= ?
        ''', (habit_id, start_date))
        
        stats = dict(cursor.fetchone())
        conn.close()
        
        return {
            'total_days': stats['total'] or 0,
            'completed_days': stats['completed'] or 0,
            'completion_rate': round((stats['completed'] or 0) / (stats['total'] or 1) * 100, 1),
            'streak': self.get_streak(habit_id)
        }
