import re

with open('src/App.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update Vendas baixaEstoque
vendas_baixa_old = """  const efetivarVenda = () => {
    if (!novaVenda || !novaVenda.data) return;
    const acc = {};
    Object.entries(novaVenda.pizzas || {}).forEach(([id, q]) => {
      const p = pizzas.find((x) => x.id === id);
      if (p) {
        p.ingredientes.forEach((ing) => expandir(ing.insumoId, ing.qtd * q, insumos, acc));
      }
    });"""

vendas_baixa_new = """  const efetivarVenda = () => {
    if (!novaVenda || !novaVenda.data) return;
    const acc = {};
    Object.entries(novaVenda.pizzas || {}).forEach(([id, q]) => {
      const p = pizzas.find((x) => x.id === id);
      if (p) {
        p.ingredientes.forEach((ing) => {
          const idInsumo = ing.insumoId || ing.id;
          acc[idInsumo] = (acc[idInsumo] || 0) + (ing.qtd * q);
        });
      }
    });"""
content = content.replace(vendas_baixa_old, vendas_baixa_new)

# 2. Add Preparos Component
preparos_code = """
function Preparos({ insumos, estoque, setEstoque, pizzas }) {
  const receitasMae = useMemo(() => insumos.filter(i => i.isReceita), [insumos]);
  const [registro, setRegistro] = useState({});
  const [modoPizzas, setModoPizzas] = useState(false);

  const avgPorPizza = useMemo(() => {
    const avgs = {};
    receitasMae.forEach(rm => {
      let totalQtd = 0;
      let count = 0;
      pizzas.forEach(p => {
        const ing = p.ingredientes.find(i => (i.insumoId || i.id) === rm.id);
        if (ing) {
          totalQtd += ing.qtd;
          count++;
        }
      });
      avgs[rm.id] = count > 0 ? (totalQtd / count) : 0;
    });
    return avgs;
  }, [receitasMae, pizzas]);

  const efetivarPreparo = (rm) => {
    const qtdStr = registro[rm.id];
    if (!qtdStr) return;
    const inputVal = parseFloat(qtdStr);
    if (inputVal <= 0) return;

    let qtdNum = inputVal;
    if (modoPizzas) {
      const avg = avgPorPizza[rm.id] || 0;
      if (avg === 0) return sysAlert(`Essa receita não está sendo usada em nenhuma pizza para calcular a proporção.`);
      qtdNum = inputVal * avg;
    }

    sysConfirm(`Registrar preparo de ${fmtN(qtdNum, 3)} ${rm.u} de "${rm.nome}"? Isso abaterá os ingredientes crus do estoque.`, () => {
      const novoEstoque = { ...estoque };
      const multiplicador = qtdNum / (rm.receita.rendimento || 1);

      rm.receita.ingredientes.forEach(ing => {
        const id = ing.insumoId || ing.id;
        const totalUso = ing.qtd * multiplicador;
        novoEstoque[id] = Math.max(0, (novoEstoque[id] || 0) - totalUso);
      });

      novoEstoque[rm.id] = (novoEstoque[rm.id] || 0) + qtdNum;
      setEstoque(novoEstoque);
      setRegistro(prev => ({ ...prev, [rm.id]: "" }));
    });
  };

  return (
    <>
      <SectionTitle kicker="Operação" title="Mise en Place" subtitle="Registre a produção diária de receitas-mãe para abater do estoque de insumos" />
      
      <div className="flex items-center gap-3 mb-6 p-4 rounded bg-white border">
        <div className="text-sm font-bold">Modo de Inserção:</div>
        <button onClick={() => setModoPizzas(false)} className="px-3 py-1 text-xs rounded-full font-bold transition-colors" style={{ background: !modoPizzas ? T.brick : T.smoke, color: !modoPizzas ? T.paper : T.ink }}>Por Peso/Medida (ex: Kg)</button>
        <button onClick={() => setModoPizzas(true)} className="px-3 py-1 text-xs rounded-full font-bold transition-colors" style={{ background: modoPizzas ? T.brick : T.smoke, color: modoPizzas ? T.paper : T.ink }}>Por Rendimento (ex: 10 Pizzas)</button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {receitasMae.map(rm => (
          <Card key={rm.id} className="p-4 flex flex-col justify-between">
            <div>
               <div className="font-bold">{rm.nome}</div>
               <div className="text-xs mb-4 mt-1" style={{ color: T.inkSoft }}>
                 {modoPizzas ? `Média usada por pizza: ${fmtN(avgPorPizza[rm.id] || 0, 3)} ${rm.u}` : `Rendimento base: ${rm.receita.rendimento} ${rm.u}`}
               </div>
               <div className="text-xs" style={{ color: T.inkSoft }}>
                 Estoque atual: <strong style={{ color: T.brick }}>{fmtN(estoque[rm.id] || 0, 2)} {rm.u}</strong>
               </div>
            </div>
            <div className="flex items-center gap-2 mt-4 pt-4 border-t" style={{ borderColor: T.border }}>
               <input type="number" step="0.1" min="0" placeholder={modoPizzas ? `Nº de Pizzas` : `Qtd em ${rm.u}`} 
                      className="w-32 px-2 py-1 border text-sm"
                      value={registro[rm.id] || ""} onChange={e => setRegistro({...registro, [rm.id]: e.target.value})} />
               <Btn onClick={() => efetivarPreparo(rm)} variant="primary" size="sm" icon={Plus}>Produzir</Btn>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
"""

content = content.replace('/* ==+\n   APP SHELL', preparos_code + '\n/* ==+\n   APP SHELL')

# 3. Categorize MODULES
modules_old = """const MODULES = [
  { id: "dashboard", label: "Painel", italian: "Cruscotto", icon: LayoutDashboard },
  { id: "cardapio", label: "Cardápio", italian: "Menu Digitale", icon: Smartphone },
  { id: "receitas", label: "Receitas", italian: "Ricettario", icon: ChefHat },
  { id: "analise", label: "Análise de Preço", italian: "Posizionamento", icon: BarChart3 },
  { id: "fornecedores", label: "Fornecedores", italian: "Fornitori", icon: Store },
  { id: "insumos", label: "Insumos", italian: "Dispensa", icon: Package },
  { id: "estoque", label: "Estoque", italian: "Magazzino", icon: Boxes },
  { id: "compras", label: "Compras", italian: "Lista", icon: ShoppingCart },
  { id: "vendas", label: "Vendas", italian: "Vendite", icon: Receipt },
  { id: "financeiro", label: "Financeiro", italian: "Economia", icon: Calculator },
];"""

modules_new = """const MODULES = [
  { cat: "Administração" },
  { id: "dashboard", label: "Painel", italian: "Cruscotto", icon: LayoutDashboard },
  { id: "analise", label: "Análise de Preço", italian: "Posizionamento", icon: BarChart3 },
  { id: "financeiro", label: "Financeiro", italian: "Economia", icon: Calculator },
  
  { cat: "Atendimento" },
  { id: "cardapio", label: "Cardápio", italian: "Menu Digitale", icon: Smartphone },
  { id: "vendas", label: "Vendas", italian: "Vendite", icon: Receipt },
  
  { cat: "Operação & Estoque" },
  { id: "preparos", label: "Preparos", italian: "Mise en Place", icon: Flame },
  { id: "estoque", label: "Estoque", italian: "Magazzino", icon: Boxes },
  { id: "compras", label: "Compras", italian: "Lista", icon: ShoppingCart },
  
  { cat: "Cadastros" },
  { id: "receitas", label: "Receitas", italian: "Ricettario", icon: ChefHat },
  { id: "insumos", label: "Insumos", italian: "Dispensa", icon: Package },
  { id: "fornecedores", label: "Fornecedores", italian: "Fornitori", icon: Store },
];"""
content = content.replace(modules_old, modules_new)

# 4. Modify Sidebar Rendering
sidebar_old = """          {MODULES.map((m) => {
            const ativo = mod === m.id;
            const Icon = m.icon;
            return (
              <button key={m.id} onClick={() => setMod(m.id)}
                className="w-full text-left px-5 py-3 transition-all flex items-center gap-3 relative"
                style={{
                  background: ativo ? T.brick + "20" : "transparent",
                  color: ativo ? T.gold : T.cream,
                }}>
                {ativo && (
                  <span className="absolute left-0 top-2 bottom-2 w-1"
                    style={{ background: T.gold }} />
                )}
                <Icon size={14} style={{ color: ativo ? T.gold : T.cream + "AA" }} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm leading-tight"
                    style={{ fontFamily: ativo ? "'Fraunces', serif" : "inherit",
                             fontStyle: ativo ? "italic" : "normal" }}>
                    {m.label}
                  </div>
                  <div className="text-[9px] italic opacity-50"
                    style={{ fontFamily: "'Fraunces', serif", color: ativo ? T.gold : T.cream }}>
                    {m.italian}
                  </div>
                </div>
              </button>
            );
          })}"""

sidebar_new = """          {MODULES.map((m, idx) => {
            if (m.cat) {
              return (
                <div key={`cat-${idx}`} className="px-5 pt-4 pb-1 text-[9px] tracking-[0.2em] uppercase opacity-50" style={{ color: T.cream, marginTop: idx > 0 ? '8px' : '0' }}>
                  {m.cat}
                </div>
              );
            }
            const ativo = mod === m.id;
            const Icon = m.icon;
            return (
              <button key={m.id} onClick={() => setMod(m.id)}
                className="w-full text-left px-5 py-3 transition-all flex items-center gap-3 relative"
                style={{
                  background: ativo ? T.brick + "20" : "transparent",
                  color: ativo ? T.gold : T.cream,
                }}>
                {ativo && (
                  <span className="absolute left-0 top-2 bottom-2 w-1"
                    style={{ background: T.gold }} />
                )}
                <Icon size={14} style={{ color: ativo ? T.gold : T.cream + "AA" }} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm leading-tight"
                    style={{ fontFamily: ativo ? "'Fraunces', serif" : "inherit",
                             fontStyle: ativo ? "italic" : "normal" }}>
                    {m.label}
                  </div>
                  <div className="text-[9px] italic opacity-50"
                    style={{ fontFamily: "'Fraunces', serif", color: ativo ? T.gold : T.cream }}>
                    {m.italian}
                  </div>
                </div>
              </button>
            );
          })}"""
content = content.replace(sidebar_old, sidebar_new)

# 5. Add "preparos" case to App render switch
switch_old = """      case "cardapio":
        return <GestaoCardapio pizzas={pizzas} setPizzas={setPizzas} insumos={insumos} setInsumos={setInsumos} selecao={selecao} precos={precos} estoque={estoque} />;
      case "receitas":"""

switch_new = """      case "cardapio":
        return <GestaoCardapio pizzas={pizzas} setPizzas={setPizzas} insumos={insumos} setInsumos={setInsumos} selecao={selecao} precos={precos} estoque={estoque} />;
      case "preparos":
        return <Preparos insumos={insumos} estoque={estoque} setEstoque={setEstoque} pizzas={pizzas} />;
      case "receitas":"""
content = content.replace(switch_old, switch_new)

with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(content)

