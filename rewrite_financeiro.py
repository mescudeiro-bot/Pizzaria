import re

new_financeiro = """function Financeiro({ pizzas, insumos, selecao, precos, vendas, finConfig, setFinConfig }) {
  const updateFin = (patch) => setFinConfig({ ...finConfig, ...patch });
  const fc = finConfig;

  const cmvMedio = useMemo(() => {
    if (pizzas.length === 0) return 0;
    let cmvTot = 0, fatTot = 0;
    pizzas.forEach((p) => {
      cmvTot += custoPizza(p, insumos, selecao, precos);
      fatTot += p.precoVenda;
    });
    return fatTot > 0 ? cmvTot / fatTot : 0;
  }, [pizzas, insumos, selecao, precos]);

  const ticketMedio = pizzas.length > 0 ? pizzas.reduce((a, p) => a + p.precoVenda, 0) / pizzas.length : 0;

  const diasUso = fc.funcSem * fc.funcMes;
  const pzMes = fc.pzDia * diasUso;
  const fatMes = pzMes * ticketMedio;
  const cmvMes = fatMes * cmvMedio;

  const fixos = fc.energia + fc.agua + fc.telefone + fc.contador + fc.mei + fc.alvara + fc.licencas + fc.aluguel;
  const operacionais = fc.limpeza + fc.prodProducao + fc.manutencao + fc.perdas;

  const caixaCusto = precoDoInsumo("c-caixa-pizza", selecao, precos) || 2.5;
  const sacolaCusto = precoDoInsumo("c-sacola", selecao, precos) || 0.5;

  const custoCaixas = pzMes * caixaCusto;
  const entregas = pzMes / (fc.pzEntrega || 1);
  const custoSacolas = entregas * sacolaCusto;
  const custoEntregador = entregas * fc.taxaEntrega;
  const custoMaquininha = fatMes * (fc.taxaMaquininha / 100);

  const gasFornoPre = fc.fornoInicial * fc.fornoTempoPre * fc.fornoDiasPre;
  const gasFornoConst = fc.fornoConstante * Math.max(0, (fc.fornoTempoProd - fc.fornoTempoPre)) * diasUso;
  const gasForno = gasFornoPre + gasFornoConst;
  const gasFogao = fc.fogaoConsumo * fc.fogaoTempoProd * fc.fogaoDiasUso;
  const botijoes = (gasForno + gasFogao) / 13;
  const gasCusto = Math.ceil(botijoes * 10) / 10 * fc.gasBotijaoPreco;

  const variaveis = custoCaixas + custoSacolas + custoEntregador + custoMaquininha + gasCusto;
  const custoTotal = cmvMes + fixos + operacionais + variaveis;
  const lucro = fatMes - custoTotal;
  const margem = fatMes > 0 ? lucro / fatMes : 0;

  const mcPct = fatMes > 0 ? (fatMes - cmvMes - variaveis) / fatMes : 0.01;
  const peReais = (fixos + operacionais) / mcPct;
  const pePizzas = ticketMedio > 0 ? Math.ceil(peReais / ticketMedio) : 0;
  const peSemana = Math.ceil(pePizzas / fc.funcMes);
  const peDia = Math.ceil(peSemana / fc.funcSem);

  const breakdown = [
    { nome: "CMV", valor: cmvMes, cor: T.brick },
    { nome: "Fixos", valor: fixos, cor: T.gold },
    { nome: "Operacionais", valor: operacionais, cor: T.goldDark },
    { nome: "Variáveis", valor: variaveis, cor: "#9C3A2E" },
    { nome: "Lucro", valor: Math.max(0, lucro), cor: T.olive },
  ];

  return (
    <>
      <SectionTitle kicker="Simulação · Modelo financeiro" title="Conto Economico"
        subtitle="Projete cenários detalhados baseados na planilha" />

      <div className="grid grid-cols-5 gap-4 mb-6">
        <Stat label="Ticket médio" value={fmtBRL(ticketMedio)} sub="média das pizzas" accent={T.brick} />
        <Stat label="CMV médio" value={fmtN(cmvMedio * 100, 1) + "%"} accent={classificarCMV(cmvMedio * 100).cor} />
        <Stat label="Ponto de eq." value={`${peDia} pz/dia`} sub={`${pePizzas} pz/mês`} accent={T.gold} />
        <Stat label="Faturamento" value={fmtBRL(fatMes)} sub={`${pzMes} pz/mês`} accent={T.olive} />
        <Stat label="Lucro Líquido" value={fmtBRL(lucro)} sub={`Margem de ${fmtN(margem * 100, 1)}%`} accent={lucro > 0 ? T.olive : T.brick} />
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <Card className="p-6">
          <div className="text-[10px] tracking-[0.3em] uppercase mb-4" style={{ color: T.brick }}>Parâmetros de Produção</div>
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

      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card className="p-6">
          <div className="text-[10px] tracking-[0.3em] uppercase mb-4" style={{ color: T.goldDark }}>Custos Fixos (Mensal)</div>
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Aluguel" type="number" value={fc.aluguel} onChange={(v) => updateFin({aluguel: v})} />
            <TextField label="Energia" type="number" value={fc.energia} onChange={(v) => updateFin({energia: v})} />
            <TextField label="Água" type="number" value={fc.agua} onChange={(v) => updateFin({agua: v})} />
            <TextField label="Telefone" type="number" value={fc.telefone} onChange={(v) => updateFin({telefone: v})} />
            <TextField label="Contador" type="number" value={fc.contador} onChange={(v) => updateFin({contador: v})} />
            <TextField label="MEI" type="number" value={fc.mei} onChange={(v) => updateFin({mei: v})} />
            <TextField label="Alvará" type="number" value={fc.alvara} onChange={(v) => updateFin({alvara: v})} />
            <TextField label="Licenças" type="number" value={fc.licencas} onChange={(v) => updateFin({licencas: v})} />
          </div>
        </Card>
        
        <Card className="p-6">
          <div className="text-[10px] tracking-[0.3em] uppercase mb-4" style={{ color: T.goldDark }}>Custos Operacionais (Mensal)</div>
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Limpeza" type="number" value={fc.limpeza} onChange={(v) => updateFin({limpeza: v})} />
            <TextField label="Produção" type="number" value={fc.prodProducao} onChange={(v) => updateFin({prodProducao: v})} />
            <TextField label="Manutenção" type="number" value={fc.manutencao} onChange={(v) => updateFin({manutencao: v})} />
            <TextField label="Perdas" type="number" value={fc.perdas} onChange={(v) => updateFin({perdas: v})} />
          </div>
        </Card>

        <Card className="p-6">
          <div className="text-[10px] tracking-[0.3em] uppercase mb-4" style={{ color: T.brick }}>Consumo de Gás (P13)</div>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <TextField label="Forno const." type="number" step="0.01" value={fc.fornoConstante} onChange={(v) => updateFin({fornoConstante: v})} />
            <TextField label="Forno inicial" type="number" step="0.01" value={fc.fornoInicial} onChange={(v) => updateFin({fornoInicial: v})} />
            <TextField label="Pré-aq. (h)" type="number" step="0.01" value={fc.fornoTempoPre} onChange={(v) => updateFin({fornoTempoPre: v})} />
            <TextField label="Pré-aq./mês" type="number" value={fc.fornoDiasPre} onChange={(v) => updateFin({fornoDiasPre: v})} />
            <TextField label="Prod. (h/dia)" type="number" value={fc.fornoTempoProd} onChange={(v) => updateFin({fornoTempoProd: v})} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <TextField label="Fogão (kg/h)" type="number" step="0.01" value={fc.fogaoConsumo} onChange={(v) => updateFin({fogaoConsumo: v})} />
            <TextField label="Tempo (h)" type="number" value={fc.fogaoTempoProd} onChange={(v) => updateFin({fogaoTempoProd: v})} />
            <TextField label="Dias uso" type="number" value={fc.fogaoDiasUso} onChange={(v) => updateFin({fogaoDiasUso: v})} />
          </div>
          <div className="mt-3 text-xs flex justify-between" style={{ color: T.inkSoft }}>
            <span>Total botijões:</span> <strong style={{color: T.ink}}>{fmtN(botijoes, 1)}</strong>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <div className="text-[10px] tracking-[0.3em] uppercase mb-1" style={{ color: T.brick }}>Breakdown mensal</div>
        <h3 className="font-serif text-2xl mb-4" style={{ color: T.ink, fontFamily: "'Fraunces', serif" }}>Para onde vai o faturamento</h3>
        <ResponsiveContainer width="100%" height={100}>
          <BarChart data={[{name: 'Total', ...breakdown.reduce((a, b) => ({...a, [b.nome]: b.valor}), {})}]} layout="vertical">
            <XAxis type="number" hide />
            <YAxis dataKey="name" type="category" hide />
            <Tooltip contentStyle={{ background: T.paper, border: `1px solid ${T.border}`, fontSize: 11 }} formatter={(v) => fmtBRL(v)} />
            {breakdown.map((b) => <Bar key={b.nome} dataKey={b.nome} stackId="a" fill={b.cor} />)}
          </BarChart>
        </ResponsiveContainer>
        <div className="grid grid-cols-5 gap-2 mt-4 pt-4" style={{ borderTop: `1px solid ${T.border}` }}>
          {breakdown.map((b) => (
            <div key={b.nome} className="text-center">
              <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: T.inkSoft }}>{b.nome}</div>
              <div className="font-serif text-sm" style={{ color: b.cor, fontFamily: "'Fraunces', serif" }}>{fmtBRL(b.valor)}</div>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}"""

with open('src/App.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the Financeiro component
content = re.sub(r'function Financeiro\(\{ pizzas, insumos, selecao, precos, vendas, finConfig, setFinConfig \}\) \{.*?\n\}\n\n/\* ==+', new_financeiro + '\n\n/* ==+', content, flags=re.DOTALL)

with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
