import pandas as pd
import json

df = pd.read_excel('1 - Controle de vendas - REV01.xlsx', sheet_name='Estoque', header=None)

bragion_col = None
gpt_col = None

for col in df.columns:
    col_vals = df[col].astype(str).str.lower()
    if col_vals.str.contains('bragion').any():
        bragion_col = col
    if col_vals.str.contains('gpt').any():
        gpt_col = col

prices = {}
if bragion_col is not None and gpt_col is not None:
    for idx, row in df.iterrows():
        name = str(row[1]).strip()
        b_val = row[bragion_col]
        g_val = row[gpt_col]
        
        b_price = None
        if isinstance(b_val, (int, float)) and not pd.isna(b_val):
            b_price = float(b_val)
            
        g_price = None
        if isinstance(g_val, (int, float)) and not pd.isna(g_val):
            g_price = float(g_val)
            
        if name != 'nan' and name and (b_price is not None or g_price is not None):
            prices[name] = {'bragion': b_price, 'gpt': g_price}

print(json.dumps(prices, indent=2))
