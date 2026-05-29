import re

with open('src/App.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

gestao_preparos = """
function GestaoCardapio({ pizzas, setPizzas, insumos, setInsumos, selecao, precos, estoque }) {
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
          const hasEstoque = p.ingredientes.every(ing => (estoque[ing.insumoId || ing.id] || 0) > 0);
          const warn = !hasEstoque;
          const ativo = p.ativoNoCardapio !== false;
          return (
            <Card key={p.id} className="p-4 flex items-center gap-4 transition-all" style={{ opacity: ativo ? 1 : 0.6 }}>
               <div className="flex-1">
                 <div className="font-bold text-sm flex items-center gap-2">
                   {p.nome}
                   {warn && <AlertCircle size={14} className="text-amber-600" title="Verifique o estoque dos ingredientes" />}
                 </div>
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
          const hasEstoque = (estoque[b.id] || 0) > 0;
          const warn = !hasEstoque;
          const ativo = b.ativoNoCardapio !== false;
          const custo = precoDoInsumo(b.id, selecao, precos) || 0;
          const precoReal = b.precoVenda || (custo * 2);
          return (
            <Card key={b.id} className="p-4 flex items-center gap-4 transition-all" style={{ opacity: ativo ? 1 : 0.6 }}>
               <div className="flex-1">
                 <div className="font-bold text-sm flex items-center gap-2">
                   {b.nome}
                   {warn && <AlertCircle size={14} className="text-amber-600" title="Bebida sem estoque" />}
                 </div>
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
      if (avg === 0) return sysAlert(`Essa receita não está sendo usada em nenhuma pizza.`);
      qtdNum = inputVal * avg;
    }

    sysConfirm(`Registrar preparo de ${fmtN(qtdNum, 3)} ${rm.u} de "${rm.nome}"?`, () => {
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
      <SectionTitle kicker="Operação" title="Mise en Place" subtitle="Registre a produção diária" />
      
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

content = content.replace('/* ==+\n   APP SHELL', gestao_preparos + '\n/* ==+\n   APP SHELL')
with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(content)

