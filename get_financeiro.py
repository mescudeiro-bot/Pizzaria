import pandas as pd
import json
import math

df = pd.read_excel('1 - Controle de vendas - REV01.xlsx', sheet_name='Modelo Financeiro')
data = []
for i, row in df.iterrows():
    r_data = []
    for val in row:
        if pd.isna(val):
            r_data.append(None)
        else:
            r_data.append(val)
    if any(x is not None for x in r_data):
        data.append(r_data)
        
print(json.dumps(data, indent=2))
