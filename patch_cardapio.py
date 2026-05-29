import re

# 1. Update ClientMenu.jsx
with open('src/ClientMenu.jsx', 'r', encoding='utf-8') as f:
    cm_content = f.read()

cm_pizzas_old = "return pizzas.filter(p => p.ingredientes && p.ingredientes.length > 0 && p.precoVenda > 0);"
cm_pizzas_new = "return pizzas.filter(p => p.ingredientes && p.ingredientes.length > 0 && p.precoVenda > 0 && p.ativoNoCardapio !== false);"
cm_content = cm_content.replace(cm_pizzas_old, cm_pizzas_new)

cm_bebidas_old = """  const bebidasDisponiveis = useMemo(() => {
    return insumos.filter((i) => i.cat === "Bebidas" || i.categoria === "Bebidas").map(b => {
      // O preço de venda da bebida, seguindo a lógica do app original, é o custo * 2
      const custo = precoDoInsumo(b.id, selecao, precos) || 0;
      const precoVenda = custo > 0 ? custo * 2 : 0;
      return { ...b, precoVenda };
    }).filter(b => b.precoVenda > 0);
  }, [insumos, selecao, precos]);"""
cm_bebidas_new = """  const bebidasDisponiveis = useMemo(() => {
    return insumos.filter((i) => (i.cat === "Bebidas" || i.categoria === "Bebidas") && i.ativoNoCardapio !== false).map(b => {
      const custo = precoDoInsumo(b.id, selecao, precos) || 0;
      const precoVenda = b.precoVenda || (custo > 0 ? custo * 2 : 0);
      return { ...b, precoVenda };
    }).filter(b => b.precoVenda > 0);
  }, [insumos, selecao, precos]);"""
cm_content = cm_content.replace(cm_bebidas_old, cm_bebidas_new)

with open('src/ClientMenu.jsx', 'w', encoding='utf-8') as f:
    f.write(cm_content)

# 2. Update App.jsx
with open('src/App.jsx', 'r', encoding='utf-8') as f:
    app_content = f.read()

# Add Smartphone to imports
app_content = app_content.replace('PlusCircle\n} from "lucide-react";', 'PlusCircle, Smartphone\n} from "lucide-react";')

# Add GestaoCardapio component
gestao_cardapio_code = """
function GestaoCardapio({ pizzas, setPizzas, insumos, setInsumos, selecao, precos }) {
  const bebidas = useMemo(() => insumos.filter(i => i.cat === "Bebidas" || i.categoria === "Bebidas"), [insumos]);

  const togglePizza = (p) => {
    setPizzas(pizzas.map(x => x.id === p.id ? { ...x, ativoNoCardapio: x.ativoNoCardapio === false ? true : false } : x));
  };
  const changePrecoPizza = (p, preco) => {
    setPizzas(pizzas.map(x => x.id === p.id ? { ...x, precoVenda: preco } : x));
  };

  const toggleBebida = (b) => {
    setInsumos(insumos.map(x => x.id === b.id ? { ...x, ativoNoCardapio: x.ativoNoCardapio === false ? true : false } : x));
  };
  const changePrecoBebida = (b, preco) => {
    setInsumos(insumos.map(x => x.id === b.id ? { ...x, precoVenda: preco } : x));
  };

  return (
    <>
      <SectionTitle kicker="Gestão do App do Cliente" title="Menu Digitale" subtitle="Controle o que aparece no cardápio online e os preços" />
      
      <h3 className="text-lg font-serif mb-4 mt-8" style={{ color: T.brick }}>🍕 Pizzas</h3>
      <div className="grid grid-cols-2 gap-4 mb-8">
        {pizzas.map(p => {
          const ativo = p.ativoNoCardapio !== false;
          return (
            <Card key={p.id} className="p-4 flex items-center gap-4 transition-all" style={{ opacity: ativo ? 1 : 0.6 }}>
               <div className="flex-1">
                 <div className="font-bold text-sm">{p.nome}</div>
               </div>
               <div className="flex items-center gap-3">
                 <div className="flex items-center gap-1">
                    <span className="text-[10px]" style={{ color: T.inkSoft }}>R$</span>
                    <input type="number" step="0.5" value={p.precoVenda || 0} onChange={e => changePrecoPizza(p, parseFloat(e.target.value) || 0)} className="w-16 px-2 py-1 border text-right text-sm" style={{ borderColor: T.border, fontFamily: "'Fraunces', serif" }} />
                 </div>
                 <button onClick={() => togglePizza(p)} className="px-3 py-1 text-xs rounded-full font-bold transition-colors" style={{ background: ativo ? T.olive : T.smoke, color: ativo ? T.paper : T.ink }}>
                   {ativo ? 'Visível' : 'Oculto'}
                 </button>
               </div>
            </Card>
          );
        })}
      </div>

      <h3 className="text-lg font-serif mb-4" style={{ color: T.brick }}>🥤 Bebidas</h3>
      <div className="grid grid-cols-2 gap-4">
        {bebidas.map(b => {
          const ativo = b.ativoNoCardapio !== false;
          const custo = precoDoInsumo(b.id, selecao, precos) || 0;
          const precoReal = b.precoVenda || (custo * 2);
          return (
            <Card key={b.id} className="p-4 flex items-center gap-4 transition-all" style={{ opacity: ativo ? 1 : 0.6 }}>
               <div className="flex-1">
                 <div className="font-bold text-sm">{b.nome}</div>
                 <div className="text-[10px]" style={{ color: T.inkSoft }}>Custo: {fmtBRL(custo)}</div>
               </div>
               <div className="flex items-center gap-3">
                 <div className="flex items-center gap-1">
                    <span className="text-[10px]" style={{ color: T.inkSoft }}>R$</span>
                    <input type="number" step="0.5" value={precoReal} onChange={e => changePrecoBebida(b, parseFloat(e.target.value) || 0)} className="w-16 px-2 py-1 border text-right text-sm" style={{ borderColor: T.border, fontFamily: "'Fraunces', serif" }} />
                 </div>
                 <button onClick={() => toggleBebida(b)} className="px-3 py-1 text-xs rounded-full font-bold transition-colors" style={{ background: ativo ? T.olive : T.smoke, color: ativo ? T.paper : T.ink }}>
                   {ativo ? 'Visível' : 'Oculto'}
                 </button>
               </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
"""

# Insert GestaoCardapio before App shell
app_content = app_content.replace('/* ==+\n   APP SHELL', gestao_cardapio_code + '\n/* ==+\n   APP SHELL')

# Add 'cardapio' to MODULES
modules_old = """const MODULES = [
  { id: "dashboard", label: "Painel", italian: "Cruscotto", icon: LayoutDashboard },
  { id: "receitas", label: "Receitas", italian: "Ricettario", icon: ChefHat },"""
modules_new = """const MODULES = [
  { id: "dashboard", label: "Painel", italian: "Cruscotto", icon: LayoutDashboard },
  { id: "cardapio", label: "Cardápio", italian: "Menu Digitale", icon: Smartphone },
  { id: "receitas", label: "Receitas", italian: "Ricettario", icon: ChefHat },"""
app_content = app_content.replace(modules_old, modules_new)

# Add case "cardapio" to render switch
switch_old = """        return <Dashboard pizzas={pizzas} insumos={insumos} selecao={selecao} precos={precos}
          vendas={vendas} historicoListas={historicoListas} estoque={estoque} />;
      case "receitas":"""
switch_new = """        return <Dashboard pizzas={pizzas} insumos={insumos} selecao={selecao} precos={precos}
          vendas={vendas} historicoListas={historicoListas} estoque={estoque} />;
      case "cardapio":
        return <GestaoCardapio pizzas={pizzas} setPizzas={setPizzas} insumos={insumos} setInsumos={setInsumos} selecao={selecao} precos={precos} />;
      case "receitas":"""
app_content = app_content.replace(switch_old, switch_new)

with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(app_content)

