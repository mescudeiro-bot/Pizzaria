import pandas as pd
import json

df = pd.read_excel('1 - Controle de vendas - REV01.xlsx', sheet_name='Estoque', header=None)

prices = {}
for r in range(15, df.shape[0]):
    name = str(df.iloc[r, 1]).strip()
    
    gpt_p = None
    try:
        gpt_p = float(df.iloc[r, 92])
    except:
        pass
        
    bragion_p = None
    try:
        bragion_p = float(df.iloc[r, 99])
    except:
        pass
        
    if name != 'nan' and name != '':
        if pd.isna(gpt_p): gpt_p = None
        if pd.isna(bragion_p): bragion_p = None
        if gpt_p is not None or bragion_p is not None:
            prices[name] = {'gpt': gpt_p, 'bragion': bragion_p}

print(json.dumps(prices, indent=2))
