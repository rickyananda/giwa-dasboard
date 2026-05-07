from flask import Flask, jsonify
from flask_cors import CORS
from web3 import Web3
import os
import time
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)

# Config
GIWA_RPC = os.getenv("GIWA_RPC", "https://sepolia-rpc.giwa.io/")
GIWA_EXPLORER = "https://sepolia-explorer.giwa.io"

# Load wallets from .env
WALLETS = []
for i in range(1, 31):
    addr = os.getenv(f"WALLET_{i}_ADDRESS")
    name = os.getenv(f"WALLET_{i}_NAME", f"W{i}")
    if addr:
        WALLETS.append({"id": i, "name": name, "address": addr})

class BalanceService:
    def __init__(self):
        self._cached_data = None
        self._last_fetch = 0
        self.cache_duration = 30  # Cache for 30 seconds
    
    def _get_w3(self):
        try:
            w3 = Web3(Web3.HTTPProvider(GIWA_RPC, request_kwargs={"timeout": 8}))
            return w3 if w3.is_connected() else None
        except:
            return None
    
    def get_balances(self):
        now = time.time()
        if self._cached_data and now - self._last_fetch < self.cache_duration:
            return self._cached_data
        
        w3 = self._get_w3()
        if not w3:
            return self._cached_data or {"error": "RPC offline", "wallets": [], "summary": {"total_wallets": 0, "active_wallets": 0, "total_balance": 0}}
        
        data = []
        total_balance = 0
        active_count = 0
        
        for w in WALLETS:
            try:
                bal_wei = w3.eth.get_balance(w["address"])
                bal_eth = float(w3.from_wei(bal_wei, "ether"))
                total_balance += bal_eth
                if bal_eth > 0.0001:
                    active_count += 1
                
                data.append({
                    "id": w["id"],
                    "name": w["name"],
                    "address": w["address"],
                    "address_short": f"{w['address'][:8]}...{w['address'][-6:]}",
                    "balance": round(bal_eth, 6),
                    "status": "active" if bal_eth > 0.0001 else "empty",
                    "explorer": f"{GIWA_EXPLORER}/address/{w['address']}"
                })
            except:
                data.append({
                    "id": w["id"],
                    "name": w["name"],
                    "address": w["address"],
                    "address_short": f"{w['address'][:8]}...{w['address'][-6:]}",
                    "balance": 0,
                    "status": "error",
                    "explorer": f"{GIWA_EXPLORER}/address/{w['address']}"
                })
        
        result = {
            "wallets": data,
            "summary": {
                "total_wallets": len(WALLETS),
                "active_wallets": active_count,
                "total_balance": round(total_balance, 6),
                "rpc_status": "connected",
                "chain_id": w3.eth.chain_id
            }
        }
        
        self._cached_data = result
        self._last_fetch = now
        return result
    
    def get_health(self):
        w3 = self._get_w3()
        return {
            "status": "ok" if w3 else "rpc_down",
            "rpc": GIWA_RPC,
            "chain_id": w3.eth.chain_id if w3 else None
        }

balance_service = BalanceService()

@app.route("/api/wallets")
def get_wallets():
    return jsonify(balance_service.get_balances())

@app.route("/api/health")
def health():
    return jsonify(balance_service.get_health())

@app.route("/api/contract")
def contract_info():
    try:
        import json
        with open("/home/ubuntu/deployed_contract.json") as f:
            return jsonify(json.load(f))
    except:
        return jsonify({"address": None})

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
