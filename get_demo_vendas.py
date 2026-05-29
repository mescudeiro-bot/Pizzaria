import pandas as pd
import json
import datetime
from collections import defaultdict

df = pd.read_excel('1 - Controle de vendas - REV01.xlsx', sheet_name='Controle de vendas', skiprows=5)
# Filter out empty or summary rows
df = df[df['Unnamed: 3'].notna()]
df = df[df['VENDAS DA SEMANA'] != 'Dia']

# Mapping names to our IDs
name_map = {
    'PIZZA MUÇARELA': 'p-mucarela',
    'PIZZA MARGUERITA': 'p-marguerita',
    'PIZZA CALABRESA ACEBOLADA': 'p-calabresa',
    'PIZZA CALABRESA CATUPIRY': 'p-calabresa-catupiry',
    'PIZZA FRANGO CATUPIRY': 'p-frango',
    'PIZZA PORTUGUESA': 'p-portuguesa',
    'PIZZA PEPPERONI': 'p-pepperoni',
    'Água 500 ml': 'b-agua-500',
    'Água com gás 500 ml': 'b-agua-gas-500',
    'Coca lata': 'b-coca-lata',
    'Coca zero lata': 'b-coca-zero-lata',
    'Coca 600 ml': 'b-coca-600',
    'Coca zero 600 ml': 'b-coca-zero-600',
    'Guaraná 600 ml': 'b-guarana-600',
    'Coca 2L': 'b-coca-2l',
    'Guaraná 2L': 'b-guarana-2l'
}

orders = defaultdict(lambda: {'pizzas': {}, 'bebidas': {}, 'total': 0, 'formaPgto': 'PIX'})

for idx, row in df.iterrows():
    date_val = row['VENDAS DA SEMANA']
    if pd.isna(date_val): continue
    
    if isinstance(date_val, datetime.datetime):
        date_str = date_val.strftime('%Y-%m-%d')
    else:
        continue # skip rows that don't have a date

    prod_name = row['Unnamed: 3']
    prod_id = name_map.get(prod_name, None)
    if not prod_id: continue
    
    qtd = row['Unnamed: 4']
    try:
        qtd = int(qtd)
        if qtd <= 0: continue
    except:
        continue

    total = row['Unnamed: 6']
    try:
        total = float(total)
    except:
        total = 0

    pgto = row['Unnamed: 7']
    if pd.isna(pgto) or pgto not in ['PIX', 'Crédito', 'Débito', 'Dinheiro']:
        pgto = 'PIX'

    # Group by date and payment method to simulate "orders"
    order_key = f"{date_str}_{pgto}"
    orders[order_key]['data'] = date_str
    orders[order_key]['formaPgto'] = pgto
    
    if prod_id.startswith('p-'):
        orders[order_key]['pizzas'][prod_id] = orders[order_key]['pizzas'].get(prod_id, 0) + qtd
    else:
        orders[order_key]['bebidas'][prod_id] = orders[order_key]['bebidas'].get(prod_id, 0) + qtd
        
    orders[order_key]['total'] += total

result = list(orders.values())
with open('src/demoVendas.json', 'w', encoding='utf-8') as f:
    json.dump(result, f, ensure_ascii=False, indent=2)

print(f"Generated {len(result)} orders.")
