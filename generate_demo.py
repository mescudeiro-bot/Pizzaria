import json
import random
from datetime import datetime, timedelta

random.seed(42)

formas_pgto = ["PIX", "Débito", "Crédito", "Dinheiro"]
pizzas = ["p-mucarela", "p-marguerita", "p-calabresa", "p-calabresa-catupiry", "p-frango", "p-portuguesa"]
bebidas = ["b-agua-500", "b-agua-gas-500", "b-coca-lata", "b-coca-zero-lata", "b-coca-2l", "b-guarana-2l"]

precos = {
  "p-mucarela": 37.0,
  "p-marguerita": 40.0,
  "p-calabresa": 38.0,
  "p-calabresa-catupiry": 48.0,
  "p-frango": 48.0,
  "p-portuguesa": 52.0,
  "b-agua-500": 4.0,
  "b-agua-gas-500": 4.5,
  "b-coca-lata": 6.0,
  "b-coca-zero-lata": 6.0,
  "b-coca-2l": 12.0,
  "b-guarana-2l": 10.0
}

# The user's code just duplicates these base orders over a 60 day period.
# So we only need to provide around 15-20 base orders.
base_orders = []

for i in range(25):
    qtd_pizzas = random.choices([1, 2, 3], weights=[0.6, 0.3, 0.1])[0]
    pedido_pizzas = {}
    total = 0
    for _ in range(qtd_pizzas):
        pid = random.choice(pizzas)
        pedido_pizzas[pid] = pedido_pizzas.get(pid, 0) + 1
        total += precos[pid]
    
    qtd_bebidas = random.choices([0, 1, 2], weights=[0.5, 0.4, 0.1])[0]
    pedido_bebidas = {}
    for _ in range(qtd_bebidas):
        bid = random.choice(bebidas)
        pedido_bebidas[bid] = pedido_bebidas.get(bid, 0) + 1
        total += precos[bid]
        
    base_orders.append({
        "pizzas": pedido_pizzas,
        "bebidas": pedido_bebidas,
        "total": float(total),
        "formaPgto": random.choice(formas_pgto),
        "cliente": random.choice(["João Silva", "Maria Oliveira", "Carlos Souza", "Ana Costa", "Venda Balcão", "Venda Balcão", "Venda Balcão"]),
        "telefone": "" if random.random() < 0.4 else f"119{random.randint(10000000, 99999999)}"
    })

with open("src/demoVendas.json", "w") as f:
    json.dump(base_orders, f, indent=2)

print("demoVendas.json generated")
