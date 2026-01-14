# 🎯 Habit Tracker - Synthwave Edition

Nowoczesna aplikacja do śledzenia nawyków z pięknym interfejsem w stylu **synthwave**. Zbudowana z:
- **Backend**: Flask (Python)
- **Frontend**: HTML5 + CSS3 + JavaScript
- **Baza danych**: SQLite3

## ✨ Funkcjonalności

- ✅ **Zarządzanie nawykami** - dodaj, edytuj, usuń swoje nawyki
- 📅 **Śledzenie postępów** - zaznacz wykonanie dla każdego dnia
- 📊 **Statystyki** - procent wykonania, serie, dane za ostatnie 30 dni
- 🎨 **Kalendarz** - wizualizacja postępu na kalendarzu
- 💾 **Persistencja** - wszystkie dane zapisane w bazie SQLite
- 🎯 **Dashboard** - przegląd nawyków na dzisiaj
- 📱 **Responsywny design** - działa na telefonie i komputerze

## 📋 Wymagania

- Python 3.8+
- Flask 2.3.3
- Flask-CORS 4.0.0
- Nowoczesna przeglądarka (Chrome, Firefox, Safari, Edge)

## 🚀 Instalacja i Uruchomienie

### 1. Przygotowanie Backend'u

```bash
# Wejdź do folderu backend
cd backend

# Zainstaluj zależności
pip install -r requirements.txt
```

### 2. Uruchomienie serwera Flask

```bash
# Z poziomu folderu backend
python app.py
```

Serwer będzie dostępny na `http://localhost:5000`

### 3. Uruchomienie Frontend'u

Otwórz w przeglądarce:
```
file:///path/to/habit-tracker/frontend/index.html
```

Lub użyj lokalnego serwera HTTP:
```bash
# Z poziomu folderu frontend
python -m http.server 8000
```

Następnie otwórz: `http://localhost:8000`

## 📖 Jak używać

### Dodawanie nawyku
1. Kliknij **"➕ Nowy Nawyk"** w menu
2. Wpisz nazwę, opis (opcjonalnie)
3. Wybierz kategorię i kolor
4. Kliknij **"Dodaj Nawyk"**

### Śledzenie wykonania
1. Na **Dashboard** lub **Moje Nawyki** zaznacz wykonanie
2. Lub kliknij **"Szczegóły →"** aby zobaczyć kalendarz i dodać notatkę

### Statystyki
1. Przejdź do **"📊 Statystyki"**
2. Zobacz procent wykonania, serię i grafiki

## 🎨 Kolory Synthwave

- **Różowy (Magenta)**: `#ff006e`
- **Błękitny (Cyan)**: `#00f5ff`
- **Żółty (Golden)**: `#ffbe0b`
- **Fioletowy (Purple)**: `#8338ec`
- **Niebieski (Blue)**: `#3a86ff`
- **Zielony (Neon Green)**: `#06ffa5`

## 📂 Struktura Projektu

```
habit-tracker/
├── backend/
│   ├── app.py              # Flask aplikacja
│   ├── models.py           # Logika bazy danych
│   ├── habits.db           # SQLite baza (auto-tworzona)
│   └── requirements.txt     # Zależności Python
│
├── frontend/
│   ├── index.html          # Główna strona
│   ├── css/
│   │   └── style.css       # Synthwave styling
│   └── js/
│       └── app.js          # Logika frontend'u
│
└── README.md               # Ten plik
```

## 🔗 API Endpoints

### Nawyki
- `GET /api/habits` - Pobierz wszystkie nawyki
- `POST /api/habits` - Stwórz nowy nawyk
- `GET /api/habits/<id>` - Pobierz szczegóły nawyku
- `PUT /api/habits/<id>` - Zaktualizuj nawyk
- `DELETE /api/habits/<id>` - Usuń nawyk

### Logi
- `POST /api/habits/<id>/log` - Zaloguj wykonanie
- `GET /api/habits/<id>/logs` - Pobierz logi (parametr `days`)

### Statystyki
- `GET /api/habits/<id>/stats` - Statystyki nawyku
- `GET /api/stats/summary` - Podsumowanie wszystkich

## 🎯 Planowane rozszerzenia

- [ ] Notyfikacje i alarmy
- [ ] Export danych (CSV, PDF)
- [ ] Współdzielenie postępów
- [ ] Integracja z aplikacją mobilną
- [ ] Zaawansowana analityka z AI
- [ ] Liczby-cel dla nawyków
- [ ] Tagi i etykiety
- [ ] Importowanie danych

## 🐛 Znane problemy

- Brak notifikacji przeglądarki
- Brak automatycznego backupu bazy
- Interfejs CORS wymaga uruchomienia backendu na localhost:5000

## 📝 Licencja

MIT License - wolne do użytku i modyfikacji

## 👨‍💻 Autor

Stworzono z ❤️ dla śledzenia nawyków

---

**Powodzenia w budowaniu swoich nawyków! 🚀✨**
