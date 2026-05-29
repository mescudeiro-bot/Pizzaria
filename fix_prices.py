import re
import json
import subprocess

original_insumos = """const _INSUMOS_RAW = [
  { id: "r-massa-01", nome: "MASSA-01", cat: "Receitas-mãe", u: "kg", receita: { rendimento: 1.53, ingredientes: [
      { id: "i-farinha-1", qtd: 1 }, { id: "i-agua", qtd: 0.65 },
      { id: "i-sal", qtd: 0.032 }, { id: "i-ferm-bio", qtd: 0.003 },
    ]}},
  { id: "r-molho-01", nome: "MOLHO TOMATE-01", cat: "Receitas-mãe", u: "kg", receita: { rendimento: 0.74, ingredientes: [
      { id: "i-tomate", qtd: 0.72 }, { id: "i-tomate-pelado", qtd: 0.4 },
      { id: "i-cenoura", qtd: 0.06 }, { id: "i-sal", qtd: 0.0015 },
      { id: "i-acucar", qtd: 0.001 }, { id: "i-louro", qtd: 0.006 },
      { id: "i-alecrim", qtd: 0.00025 }, { id: "i-extrato-tomate", qtd: 0.0675 },
    ]}},
  { id: "r-frango-01", nome: "FRANGO DESFIADO-01", cat: "Receitas-mãe", u: "kg", receita: { rendimento: 0.6, ingredientes: [
      { id: "i-frango", qtd: 1 }, { id: "i-sal", qtd: 0.0015 },
      { id: "i-curcuma", qtd: 0.005 }, { id: "i-paprica", qtd: 0.005 },
      { id: "i-louro", qtd: 0.003 }, { id: "i-azeite", qtd: 0.03 },
    ]}},
  { id: "i-farinha-1", nome: "Farinha de trigo 1", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 4.4 } },
  { id: "i-farinha-00", nome: "Farinha de trigo 00", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 11 } },
  { id: "i-semolina", nome: "Semolina", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 8 } },
  { id: "i-agua", nome: "Água", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 0.01 } },
  { id: "i-ferm-bio", nome: "Fermento biológico", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 36 } },
  { id: "i-ferm-seco", nome: "Fermento seco", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 60 } },
  { id: "i-sal", nome: "Sal", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 3 } },
  { id: "i-acucar", nome: "Açúcar", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 4.5 } },
  { id: "i-azeite", nome: "Azeite", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 70 } },
  { id: "i-oleo", nome: "Óleo", cat: "Base (massa e estrutura)", u: "kg", precos: { "f-atacadao": 7.78 } },
  { id: "i-tomate", nome: "Tomate", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 5 } },
  { id: "i-cenoura", nome: "Cenoura", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 4 } },
  { id: "i-tomate-cereja", nome: "Tomate cereja", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 8 } },
  { id: "i-tomate-pelado", nome: "Tomate pelado", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 10 } },
  { id: "i-extrato-tomate", nome: "Extrato de tomate", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 9 } },
  { id: "i-oregano", nome: "Orégano seco", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 60 } },
  { id: "i-manjericao", nome: "Manjericão fresco", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 40 } },
  { id: "i-louro", nome: "Folha de louro", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 100 } },
  { id: "i-alecrim", nome: "Alecrim", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 40 } },
  { id: "i-paprica", nome: "Páprica defumada", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 120 } },
  { id: "i-curcuma", nome: "Cúrcuma", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 120 } },
  { id: "i-azeitona", nome: "Azeitona", cat: "Molhos e bases", u: "kg", precos: { "f-atacadao": 15 } },
  { id: "i-mucarela", nome: "Muçarela", cat: "Queijos e laticínios", u: "kg", precos: { "f-atacadao": 30 } },
  { id: "i-mucarela-fresca", nome: "Muçarela fresca", cat: "Queijos e laticínios", u: "kg", precos: { "f-atacadao": 37.5 } },
  { id: "i-parmesao", nome: "Parmesão ralado", cat: "Queijos e laticínios", u: "kg", precos: { "f-atacadao": 55 } },
  { id: "i-catupiry", nome: "Catupiri", cat: "Queijos e laticínios", u: "kg", precos: { "f-atacadao": 30 } },
  { id: "i-calabresa", nome: "Calabresa", cat: "Carnes e proteínas", u: "kg", precos: { "f-atacadao": 22 } },
  { id: "i-pepperoni", nome: "Pepperoni", cat: "Carnes e proteínas", u: "kg", precos: { "f-atacadao": 45 } },
  { id: "i-frango", nome: "Frango", cat: "Carnes e proteínas", u: "kg", precos: { "f-atacadao": 12 } },
  { id: "i-presunto", nome: "Presunto", cat: "Carnes e proteínas", u: "kg", precos: { "f-atacadao": 22 } },
  { id: "i-bacon", nome: "Bacon", cat: "Carnes e proteínas", u: "kg", precos: { "f-atacadao": 28 } },
  { id: "i-ovo", nome: "Ovo", cat: "Carnes e proteínas", u: "un", precos: { "f-atacadao": 0.83 } },
  { id: "i-cebola", nome: "Cebola", cat: "Legumes e complementos", u: "kg", precos: { "f-atacadao": 4 } },
  { id: "i-brocolis", nome: "Brócolis", cat: "Legumes e complementos", u: "kg", precos: { "f-atacadao": 7 } },
  { id: "i-ervilha", nome: "Ervilha", cat: "Legumes e complementos", u: "kg", precos: { "f-atacadao": 20 } },
  { id: "i-alho-frito", nome: "Alho frito", cat: "Legumes e complementos", u: "kg", precos: { "f-atacadao": 20 } },
  { id: "b-agua-500", nome: "Água 500ml", cat: "Bebidas", u: "un", precoVenda: 4, precos: { "f-atacadao": 0.83 } },
  { id: "b-agua-gas-500", nome: "Água com gás 500ml", cat: "Bebidas", u: "un", precoVenda: 5, precos: { "f-atacadao": 1.17 } },
  { id: "b-coca-lata", nome: "Coca lata", cat: "Bebidas", u: "un", precoVenda: 10, precos: { "f-atacadao": 4.5 } },
  { id: "b-coca-zero-lata", nome: "Coca zero lata", cat: "Bebidas", u: "un", precoVenda: 10, precos: { "f-atacadao": 4.5 } },
  { id: "b-coca-600", nome: "Coca 600ml", cat: "Bebidas", u: "un", precoVenda: 12, precos: { "f-atacadao": 5.5 } },
  { id: "b-coca-zero-600", nome: "Coca zero 600ml", cat: "Bebidas", u: "un", precoVenda: 12, precos: { "f-atacadao": 5.5 } },
  { id: "b-guarana-600", nome: "Guaraná 600ml", cat: "Bebidas", u: "un", precoVenda: 11, precos: { "f-atacadao": 5 } },
  { id: "b-coca-2l", nome: "Coca 2L", cat: "Bebidas", u: "un", precoVenda: 25, precos: { "f-atacadao": 9.5 } },
  { id: "b-guarana-2l", nome: "Guaraná 2L", cat: "Bebidas", u: "un", precoVenda: 20, precos: { "f-atacadao": 8.5 } },
  { id: "c-caixa-pizza", nome: "Caixa de pizza", cat: "Consumíveis de vendas", u: "un", precos: { "f-atacadao": 2.5 } },
  { id: "c-sacola", nome: "Sacola", cat: "Consumíveis de vendas", u: "un", precos: { "f-atacadao": 0.5 } },
  { id: "c-embalagem-fogazza", nome: "Embalagem fogazza", cat: "Consumíveis de vendas", u: "un", precos: { "f-atacadao": 0.8 } },
  { id: "co-papel-manteiga", nome: "Papel manteiga", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 20 } },
  { id: "co-papel-toalha", nome: "Papel toalha", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 2 } },
  { id: "co-luvas", nome: "Luvas descartáveis", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 0.25 } },
  { id: "co-sacos-lixo", nome: "Sacos de lixo", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 15 } },
  { id: "co-detergente", nome: "Detergente", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 3 } },
  { id: "co-esponja", nome: "Esponja", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 2.5 } },
  { id: "co-alcool", nome: "Álcool 70%", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 8 } },
  { id: "co-veja", nome: "Veja multiuso", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 10 } },
  { id: "co-gas", nome: "Gás P13", cat: "Consumíveis operacionais", u: "un", precos: { "f-atacadao": 100 } },
];"""

out = subprocess.check_output(['python3', 'get_prices2.py'])
prices = json.loads(out.decode('utf-8'))

lines = original_insumos.split('\\n')
new_lines = []
for line in lines:
    nome_match = re.search(r'nome:\s*"([^"]+)"', line)
    if nome_match and 'precos: {' in line:
        nome = nome_match.group(1)
        # Handle accents mapping explicitly if keys didn't match.
        # Açúcar vs Açucar
        search_nome = nome
        if search_nome == "Açúcar": search_nome = "Açucar"
        
        p = prices.get(search_nome)
        if p:
            adds = []
            if p.get('bragion') is not None:
                adds.append(f'"f-bragion": {p["bragion"]}')
            if p.get('gpt') is not None:
                adds.append(f'"f-gpt": {p["gpt"]}')
            if adds:
                added_str = ", " + ", ".join(adds)
                line = re.sub(r'(precos:\s*{[^}]+)(})', r'\1' + added_str + r' \2', line)
    new_lines.append(line)

fixed_insumos = '\\n'.join(new_lines)

with open('src/App.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace everything from const _INSUMOS_RAW = [ to ];
content = re.sub(r'const _INSUMOS_RAW = \[.*?\];', fixed_insumos, content, flags=re.DOTALL)

with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
