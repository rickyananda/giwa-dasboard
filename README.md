# GIWA Wallet Dashboard

Monitor 30 wallet farming di GIWA Testnet.

## Live Demo
https://[username].github.io/giwa-dashboard

## Fitur
- Real-time balance monitoring (30 wallet)
- Summary cards & progress bar
- Search & filter wallets
- Auto-refresh setiap 60 detik
- Dark theme modern

## Local Development

### Frontend Only (Static)
```bash
cd frontend
python3 -m http.server 8080
# Buka http://localhost:8080
```

### With Backend (Full Features)
```bash
# Terminal 1 - Backend
cd backend
pip install flask flask-cors web3 python-dotenv
python3 app.py

# Terminal 2 - Frontend
cd frontend
python3 -m http.server 8080
# Buka http://localhost:8080
```

## Deploy ke GitHub Pages

1. Fork/buat repo `giwa-dashboard`
2. Push code ke `main` branch
3. Settings → Pages → Source: Deploy from branch → `main` / `root`
4. Tunggu 2-3 menit, dashboard live!

## Tech Stack
- Frontend: HTML, CSS, Vanilla JS
- Backend: Flask + Web3.py
- Design: Dark theme, Inter + JetBrains Mono fonts
