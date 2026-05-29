import React, { useState, useMemo, useEffect } from 'react';
import { ShoppingBag, ChevronRight, Minus, Plus, Utensils, Coffee, ArrowLeft, MapPin, CreditCard, CheckCircle2, User, Phone } from 'lucide-react';
import { usePersistedState } from './App.jsx';
import { supabase } from './supabase.js';

// Tema visual para o cliente
const T = {
  paper: "#FDFBF7",
  paperWarm: "#F7F3EA",
  paperDark: "#EFEBE1",
  ink: "#1F1B17",
  inkSoft: "#4A443A",
  brick: "#B84A3E",
  gold: "#D4AF37",
  cream: "#F5E6D3",
  border: "#E2DCD0",
  success: "#2F855A"
};

const fmtBRL = (v) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v || 0);

const precoDoInsumo = (id, selecao, precos) => {
  const fId = selecao[id];
  return fId && precos[id] && precos[id][fId] ? precos[id][fId] : 0;
};

// Gera um ID de pedido curto
const generateOrderId = () => {
  return 'PED-' + Math.random().toString(36).substr(2, 5).toUpperCase();
};

const HORARIO_PADRAO = {
  padrao: {
    0: { ativo: true, abre: "18:00", fecha: "23:00" },
    1: { ativo: false, abre: "18:00", fecha: "23:00" },
    2: { ativo: true, abre: "18:00", fecha: "23:00" },
    3: { ativo: true, abre: "18:00", fecha: "23:00" },
    4: { ativo: true, abre: "18:00", fecha: "23:00" },
    5: { ativo: true, abre: "18:00", fecha: "23:59" },
    6: { ativo: true, abre: "18:00", fecha: "23:59" },
  },
  excecoes: {}
};

export default function ClientMenu() {
  const [view, setView] = useState('menu'); // menu, cart, checkout
  const [cardapioPublico] = usePersistedState("bellacasa:cardapio_publico", null);
  const [pizzasRascunho] = usePersistedState("bellacasa:pizzas", []);
  const [insumosRascunho] = usePersistedState("bellacasa:insumos", []);
  
  const pizzas = cardapioPublico?.pizzas || pizzasRascunho;
  const insumos = cardapioPublico?.insumos || insumosRascunho;

  const [selecao] = usePersistedState("bellacasa:selecao", {});
  const [precos] = usePersistedState("bellacasa:precos", {});
  const [estoque] = usePersistedState("bellacasa:estoque", {});
  const [frete] = usePersistedState("bellacasa:frete", { cidade: '', bairros: [] });
  const [horarioConfig] = usePersistedState("bellacasa:horario", HORARIO_PADRAO);
  
  // Estado do Carrinho Local
  const [carrinho, setCarrinho] = useState({});
  const [cepStatus, setCepStatus] = useState({ loading: false, error: '' });
  
  // CONFIGURAÇÃO DA CIDADE DE ENTREGA puxada do painel
  const CIDADE_PERMITIDA = frete.cidade || ""; 
  
  // Estado do Cliente Local (salvo no cache do navegador dele para não ter que digitar sempre)
  const [clienteData, setClienteData] = useState(() => {
    try { return JSON.parse(localStorage.getItem("bellacasa:client_data")) || {}; } catch(e) { return {}; }
  });

  const lojaAberta = useMemo(() => {
    if (!horarioConfig) return true;
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, '0');
    const diaD = String(agora.getDate()).padStart(2, '0');
    const hojeStr = `${ano}-${mes}-${diaD}`;
    
    const diaSemana = agora.getDay();
    const horaAtualStr = String(agora.getHours()).padStart(2, '0') + ':' + String(agora.getMinutes()).padStart(2, '0');
    
    let configDia = horarioConfig?.padrao?.[diaSemana];
    if (horarioConfig?.excecoes && horarioConfig.excecoes[hojeStr]) {
      configDia = horarioConfig.excecoes[hojeStr];
    }
    
    let yesterday = new Date(agora);
    yesterday.setDate(yesterday.getDate() - 1);
    const yAno = yesterday.getFullYear();
    const yMes = String(yesterday.getMonth() + 1).padStart(2, '0');
    const yDia = String(yesterday.getDate()).padStart(2, '0');
    const ontemStr = `${yAno}-${yMes}-${yDia}`;
    const ontemDiaSemana = yesterday.getDay();
    
    let configOntem = horarioConfig?.padrao?.[ontemDiaSemana];
    if (horarioConfig?.excecoes && horarioConfig.excecoes[ontemStr]) {
      configOntem = horarioConfig.excecoes[ontemStr];
    }
    
    if (configOntem && configOntem.ativo && configOntem.abre > configOntem.fecha) {
      if (horaAtualStr <= configOntem.fecha) return true;
    }
    
    if (!configDia || !configDia.ativo) return false;
    
    if (configDia.abre > configDia.fecha) {
        return horaAtualStr >= configDia.abre;
    }
    return horaAtualStr >= configDia.abre && horaAtualStr <= configDia.fecha;
  }, [horarioConfig]);

  useEffect(() => {
    localStorage.setItem("bellacasa:client_data", JSON.stringify(clienteData));
  }, [clienteData]);

  const pizzasDisponiveis = useMemo(() => {
    return pizzas.filter(p => p.ingredientes && p.ingredientes.length > 0 && p.precoVenda > 0 && p.ativoNoCardapio !== false);
  }, [pizzas]);

  const bebidasDisponiveis = useMemo(() => {
    return insumos.filter(i => (i.cat === "Bebidas" || i.categoria === "Bebidas") && i.ativoNoCardapio !== false).map(b => {
      const custo = precoDoInsumo(b.id, selecao, precos) || 0;
      return { ...b, precoVenda: b.precoVenda || (custo > 0 ? custo * 2 : 0) };
    }).filter(b => b.precoVenda > 0);
  }, [insumos, selecao, precos]);

  const getItem = (id) => pizzasDisponiveis.find(x => x.id === id) || bebidasDisponiveis.find(x => x.id === id);

  const updateCart = (id, delta) => {
    setCarrinho(prev => {
      const atual = prev[id] || 0;
      const novo = Math.max(0, atual + delta);
      if (novo === 0) {
        const { [id]: _, ...rest } = prev;
        if (Object.keys(rest).length === 0 && view !== 'menu') setView('menu');
        return rest;
      }
      return { ...prev, [id]: novo };
    });
  };

  const itensCarrinho = Object.values(carrinho).reduce((a, b) => a + b, 0);
  const subtotal = useMemo(() => Object.entries(carrinho).reduce((acc, [id, qtd]) => acc + ((getItem(id)?.precoVenda || 0) * qtd), 0), [carrinho, pizzasDisponiveis, bebidasDisponiveis]);
  
  // Calcula a taxa baseada no bairro do cliente ou taxa fixa
  const taxaEntregaCalculada = useMemo(() => {
    if (clienteData.tipoPedido === 'retirada') return 0;
    if (frete.taxaFixa) return frete.valorTaxaFixa || 0;
    if (!clienteData.bairro) return null;
    const bBuscado = clienteData.bairro.toLowerCase().trim();
    const bairroConfigurado = (frete.bairros || []).find(b => b.nome.toLowerCase().trim() === bBuscado);
    return bairroConfigurado ? bairroConfigurado.taxa : null; // null = A Combinar
  }, [clienteData.bairro, frete.bairros, frete.taxaFixa, frete.valorTaxaFixa, clienteData.tipoPedido]);

  const taxaEntrega = taxaEntregaCalculada || 0; 
  const total = subtotal + taxaEntrega;

  const handlePhoneBlur = async () => {
    const num = (clienteData.telefone || '').replace(/\D/g, '');
    if (num.length >= 10) {
      const { data } = await supabase.from('app_state').select('value').eq('key', `bellacasa:cliente:${num}`).maybeSingle();
      if (data && data.value) {
         setClienteData(prev => ({ 
           ...prev, 
           nome: prev.nome || data.value.nome,
           cep: prev.cep || data.value.cep,
           rua: prev.rua || data.value.rua,
           numero: prev.numero || data.value.numero,
           bairro: prev.bairro || data.value.bairro,
           cidade: prev.cidade || data.value.cidade,
           complemento: prev.complemento || data.value.complemento
         }));
      }
    }
  };

  const enviarPedido = async () => {
    const orderId = generateOrderId();
    
    // Salvar Cliente
    const num = (clienteData.telefone || '').replace(/\D/g, '');
    if (num.length >= 10) {
       await supabase.from('app_state').upsert({ key: `bellacasa:cliente:${num}`, value: clienteData });
    }
    
    // Montar Pedido para o Painel Admin
    const itensCompletos = Object.entries(carrinho).map(([id, qtd]) => {
      const item = getItem(id);
      return { id, nome: item.nome, precoVenda: item.precoVenda, qtd };
    });
    
    let pagamentoMsg = clienteData.pagamento || 'PIX';
    if (pagamentoMsg === 'Dinheiro' && clienteData.troco) {
      pagamentoMsg += ` (Troco para ${fmtBRL(parseFloat(clienteData.troco) || 0)})`;
    }

    const novoPedido = {
       id: orderId,
       data: new Date().toISOString(),
       cliente: clienteData.nome || 'Cliente',
       telefone: clienteData.telefone || '',
       endereco: clienteData,
       itens: itensCompletos,
       subtotal,
       taxaEntrega: taxaEntregaCalculada,
       total: subtotal + (taxaEntregaCalculada || 0),
       pagamento: pagamentoMsg,
       status: 'NOVO'
    };
    
    // Adiciona o pedido diretamente na nova tabela relacional de forma atômica
    const dbPedido = {
      id: novoPedido.id,
      cliente: novoPedido.cliente,
      telefone: novoPedido.telefone,
      endereco: novoPedido.endereco,
      itens: novoPedido.itens,
      subtotal: novoPedido.subtotal,
      taxa_entrega: novoPedido.taxaEntrega,
      total: novoPedido.total,
      pagamento: novoPedido.pagamento,
      status: novoPedido.status
    };
    await supabase.from('pedidos').insert([dbPedido]);
    
    // Mensagem WhatsApp
    let msg = `🍕 *NOVO PEDIDO - BELLA CASA* 🍕%0A`;
    msg += `🆔 *ID:* ${orderId}%0A%0A`;
    
    msg += `*🛒 ITENS DO PEDIDO:*%0A`;
    Object.entries(carrinho).forEach(([id, qtd]) => {
      const item = getItem(id);
      if (item) msg += `▪️ ${qtd}x ${item.nome} - ${fmtBRL(item.precoVenda * qtd)}%0A`;
    });
    
    if (clienteData.observacoes) {
      msg += `%0A*📝 OBSERVAÇÕES:*%0A${clienteData.observacoes}%0A`;
    }
    
    msg += `%0A*💵 RESUMO:*%0A`;
    msg += `Subtotal: ${fmtBRL(subtotal)}%0A`;
    if (clienteData.tipoPedido === 'retirada') {
      msg += `Taxa: Grátis (Retirada no Local)%0A`;
      msg += `*Total: ${fmtBRL(total)}*%0A%0A`;
    } else if (taxaEntregaCalculada !== null) {
      msg += `Taxa de Entrega: ${taxaEntregaCalculada === 0 ? 'Grátis' : fmtBRL(taxaEntregaCalculada)}%0A`;
      msg += `*Total: ${fmtBRL(total)}*%0A%0A`;
    } else {
      msg += `Taxa de Entrega: A Combinar%0A`;
      msg += `*Total (Sem Frete): ${fmtBRL(subtotal)}*%0A%0A`;
    }

    if (clienteData.tipoPedido === 'retirada') {
      msg += `*📍 MODO: RETIRADA NO BALCÃO*%0A%0A`;
    } else {
      msg += `*📍 ENDEREÇO DE ENTREGA:*%0A`;
      msg += `${clienteData.rua || ''}, ${clienteData.numero || ''}%0A`;
      if (clienteData.complemento) msg += `Comp: ${clienteData.complemento}%0A`;
      msg += `Bairro: ${clienteData.bairro || ''}%0A%0A`;
    }

    msg += `*💳 FORMA DE PAGAMENTO:*%0A`;
    msg += `${pagamentoMsg}%0A`;
    
    window.open(`https://wa.me/5511999999999?text=${msg}`, '_blank');
    setCarrinho({});
    setView('menu');
  };

  const ItemCard = ({ item, isPizza }) => {
    const qtd = carrinho[item.id] || 0;
    let ingNomes = isPizza && item.ingredientes ? item.ingredientes.map(i => insumos.find(x => x.id === i.insumoId)?.nome).filter(Boolean).join(', ') : "";

    return (
      <div className="rounded-xl border flex flex-col transition-colors overflow-hidden h-full" style={{ borderColor: qtd > 0 ? T.brick : T.border, background: qtd > 0 ? T.paperWarm : T.paper }}>
        {item.fotoUrl && (
          <div className="w-full h-48 bg-black/5 relative">
            <img src={item.fotoUrl} alt={item.nome} className="w-full h-full object-cover" />
            {qtd > 0 && <div className="absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center font-bold shadow-md" style={{ background: T.brick, color: T.paper }}>{qtd}</div>}
          </div>
        )}
        <div className="p-4 flex flex-col flex-1 gap-3">
          <div className="flex justify-between items-start gap-4 flex-1">
            <div>
              <h3 className="font-bold text-lg" style={{ fontFamily: "'Fraunces', serif", color: T.ink }}>{item.nome}</h3>
              {isPizza && ingNomes && <p className="text-xs mt-1 leading-snug" style={{ color: T.inkSoft, opacity: 0.8 }}>{ingNomes}</p>}
            </div>
            <div className="font-bold text-lg whitespace-nowrap" style={{ color: T.brick, fontFamily: "'Fraunces', serif" }}>{fmtBRL(item.precoVenda)}</div>
          </div>
          
          <div className="flex justify-end mt-2">
            {!lojaAberta ? (
              <span className="text-xs font-bold uppercase tracking-widest p-2" style={{ color: T.brick }}>Fechado</span>
            ) : qtd === 0 ? (
              <button onClick={() => updateCart(item.id, 1)} className="px-4 py-2 rounded-full text-sm font-bold flex items-center gap-1 transition-transform active:scale-95" style={{ background: T.brick, color: T.paper }}><Plus size={16} /> Adicionar</button>
            ) : (
              <div className="flex items-center gap-4 rounded-full px-2 py-1" style={{ background: T.paperDark }}>
                <button onClick={() => updateCart(item.id, -1)} className="p-2 rounded-full hover:bg-white text-red-700"><Minus size={16} /></button>
                <span className="font-bold w-4 text-center">{qtd}</span>
                <button onClick={() => updateCart(item.id, 1)} className="p-2 rounded-full hover:bg-white text-green-700"><Plus size={16} /></button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const updateEnd = (field, val) => setClienteData(prev => ({ ...prev, [field]: val }));

  const handleCepChange = async (val) => {
    let cep = val.replace(/\D/g, '');
    if (cep.length > 8) cep = cep.slice(0, 8);
    let formatted = cep;
    if (cep.length > 5) formatted = cep.slice(0, 5) + '-' + cep.slice(5);
    
    updateEnd('cep', formatted);

    if (cep.length === 8) {
      setCepStatus({ loading: true, error: '' });
      try {
        const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
        const data = await res.json();
        
        if (data.erro) {
          setCepStatus({ loading: false, error: 'CEP não encontrado ou inválido.' });
          updateEnd('rua', '');
          updateEnd('bairro', '');
          updateEnd('cidade', '');
        } else if (CIDADE_PERMITIDA && data.localidade.toLowerCase() !== CIDADE_PERMITIDA.toLowerCase()) {
          setCepStatus({ loading: false, error: `Desculpe, só fazemos entregas em ${CIDADE_PERMITIDA}.` });
          updateEnd('rua', '');
          updateEnd('bairro', '');
          updateEnd('cidade', data.localidade);
        } else {
          setCepStatus({ loading: false, error: '' });
          updateEnd('rua', data.logradouro || '');
          updateEnd('bairro', data.bairro || '');
          updateEnd('cidade', data.localidade || '');
          // Se encontrou com sucesso, o ideal seria focar no "numero" depois
        }
      } catch (err) {
        setCepStatus({ loading: false, error: 'Erro ao conectar aos Correios.' });
      }
    } else {
       setCepStatus({ loading: false, error: '' });
    }
  };

  return (
    <div className="min-h-screen pb-32" style={{ background: T.paper, color: T.ink, fontFamily: 'system-ui, sans-serif' }}>
      {/* Header Fixo */}
      <div className="pt-12 pb-6 px-6 text-center sticky top-0 z-10 shadow-sm" style={{ background: T.ink, color: T.paper }}>
        {view !== 'menu' && (
          <button onClick={() => setView(view === 'checkout' ? 'cart' : 'menu')} className="absolute left-4 top-14 p-2 rounded-full hover:bg-white/10 transition">
            <ArrowLeft size={24} />
          </button>
        )}
        <h1 className="text-3xl mb-1" style={{ fontFamily: "'Fraunces', serif" }}>Bella Casa</h1>
        <div className="flex flex-col items-center gap-2 mt-1">
          <p className="text-xs tracking-widest uppercase opacity-70" style={{ color: T.gold }}>Pizzaria Artesanal</p>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold tracking-widest uppercase border" style={{ borderColor: lojaAberta ? T.success + '50' : T.brick + '50', color: lojaAberta ? T.success : T.brick, background: lojaAberta ? T.success + '20' : T.brick + '20' }}>
            <span className="w-2 h-2 rounded-full" style={{ background: lojaAberta ? T.success : T.brick }}></span>
            {lojaAberta ? 'Aberto Agora' : 'Loja Fechada'}
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8">
        
        {/* VIEW: MENU */}
        {view === 'menu' && (
          <>
            <h2 className="text-2xl mb-6 flex items-center gap-2" style={{ fontFamily: "'Fraunces', serif", color: T.brick }}><Utensils size={24} /> Pizzas</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
              {pizzasDisponiveis.map(p => <ItemCard key={p.id} item={p} isPizza={true} />)}
            </div>
            {bebidasDisponiveis.length > 0 && (
              <>
                <h2 className="text-2xl mb-6 flex items-center gap-2 mt-8" style={{ fontFamily: "'Fraunces', serif", color: T.brick }}><Coffee size={24} /> Bebidas</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {bebidasDisponiveis.map(b => <ItemCard key={b.id} item={b} isPizza={false} />)}
                </div>
              </>
            )}
          </>
        )}

        {/* VIEW: CARRINHO */}
        {view === 'cart' && (
          <div className="max-w-xl mx-auto">
            <h2 className="text-2xl mb-6 flex items-center gap-2" style={{ fontFamily: "'Fraunces', serif", color: T.brick }}><ShoppingBag size={24} /> Seu Pedido</h2>
            
            <div className="bg-white rounded-xl border p-4 shadow-sm mb-6" style={{ borderColor: T.border }}>
              {Object.entries(carrinho).map(([id, qtd]) => {
                const item = getItem(id);
                if (!item) return null;
                return (
                  <div key={id} className="flex justify-between items-center py-4 border-b last:border-0" style={{ borderColor: T.border }}>
                    <div className="flex-1 pr-4">
                      <div className="font-bold">{item.nome}</div>
                      <div className="text-sm opacity-70">{fmtBRL(item.precoVenda)} cada</div>
                    </div>
                    <div className="flex items-center gap-3 bg-gray-50 rounded-full px-2 py-1 border">
                      <button onClick={() => updateCart(id, -1)} className="p-1 rounded-full text-red-700 hover:bg-white"><Minus size={14} /></button>
                      <span className="font-bold w-4 text-center text-sm">{qtd}</span>
                      <button onClick={() => updateCart(id, 1)} className="p-1 rounded-full text-green-700 hover:bg-white"><Plus size={14} /></button>
                    </div>
                    <div className="font-bold w-20 text-right ml-4" style={{ color: T.brick }}>
                      {fmtBRL(item.precoVenda * qtd)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-xl border p-4 shadow-sm mb-6 flex flex-col gap-2" style={{ borderColor: T.border }}>
              <label className="block text-sm font-bold mb-1 opacity-80" style={{ color: T.brick }}>📝 Alguma observação?</label>
              <textarea value={clienteData.observacoes || ''} onChange={e => updateEnd('observacoes', e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50 text-sm outline-none focus:ring-1" placeholder="Ex: Tirar cebola da pizza 1, mandar sachês extras..." rows="2" style={{ borderColor: T.border, '--tw-ring-color': T.brick }} />
            </div>

            <div className="bg-white rounded-xl border p-4 shadow-sm mb-6 flex flex-col gap-2 text-lg" style={{ borderColor: T.border }}>
               <div className="flex justify-between opacity-80"><span>Subtotal</span><span>{fmtBRL(subtotal)}</span></div>
               <div className="flex justify-between text-sm text-amber-600">
                  <span>Taxa de Entrega</span>
                  <span>{clienteData.bairro ? (taxaEntregaCalculada !== null ? fmtBRL(taxaEntregaCalculada) : "A combinar (WhatsApp)") : "Informe o CEP na próxima etapa"}</span>
               </div>
               <div className="flex justify-between font-bold text-xl pt-2 mt-2 border-t" style={{ color: T.brick }}>
                 <span>Total Parcial</span>
                 <span>{fmtBRL(subtotal + (taxaEntregaCalculada || 0))}</span>
               </div>
            </div>

            <button onClick={() => setView('menu')} className="w-full py-3 mb-4 rounded-xl border-2 font-bold text-center" style={{ borderColor: T.brick, color: T.brick }}>
               Adicionar mais itens
            </button>
            
            <button onClick={() => setView('checkout')} disabled={!lojaAberta} className="w-full py-4 rounded-xl font-bold text-center text-white shadow-lg text-lg flex justify-center items-center gap-2 transition-transform active:scale-95 disabled:opacity-50 disabled:scale-100 disabled:cursor-not-allowed" style={{ background: T.success }}>
               {lojaAberta ? <><ChevronRight size={20} /> Avançar para Entrega</> : "Loja Fechada no Momento"}
            </button>
          </div>
        )}

        {/* VIEW: CHECKOUT */}
        {view === 'checkout' && (
          <div className="max-w-xl mx-auto">
            
            <h2 className="text-2xl mb-6 flex items-center gap-2" style={{ fontFamily: "'Fraunces', serif", color: T.brick }}><User size={24} /> Seus Dados</h2>
            <div className="bg-white rounded-xl border p-4 shadow-sm mb-6 flex flex-col gap-4" style={{ borderColor: T.border }}>
              <div>
                <label className="block text-sm font-bold mb-1 opacity-80">WhatsApp (com DDD)</label>
                <div className="relative">
                  <Phone size={18} className="absolute left-3 top-3 opacity-50" />
                  <input type="tel" value={clienteData.telefone || ''} onChange={e => updateEnd('telefone', e.target.value)} onBlur={handlePhoneBlur} className="w-full pl-10 p-3 border rounded-lg bg-gray-50 text-lg" placeholder="(11) 99999-9999" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold mb-1 opacity-80">Seu Nome</label>
                <input type="text" value={clienteData.nome || ''} onChange={e => updateEnd('nome', e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50 text-lg" placeholder="Como devemos te chamar?" />
              </div>
            </div>

            <h2 className="text-2xl mb-6 flex items-center gap-2 mt-8" style={{ fontFamily: "'Fraunces', serif", color: T.brick }}><MapPin size={24} /> Como deseja receber?</h2>
            
            <div className="flex gap-4 mb-6">
              <button onClick={() => updateEnd('tipoPedido', 'entrega')} className={`flex-1 p-4 rounded-xl border-2 font-bold transition-colors ${clienteData.tipoPedido !== 'retirada' ? 'bg-[#F7F3EA]' : 'bg-white'}`} style={{ borderColor: clienteData.tipoPedido !== 'retirada' ? T.brick : T.border, color: clienteData.tipoPedido !== 'retirada' ? T.brick : T.ink }}>
                🛵 Entrega
              </button>
              <button onClick={() => updateEnd('tipoPedido', 'retirada')} className={`flex-1 p-4 rounded-xl border-2 font-bold transition-colors ${clienteData.tipoPedido === 'retirada' ? 'bg-[#F7F3EA]' : 'bg-white'}`} style={{ borderColor: clienteData.tipoPedido === 'retirada' ? T.brick : T.border, color: clienteData.tipoPedido === 'retirada' ? T.brick : T.ink }}>
                🏬 Retirar no Local
              </button>
            </div>

            {clienteData.tipoPedido !== 'retirada' && (
              <div className="bg-white rounded-xl border p-4 shadow-sm mb-6 flex flex-col gap-4" style={{ borderColor: T.border }}>
                <div>
                  <div className="flex justify-between items-end mb-1">
                    <label className="block text-sm font-bold opacity-80">CEP</label>
                    {cepStatus.loading && <span className="text-[10px] text-blue-600 font-bold uppercase animate-pulse">Buscando CEP...</span>}
                    {cepStatus.error && <span className="text-[10px] text-red-600 font-bold uppercase">{cepStatus.error}</span>}
                  </div>
                  <input type="text" value={clienteData.cep || ''} onChange={e => handleCepChange(e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50 text-lg font-mono tracking-widest" placeholder="00000-000" />
                </div>
                
                <div>
                  <label className="block text-sm font-bold mb-1 opacity-80">Rua / Avenida</label>
                  <input type="text" value={clienteData.rua || ''} onChange={e => updateEnd('rua', e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50" placeholder="Ex: Rua das Flores" />
                </div>
                <div className="flex gap-4">
                  <div className="flex-1">
                    <label className="block text-sm font-bold mb-1 opacity-80">Número</label>
                    <input type="text" value={clienteData.numero || ''} onChange={e => updateEnd('numero', e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50" placeholder="Ex: 123" />
                  </div>
                  <div className="flex-1">
                    <label className="block text-sm font-bold mb-1 opacity-80">Bairro</label>
                    <input type="text" value={clienteData.bairro || ''} onChange={e => updateEnd('bairro', e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50" placeholder="Ex: Centro" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1 opacity-80">Complemento (Opcional)</label>
                  <input type="text" value={clienteData.complemento || ''} onChange={e => updateEnd('complemento', e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50" placeholder="Apto, Bloco, etc." />
                </div>
              </div>
            )}

            <h2 className="text-2xl mb-6 flex items-center gap-2 mt-8" style={{ fontFamily: "'Fraunces', serif", color: T.brick }}><CreditCard size={24} /> Forma de Pagamento</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {['PIX', 'Crédito', 'Débito', 'Dinheiro'].map(metodo => (
                <button key={metodo} onClick={() => updateEnd('pagamento', metodo)} className={`p-4 rounded-xl border-2 font-bold text-center transition-colors ${clienteData.pagamento === metodo ? 'bg-[#F7F3EA]' : 'bg-white'}`} style={{ borderColor: clienteData.pagamento === metodo ? T.brick : T.border, color: clienteData.pagamento === metodo ? T.brick : T.ink }}>
                  {metodo}
                </button>
              ))}
            </div>

            {clienteData.pagamento === 'Dinheiro' && (
              <div className="bg-white rounded-xl border p-4 shadow-sm mb-6" style={{ borderColor: T.border }}>
                <label className="block text-sm font-bold mb-1 opacity-80">Troco para quantos reais?</label>
                <div className="flex items-center gap-2">
                  <span className="font-bold opacity-50">R$</span>
                  <input type="number" value={clienteData.troco || ''} onChange={e => updateEnd('troco', e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50 text-lg" placeholder="Ex: 100" />
                </div>
              </div>
            )}

            <div className="bg-white rounded-xl border p-4 shadow-sm mb-6 flex flex-col gap-2 text-lg" style={{ borderColor: T.border }}>
               <div className="flex justify-between text-sm opacity-80"><span>Subtotal</span><span>{fmtBRL(subtotal)}</span></div>
               <div className="flex justify-between text-sm text-amber-600">
                 <span>Taxa de Entrega {frete.taxaFixa ? '(Fixa)' : `(${clienteData.bairro || '?'})`}</span>
                 <span>{taxaEntregaCalculada !== null ? fmtBRL(taxaEntregaCalculada) : "A Combinar"}</span>
               </div>
               <div className="flex justify-between font-bold text-xl pt-2 mt-2 border-t" style={{ color: T.brick }}>
                 <span>Total a Pagar</span>
                 <span>{fmtBRL(subtotal + (taxaEntregaCalculada || 0))}</span>
               </div>
               {taxaEntregaCalculada === null && (
                 <p className="text-xs text-center opacity-60 mt-2">*A taxa de entrega será confirmada pelo atendente no WhatsApp.</p>
               )}
            </div>

            <button onClick={enviarPedido} 
                    disabled={!lojaAberta || !clienteData.nome || !clienteData.telefone || (clienteData.tipoPedido !== 'retirada' && (!clienteData.rua || !clienteData.numero || !clienteData.bairro))} 
                    className="w-full py-4 rounded-xl font-bold text-center text-white shadow-lg text-lg flex justify-center items-center gap-2 transition-transform active:scale-95 disabled:opacity-50 disabled:scale-100 disabled:cursor-not-allowed" style={{ background: T.success }}>
               <CheckCircle2 size={24} /> {lojaAberta ? "Enviar Pedido (WhatsApp)" : "Loja Fechada no Momento"}
            </button>
          </div>
        )}
      </div>

      {/* Floating Cart Button (Only on Menu view) */}
      {view === 'menu' && itensCarrinho > 0 && (
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-[#FDFBF7] via-[#FDFBF7]/90 to-transparent">
          <div className="max-w-5xl mx-auto">
            <button onClick={() => setView('cart')} className="w-full md:w-96 md:float-right py-4 px-6 rounded-2xl shadow-2xl flex items-center justify-between text-lg font-bold transition-transform active:scale-95" style={{ background: T.brick, color: T.paper }}>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <ShoppingBag size={24} />
                  <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full text-[11px] flex items-center justify-center bg-white text-red-800">{itensCarrinho}</span>
                </div>
                <span>Ver Carrinho</span>
              </div>
              <div className="flex items-center gap-2">
                <span>{fmtBRL(subtotal)}</span>
                <ChevronRight size={20} />
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
