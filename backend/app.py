from flask import Flask, request, jsonify
from flask_cors import CORS
from models import Database
from datetime import datetime, timedelta
import os

app = Flask(__name__)
CORS(app)

# Inicjalizacja bazy danych
db = Database('habits.db')

# ==================== HABITS ====================

@app.route('/api/habits', methods=['GET'])
def get_habits():
    """Pobierz wszystkie nawyki"""
    habits = db.get_all_habits()
    
    # Dodaj statystyki do każdego nawyku
    for habit in habits:
        habit['stats'] = db.get_stats(habit['id'], days=30)
    
    return jsonify(habits)

@app.route('/api/habits', methods=['POST'])
def create_habit():
    """Stwórz nowy nawyk"""
    data = request.json
    
    habit = db.add_habit(
        name=data.get('name'),
        description=data.get('description', ''),
        color=data.get('color', '#ff006e'),
        category=data.get('category', 'Inne')
    )
    
    if habit:
        return jsonify(habit), 201
    else:
        return jsonify({'error': 'Nawyk już istnieje'}), 400

@app.route('/api/habits/<int:habit_id>', methods=['GET'])
def get_habit(habit_id):
    """Pobierz szczegóły nawyku"""
    habit = db.get_habit(habit_id)
    if not habit:
        return jsonify({'error': 'Nawyk nie znaleziony'}), 404
    
    habit['stats'] = db.get_stats(habit_id, days=30)
    habit['logs'] = db.get_logs_for_habit(habit_id, days=30)
    
    return jsonify(habit)

@app.route('/api/habits/<int:habit_id>', methods=['PUT'])
def update_habit(habit_id):
    """Zaktualizuj nawyk"""
    data = request.json
    
    habit = db.update_habit(
        habit_id,
        name=data.get('name'),
        description=data.get('description'),
        color=data.get('color'),
        category=data.get('category')
    )
    
    if habit:
        return jsonify(habit)
    else:
        return jsonify({'error': 'Nawyk nie znaleziony'}), 404

@app.route('/api/habits/<int:habit_id>', methods=['DELETE'])
def delete_habit(habit_id):
    """Usuń nawyk"""
    db.delete_habit(habit_id)
    return '', 204

# ==================== LOGS ====================

@app.route('/api/habits/<int:habit_id>/log', methods=['POST'])
def log_habit_completion(habit_id):
    """Zaloguj wykonanie nawyku"""
    data = request.json
    
    date = data.get('date', datetime.now().strftime('%Y-%m-%d'))
    completed = data.get('completed', True)
    notes = data.get('notes', '')
    
    db.log_habit(habit_id, date, completed, notes)
    
    return jsonify({
        'status': 'success',
        'habit_id': habit_id,
        'date': date,
        'completed': completed
    })

@app.route('/api/habits/<int:habit_id>/logs', methods=['GET'])
def get_habit_logs(habit_id):
    """Pobierz logi nawyku"""
    days = request.args.get('days', 30, type=int)
    logs = db.get_logs_for_habit(habit_id, days=days)
    return jsonify(logs)

# ==================== STATS ====================

@app.route('/api/habits/<int:habit_id>/stats', methods=['GET'])
def get_habit_stats(habit_id):
    """Pobierz statystyki nawyku"""
    days = request.args.get('days', 30, type=int)
    stats = db.get_stats(habit_id, days=days)
    return jsonify(stats)

@app.route('/api/stats/summary', methods=['GET'])
def get_summary_stats():
    """Statystyki wszystkich nawyków"""
    habits = db.get_all_habits()
    total_habits = len(habits)
    
    total_completed = 0
    total_possible = 0
    
    for habit in habits:
        stats = db.get_stats(habit['id'], days=1)
        total_completed += stats['completed_days']
        total_possible += stats['total_days']
    
    return jsonify({
        'total_habits': total_habits,
        'today_completion': round((total_completed / total_possible * 100) if total_possible > 0 else 0, 1),
        'total_completed_today': total_completed,
        'total_possible_today': total_possible
    })

if __name__ == '__main__':
    app.run(debug=False, host='0.0.0.0', port=5000)
