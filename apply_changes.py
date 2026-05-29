import re

with open('src/App.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. PriceInput dark prop
price_input_old = """const PriceInput = ({ valor, onChange, compact = false }) => (
  <div className={`inline-flex items-baseline gap-1.5 ${compact ? "px-1.5 py-0.5" : "px-2 py-1"} border-b-2 group`}
    style={{ borderColor: T.gold }}>
    <span className="text-[10px] uppercase tracking-wider" style={{ color: T.inkSoft }}>R$</span>
    <input type="number" step="0.5" value={valor}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      className={`${compact ? "w-12 text-lg" : "w-16 text-3xl"} outline-none bg-transparent font-serif text-right`}
      style={{ color: T.ink, fontFamily: "'Fraunces', serif" }} />"""
price_input_new = """const PriceInput = ({ valor, onChange, compact = false, dark = false }) => (
  <div className={`inline-flex items-baseline gap-1.5 ${compact ? "px-1.5 py-0.5" : "px-2 py-1"} border-b-2 group`}
    style={{ borderColor: T.gold }}>
    <span className="text-[10px] uppercase tracking-wider" style={{ color: dark ? T.cream : T.inkSoft }}>R$</span>
    <input type="number" step="0.5" value={valor}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      className={`${compact ? "w-12 text-lg" : "w-16 text-3xl"} outline-none bg-transparent font-serif text-right`}
      style={{ color: dark ? T.paper : T.ink, fontFamily: "'Fraunces', serif" }} />"""
content = content.replace(price_input_old, price_input_new)

# Update PriceInput usage in AnalisePreco
content = content.replace('<PriceInput valor={pz.precoVenda} onChange={updatePrecoVenda} />',
                          '<PriceInput valor={pz.precoVenda} onChange={updatePrecoVenda} dark />')

# 2. Financeiro CMV a partir de vendas & separação Forno/Fogão
# Financeiro modifications
financeiro_cmv_old = """  const cmvMedio = useMemo(() => {
    if (pizzas.length === 0) return 0;
    let cmvTot = 0, fatTot = 0;
    pizzas.forEach((p) => {
      cmvTot += custoPizza(p, insumos, selecao, precos);
      fatTot += p.precoVenda;
    });
    return fatTot > 0 ? cmvTot / fatTot : 0;
  }, [pizzas, insumos, selecao, precos]);"""

financeiro_cmv_new = """  const [usarVendasCMV, setUsarVendasCMV] = useState(false);

  const cmvMedio = useMemo(() => {
    if (usarVendasCMV && vendas.length > 0) {
      let cmvTot = 0, fatTot = 0;
      vendas.forEach(v => {
         Object.entries(v.pizzas || {}).forEach(([id, qtd]) => {
            const p = pizzas.find(x => x.id === id);
            if (p) {
               cmvTot += custoPizza(p, insumos, selecao, precos) * qtd;
               fatTot += p.precoVenda * qtd;
            }
         });
      });
      return fatTot > 0 ? cmvTot / fatTot : 0;
    } else {
      if (pizzas.length === 0) return 0;
      let cmvTot = 0, fatTot = 0;
      pizzas.forEach((p) => {
        cmvTot += custoPizza(p, insumos, selecao, precos);
        fatTot += p.precoVenda;
      });
      return fatTot > 0 ? cmvTot / fatTot : 0;
    }
  }, [pizzas, insumos, selecao, precos, usarVendasCMV, vendas]);"""

content = content.replace(financeiro_cmv_old, financeiro_cmv_new)

cmv_stat_old = '<Stat label="CMV médio" value={fmtN(cmvMedio * 100, 1) + "%"} accent={classificarCMV(cmvMedio * 100).cor} />'
cmv_stat_new = """<div className="relative border" style={{ borderColor: T.border, background: T.paper }}>
          <Stat label="CMV médio" value={fmtN(cmvMedio * 100, 1) + "%"} accent={classificarCMV(cmvMedio * 100).cor} style={{ border: 'none' }} />
          <div className="absolute bottom-2 left-6 right-6">
             <label className="text-[9px] flex items-center gap-1.5 cursor-pointer" style={{ color: T.inkSoft }}>
               <input type="checkbox" checked={usarVendasCMV} onChange={e => setUsarVendasCMV(e.target.checked)} />
               Usar mix de vendas reais
             </label>
          </div>
        </div>"""
content = content.replace(cmv_stat_old, cmv_stat_new)
content = content.replace('className="relative p-6 border"', 'className="relative p-6 border h-full"')

gas_card_old = """        <Card className="p-6">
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
        </Card>"""
gas_card_new = """        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="text-[10px] tracking-[0.3em] uppercase mb-4" style={{ color: T.brick }}>Consumo de Gás (P13)</div>
            
            <div className="mb-2 text-[10px] uppercase tracking-wider font-semibold" style={{ color: T.inkSoft, borderBottom: `1px dashed ${T.border}`, paddingBottom: '4px' }}>Forno</div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <TextField label="Forno const." type="number" step="0.01" value={fc.fornoConstante} onChange={(v) => updateFin({fornoConstante: v})} />
              <TextField label="Forno inicial" type="number" step="0.01" value={fc.fornoInicial} onChange={(v) => updateFin({fornoInicial: v})} />
              <TextField label="Pré-aq. (h)" type="number" step="0.01" value={fc.fornoTempoPre} onChange={(v) => updateFin({fornoTempoPre: v})} />
              <TextField label="Pré-aq./mês" type="number" value={fc.fornoDiasPre} onChange={(v) => updateFin({fornoDiasPre: v})} />
              <TextField label="Prod. (h/dia)" type="number" value={fc.fornoTempoProd} onChange={(v) => updateFin({fornoTempoProd: v})} />
            </div>
            
            <div className="mb-2 text-[10px] uppercase tracking-wider font-semibold" style={{ color: T.inkSoft, borderBottom: `1px dashed ${T.border}`, paddingBottom: '4px' }}>Fogão</div>
            <div className="grid grid-cols-3 gap-3">
              <TextField label="Fogão (kg/h)" type="number" step="0.01" value={fc.fogaoConsumo} onChange={(v) => updateFin({fogaoConsumo: v})} />
              <TextField label="Tempo (h)" type="number" value={fc.fogaoTempoProd} onChange={(v) => updateFin({fogaoTempoProd: v})} />
              <TextField label="Dias uso" type="number" value={fc.fogaoDiasUso} onChange={(v) => updateFin({fogaoDiasUso: v})} />
            </div>
          </div>
          <div className="mt-4 pt-3 text-sm flex items-center justify-between" style={{ borderTop: `1px solid ${T.border}`, color: T.inkSoft }}>
            <span className="font-serif">Total botijões estimados:</span> 
            <span className="text-lg font-serif" style={{color: T.brick}}>{fmtN(botijoes, 1)}</span>
          </div>
        </Card>"""
content = content.replace(gas_card_old, gas_card_new)


with open('src/App.jsx', 'w', encoding='utf-8') as f:
    f.write(content)

