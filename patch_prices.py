import re
import json
import subprocess

# 1. Get prices from get_prices2.py
out = subprocess.check_output(['python3', 'get_prices2.py'])
prices = json.loads(out.decode('utf-8'))

with open('src/App.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Add to FORNECEDORES_INICIAIS
if '{ id: "f-bragion"' not in content:
    content = re.sub(
        r'(const FORNECEDORES_INICIAIS = \[)(.*?)(\];)',
        r'\1\2  { id: "f-bragion", nome: "Supermercado Bragion" },\n  { id: "f-gpt", nome: "Chat GPT" },\n\3',
        content,
        flags=re.DOTALL
    )

# Update _INSUMOS_RAW
import ast
# We need to add precos for f-bragion and f-gpt
def update_insumo(match):
    line = match.group(0)
    # Extract nome
    nome_match = re.search(r'nome:\s*"([^"]+)"', line)
    if nome_match:
        nome = nome_match.group(1)
        if nome in prices:
            p = prices[nome]
            if 'precos: {' in line:
                if p['bragion'] is not None and 'f-bragion' not in line:
                    line = re.sub(r'(precos:\s*{)(.*?)(})', r'\1\2 "f-bragion": ' + str(p['bragion']) + r', \3', line)
                if p['gpt'] is not None and 'f-gpt' not in line:
                    line = re.sub(r'(precos:\s*{)(.*?)(})', r'\1\2 "f-gpt": ' + str(p['gpt']) + r', \3', line)
            else:
                # If it didn't have precos at all? All non-receita have precos
                pass
    return line

# _INSUMOS_RAW is an array of objects
# Let's do a simple regex for each object
content = re.sub(r'\{\s*id:\s*"i-.*?\}\},?', update_insumo, content, flags=re.DOTALL)
content = re.sub(r'\{\s*id:\s*"b-.*?\}\},?', update_insumo, content, flags=re.DOTALL)
content = re.sub(r'\{\s*id:\s*"c-.*?\}\},?', update_insumo, content, flags=re.DOTALL)
content = re.sub(r'\{\s*id:\s*"co-.*?\}\},?', update_insumo, content, flags=re.DOTALL)

with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
