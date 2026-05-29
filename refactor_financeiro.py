import re

with open('src/App.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Remove old Financeiro
financeiro_start = content.find("function Financeiro({ pizzas, insumos, selecao, precos, vendas, finConfig, setFinConfig }) {")
financeiro_end = content.find("/* ============================================================================\n   10. MAIN APP COMPONENT", financeiro_start)
if financeiro_end == -1:
    financeiro_end = content.find("/* ==+\n   APP SHELL", financeiro_start)

financeiro_code = """
function Financeiro({ pizzas, insumos, selecao, precos, vendas, finConfig, setFinConfig }) {
  const fc = finConfig;
  const updateFin = (patch) => setFinConfig({ ...fc, ...patch });

  const [aba, setAba] = useState("resumo");
  const [filtroDias, setFiltroDias] = useState("30");
  const [filtroProduto, setFiltroProduto] = useState("all");

  // Migration for dynamic costs
  useEffect(() => {
    if (!fc.fixosArr) {
      setFinConfig({
        ...fc,
        fixosArr: [
          { id: "energia", nome: "Energia", valor: fc.energia || 0 },
          { id: "agua", nome: "Água", valor: fc.agua || 0 },
          { id: "telefone", nome: "Telefone", valor: fc.telefone || 0 },
          { id: "contador", nome: "Contador", valor: fc.contador || 0 },
          { id: "mei", nome: "MEI", valor: fc.mei || 0 },
          { id: "alvara", nome: "Alvará", valor: fc.alvara || 0 },
          { id: "licencas", nome: "Licenças", valor: fc.licencas || 0 },
          { id: "aluguel", nome: "Aluguel", valor: fc.aluguel || 0 },
        ],
        operacionaisArr: [
          { id: "limpeza", nome: "Limpeza", valor: fc.limpeza || 0 },
          { id: "prodProducao", nome: "Produção", valor: fc.prodProducao || 0 },
          { id: "manutencao", nome: "Manutenção", valor: fc.manutencao || 0 },
          { id: "perdas", nome: "Perdas", valor: fc.perdas || 0 },
        ]
      });
    }
  }, [fc, setFinConfig]);

  const fixosArr = fc.fixosArr || [];
  const operacionaisArr = fc.operacionaisArr || [];

  const addCusto = (tipo) => {
    const nome = window.prompt("Nome do novo custo:");
    if (!nome) return;
    const valor = parseFloat(window.prompt("Valor (R$):") || 0);
    const novo = { id: Date.now().toString(), nome, valor };
    if (tipo === 'fixo') updateFin({ fixosArr: [...fixosArr, novo] });
    else updateFin({ operacionaisArr: [...operacionaisArr, novo] });
  };
  const removeCusto = (tipo, id) => {
    sysConfirm("Remover este custo?", () => {
      if (tipo === 'fixo') updateFin({ fixosArr: fixosArr.filter(x => x.id !== id) });
      else updateFin({ operacionaisArr: operacionaisArr.filter(x => x.id !== id) });
    });
  };
  const editCusto = (tipo, id, val) => {
    const v = parseFloat(val) || 0;
    if (tipo === 'fixo') updateFin({ fixosArr: fixosArr.map(x => x.id === id ? { ...x, valor: v } : x) });
    else updateFin({ operacionaisArr: operacionaisArr.map(x => x.id === id ? { ...x, valor: v } : x) });
  };

  const vendasFiltradas = useMemo(() => {
    let vf = [...vendas];
    if (filtroDias !== "all") {
      const limite = new Date();
      limite.setDate(limite.getDate() - parseInt(filtroDias));
      vf = vf.filter(v => new Date(v.data) >= limite);
    }
    if (filtroProduto !== "all") {
      vf = vf.filter(v => (v.pizzas && v.pizzas[filtroProduto]) || (v.bebidas && v.bebidas[filtroProduto]));
    }
    return vf;
  }, [vendas, filtroDias, filtroProduto]);

  const totais = useMemo(() => {
    let fat = 0, cmv = 0, qtd = 0;
    vendasFiltradas.forEach(v => {
      Object.entries(v.pizzas || {}).forEach(([id, q]) => {
        if (filtroProduto !== "all" && filtroProduto !== id) return;
        const p = pizzas.find(x => x.id === id);
        if (p) {
          fat += p.precoVenda * q;
          cmv += custoPizza(p, insumos, selecao, precos) * q;
          qtd += q;
        }
      });
      Object.entries(v.bebidas || {}).forEach(([id, q]) => {
        if (filtroProduto !== "all" && filtroProduto !== id) return;
        const b = insumos.find(x => x.id === id);
        if (b) {
          fat += (b.precoVenda || 0) * q;
          cmv += (precoDoInsumo(id, selecao, precos) || 0) * q;
          qtd += q;
        }
      });
    });
    return { fat, cmv, qtd };
  }, [vendasFiltradas, pizzas, insumos, selecao, precos, filtroProduto]);

  // Simulador parameters for PE calculation
  const diasUso = fc.funcSem * fc.funcMes;
  const fixos = fixosArr.reduce((a, b) => a + b.valor, 0);
  const operacionais = operacionaisArr.reduce((a, b) => a + b.valor, 0);
  
  const ticketMedio = totais.qtd > 0 ? totais.fat / totais.qtd : (pizzas.length > 0 ? pizzas.reduce((a, p) => a + p.precoVenda, 0) / pizzas.length : 0);
  const cmvMedio = totais.fat > 0 ? totais.cmv / totais.fat : 0;

  const caixaCusto = precoDoInsumo("c-caixa-pizza", selecao, precos) || 2.5;
  const sacolaCusto = precoDoInsumo("c-sacola", selecao, precos) || 0.5;
  const variaveisFixasPorPizza = caixaCusto + (sacolaCusto / (fc.pzEntrega || 1)) + (fc.taxaEntrega / (fc.pzEntrega || 1));
  const taxaMaquininhaDec = fc.taxaMaquininha / 100;
  
  const fatMensalProj = ticketMedio * (fc.pzDia * diasUso);
  const gasFornoPre = fc.fornoInicial * fc.fornoTempoPre * fc.fornoDiasPre;
  const gasFornoConst = fc.fornoConstante * Math.max(0, (fc.fornoTempoProd - fc.fornoTempoPre)) * diasUso;
  const gasFogao = fc.fogaoConsumo * fc.fogaoTempoProd * fc.fogaoDiasUso;
  const gasCusto = Math.ceil((gasFornoPre + gasFornoConst + gasFogao) / 13 * 10) / 10 * fc.gasBotijaoPreco;

  const custosVariaveis = totais.qtd * variaveisFixasPorPizza + (totais.fat * taxaMaquininhaDec) + (gasCusto * (filtroDias === "all" ? 1 : parseInt(filtroDias)/30));
  const custosTotaisReais = totais.cmv + custosVariaveis + ((fixos + operacionais) * (filtroDias === "all" ? 1 : parseInt(filtroDias)/30));
  const lucroReal = totais.fat - custosTotaisReais;

  const breakdownData = [
    { name: "CMV", value: totais.cmv, fill: T.brick },
    { name: "Variáveis", value: custosVariaveis, fill: "#9C3A2E" },
    { name: "Fixos & Op.", value: ((fixos + operacionais) * (filtroDias === "all" ? 1 : parseInt(filtroDias)/30)), fill: T.gold },
    { name: "Lucro", value: Math.max(0, lucroReal), fill: T.olive }
  ];

  return (
    <>
      <SectionTitle kicker="Resultados e Projeções" title="Economia" subtitle="Acompanhe o financeiro e edite os parâmetros de custo" />
      
      <div className="flex gap-4 mb-8 border-b" style={{ borderColor: T.border }}>
        <button onClick={() => setAba('resumo')} className={`px-4 py-2 font-bold text-sm ${aba === 'resumo' ? 'border-b-2' : 'opacity-50'}`} style={{ borderColor: T.brick, color: aba === 'resumo' ? T.brick : T.ink }}>Resumo & KPIs</button>
        <button onClick={() => setAba('parametros')} className={`px-4 py-2 font-bold text-sm ${aba === 'parametros' ? 'border-b-2' : 'opacity-50'}`} style={{ borderColor: T.brick, color: aba === 'parametros' ? T.brick : T.ink }}>Parâmetros de Custo</button>
      </div>

      {aba === 'resumo' && (
        <>
          <div className="flex gap-4 mb-6">
            <select value={filtroDias} onChange={e => setFiltroDias(e.target.value)} className="px-3 py-1.5 border text-sm" style={{ borderColor: T.border }}>
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
              <option value="90">Últimos 90 dias</option>
              <option value="all">Todo o período</option>
            </select>
            <select value={filtroProduto} onChange={e => setFiltroProduto(e.target.value)} className="px-3 py-1.5 border text-sm" style={{ borderColor: T.border }}>
              <option value="all">Todos os produtos</option>
              {pizzas.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
              {insumos.filter(i => i.cat === "Bebidas").map(b => <option key={b.id} value={b.id}>{b.nome}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-4 gap-4 mb-8">
            <Stat label="Faturamento" value={fmtBRL(totais.fat)} sub={`${totais.qtd} itens vendidos`} accent={T.olive} />
            <Stat label="Lucro Líquido (Estimado)" value={fmtBRL(lucroReal)} sub={`Margem de ${fmtN(totais.fat > 0 ? (lucroReal/totais.fat)*100 : 0, 1)}%`} accent={lucroReal > 0 ? T.olive : T.brick} />
            <Stat label="Ticket Médio" value={fmtBRL(ticketMedio)} accent={T.gold} />
            <div className="relative border p-6" style={{ borderColor: T.border, background: T.paper }}>
              <div className="text-[10px] tracking-[0.25em] uppercase mb-3" style={{ color: T.inkSoft }}>CMV Médio</div>
              <div className="font-serif text-3xl leading-none mb-2" style={{ color: classificarCMV(cmvMedio * 100).cor, fontFamily: "'Fraunces', serif" }}>
                {fmtN(cmvMedio * 100, 1)}%
              </div>
              <CMVBadge pct={cmvMedio * 100} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-serif text-xl mb-4" style={{ color: T.ink }}>Distribuição de Faturamento</h3>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={breakdownData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={80} label={({name, percent}) => `${name} (${(percent*100).toFixed(0)}%)`}>
                    </Pie>
                    <Tooltip formatter={(value) => fmtBRL(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
            <Card className="p-6 overflow-y-auto" style={{ maxHeight: '350px' }}>
              <h3 className="font-serif text-xl mb-4" style={{ color: T.ink }}>Resumo de Vendas ({vendasFiltradas.length})</h3>
              <div className="space-y-3">
                {vendasFiltradas.length === 0 ? <div className="text-sm italic opacity-50">Nenhuma venda no período.</div> :
                  vendasFiltradas.map(v => (
                    <div key={v.id} className="p-3 border rounded text-sm" style={{ borderColor: T.border }}>
                      <div className="flex justify-between font-bold">
                        <span>{dataLegivel(v.data)}</span>
                        <span style={{ color: T.olive }}>{fmtBRL(v.total || 0)}</span>
                      </div>
                      <div className="text-xs opacity-70 mt-1">
                        {Object.entries(v.pizzas || {}).map(([id, q]) => `${q}x ${pizzas.find(p=>p.id===id)?.nome || id}`).join(', ')}
                        {Object.entries(v.pizzas || {}).length > 0 && Object.entries(v.bebidas || {}).length > 0 && ' | '}
                        {Object.entries(v.bebidas || {}).map(([id, q]) => `${q}x ${insumos.find(i=>i.id===id)?.nome || id}`).join(', ')}
                      </div>
                    </div>
                  ))
                }
              </div>
            </Card>
          </div>
        </>
      )}

      {aba === 'parametros' && (
        <>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <Card className="p-6">
              <div className="text-[10px] tracking-[0.3em] uppercase mb-4" style={{ color: T.brick }}>Parâmetros de Produção Base</div>
              <div className="grid grid-cols-3 gap-3">
                <TextField label="Pizzas/dia" type="number" value={fc.pzDia} onChange={(v) => updateFin({pzDia: v})} />
                <TextField label="Dias/semana" type="number" value={fc.funcSem} onChange={(v) => updateFin({funcSem: v})} />
                <TextField label="Semanas/mês" type="number" value={fc.funcMes} onChange={(v) => updateFin({funcMes: v})} />
              </div>
            </Card>
            <Card className="p-6">
              <div className="text-[10px] tracking-[0.3em] uppercase mb-4" style={{ color: T.brick }}>Variáveis de Venda</div>
              <div className="grid grid-cols-3 gap-3">
                <TextField label="Taxa Entrega (R$)" type="number" value={fc.taxaEntrega} onChange={(v) => updateFin({taxaEntrega: v})} />
                <TextField label="Pizzas/Entrega" type="number" value={fc.pzEntrega} onChange={(v) => updateFin({pzEntrega: v})} />
                <TextField label="Taxa Máquina (%)" type="number" step="0.1" value={fc.taxaMaquininha} onChange={(v) => updateFin({taxaMaquininha: v})} />
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <Card className="p-6 flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <div className="text-[10px] tracking-[0.3em] uppercase" style={{ color: T.goldDark }}>Custos Fixos (Mensal)</div>
                <button onClick={() => addCusto('fixo')} className="text-xs font-bold px-2 py-1 bg-white border rounded">Adicionar</button>
              </div>
              <div className="space-y-2">
                {fixosArr.map(f => (
                  <div key={f.id} className="flex items-center gap-2">
                    <div className="w-1/2 text-sm font-bold truncate">{f.nome}</div>
                    <input type="number" value={f.valor} onChange={e => editCusto('fixo', f.id, e.target.value)} className="w-24 px-2 py-1 border text-sm flex-1" />
                    <button onClick={() => removeCusto('fixo', f.id)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 size={14}/></button>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-6 flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <div className="text-[10px] tracking-[0.3em] uppercase" style={{ color: T.goldDark }}>Custos Operacionais (Mensal)</div>
                <button onClick={() => addCusto('op')} className="text-xs font-bold px-2 py-1 bg-white border rounded">Adicionar</button>
              </div>
              <div className="space-y-2">
                {operacionaisArr.map(o => (
                  <div key={o.id} className="flex items-center gap-2">
                    <div className="w-1/2 text-sm font-bold truncate">{o.nome}</div>
                    <input type="number" value={o.valor} onChange={e => editCusto('op', o.id, e.target.value)} className="w-24 px-2 py-1 border text-sm flex-1" />
                    <button onClick={() => removeCusto('op', o.id)} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 size={14}/></button>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card className="p-6 flex flex-col justify-between">
            <div>
              <div className="text-[10px] tracking-[0.3em] uppercase mb-4" style={{ color: T.brick }}>Consumo de Gás (P13)</div>
              <div className="mb-2 text-[10px] uppercase tracking-wider font-semibold" style={{ color: T.inkSoft, borderBottom: `1px dashed ${T.border}`, paddingBottom: '4px' }}>Forno</div>
              <div className="grid grid-cols-4 gap-3 mb-4">
                <TextField label="Constante (kg/h)" type="number" step="0.01" value={fc.fornoConstante} onChange={(v) => updateFin({fornoConstante: v})} />
                <TextField label="Início (kg/h)" type="number" step="0.01" value={fc.fornoInicial} onChange={(v) => updateFin({fornoInicial: v})} />
                <TextField label="Dias Pré-aq." type="number" value={fc.fornoDiasPre} onChange={(v) => updateFin({fornoDiasPre: v})} />
                <TextField label="Horas Pré-aq." type="number" step="0.1" value={fc.fornoTempoPre} onChange={(v) => updateFin({fornoTempoPre: v})} />
                <TextField label="Horas Prod." type="number" step="0.1" value={fc.fornoTempoProd} onChange={(v) => updateFin({fornoTempoProd: v})} />
              </div>
              <div className="mb-2 text-[10px] uppercase tracking-wider font-semibold" style={{ color: T.inkSoft, borderBottom: `1px dashed ${T.border}`, paddingBottom: '4px' }}>Fogão & Custo</div>
              <div className="grid grid-cols-4 gap-3">
                <TextField label="Fogão (kg/h)" type="number" step="0.01" value={fc.fogaoConsumo} onChange={(v) => updateFin({fogaoConsumo: v})} />
                <TextField label="Horas/dia" type="number" step="0.1" value={fc.fogaoTempoProd} onChange={(v) => updateFin({fogaoTempoProd: v})} />
                <TextField label="Dias/mês" type="number" value={fc.fogaoDiasUso} onChange={(v) => updateFin({fogaoDiasUso: v})} />
                <TextField label="Custo P13" type="number" value={fc.gasBotijaoPreco} onChange={(v) => updateFin({gasBotijaoPreco: v})} />
              </div>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
"""

content = content[:financeiro_start] + financeiro_code + content[financeiro_end:]

with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(content)

