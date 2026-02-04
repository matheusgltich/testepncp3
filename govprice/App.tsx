
import React, { useState, useEffect } from 'react';
import { Search, ShoppingBasket, ShieldCheck, Database, LayoutGrid, Info, AlertCircle, Terminal } from 'lucide-react';
import SearchScreen from './components/SearchScreen';
import ResultsScreen from './components/ResultsScreen';
import BasketScreen from './components/BasketScreen';
import { PriceReference, SearchFilters } from './types';
import { executeSearch } from './services/search';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'search' | 'results' | 'basket'>('search');
  const [results, setResults] = useState<PriceReference[]>([]);
  const [basket, setBasket] = useState<PriceReference[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<{message: string, type: 'error' | 'info'} | null>(null);
  const [lastFilters, setLastFilters] = useState<SearchFilters | null>(null);
  const [debugLog, setDebugLog] = useState<string[]>([]);

  const addLog = (msg: string) => setDebugLog(prev => [...prev.slice(-8), `[${new Date().toLocaleTimeString()}] ${msg}`]);

  useEffect(() => {
    const saved = localStorage.getItem('gov_price_basket');
    if (saved) setBasket(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('gov_price_basket', JSON.stringify(basket));
  }, [basket]);

  const handleSearch = async (filters: SearchFilters) => {
    setIsSearching(true);
    setError(null);
    setResults([]);
    setLastFilters(filters);
    setDebugLog([]);
    addLog(`Iniciando busca para: "${filters.termo}"`);
    
    try {
      const data = await executeSearch(filters, addLog);
      addLog(`Auditoria concluída. ${data.length} registros filtrados.`);
      
      if (data && data.length > 0) {
        setResults(data);
        setActiveTab('results');
      } else {
        setError({ 
          message: `Nenhum registro encontrado para "${filters.termo}". Dica: Tente usar apenas a palavra "Teatro" e selecione "Dispensa de Licitação" ou "Inexigibilidade" no campo Modalidade.`, 
          type: 'info' 
        });
      }
    } catch (e: any) {
      console.error(e);
      addLog(`ERRO: ${e.message}`);
      setError({ 
        message: `Falha na conexão: Os servidores do governo estão recusando a conexão via proxy. Tente mudar o termo ou a modalidade. Detalhe: ${e.message}`, 
        type: 'error' 
      });
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="bg-slate-900 text-white p-4 shadow-xl sticky top-0 z-50">
        <div className="container mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck size={28} className="text-blue-500" />
            <h1 className="text-xl font-black tracking-tighter">GOVPRICE <span className="text-blue-500">PRO</span></h1>
          </div>
          
          <nav className="flex gap-1 bg-white/5 p-1 rounded-xl">
            <button onClick={() => setActiveTab('search')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${activeTab === 'search' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-white/10'}`}>
              <Search size={14} /> Busca
            </button>
            <button onClick={() => setActiveTab('results')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase transition-all ${activeTab === 'results' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-white/10'}`}>
              <LayoutGrid size={14} /> Resultados ({results.length})
            </button>
            <button onClick={() => setActiveTab('basket')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase transition-all relative ${activeTab === 'basket' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-white/10'}`}>
              <ShoppingBasket size={14} /> Cesta ({basket.length})
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 container mx-auto p-4 md:p-8 max-w-6xl">
        {error && (
          <div className={`mb-6 p-6 rounded-2xl border-l-8 flex gap-4 shadow-xl animate-in slide-in-from-top-4 ${error.type === 'error' ? 'bg-red-50 border-red-500 text-red-800' : 'bg-blue-50 border-blue-500 text-blue-800'}`}>
            {error.type === 'error' ? <AlertCircle size={24} className="shrink-0"/> : <Info size={24} className="shrink-0"/>}
            <div>
              <p className="text-sm font-black uppercase tracking-tight mb-1">{error.type === 'error' ? 'Erro de Sistema' : 'Aviso de Auditoria'}</p>
              <p className="text-sm font-bold opacity-80">{error.message}</p>
            </div>
          </div>
        )}

        {isSearching ? (
          <div className="py-20 flex flex-col items-center">
            <div className="relative mb-12">
              <div className="w-24 h-24 border-8 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
              <ShieldCheck className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-600" size={32} />
            </div>
            <h2 className="text-2xl font-black text-slate-800 animate-pulse uppercase tracking-tight">Escaneando Base Nacional...</h2>
            
            <div className="mt-12 w-full max-w-xl bg-slate-900 rounded-3xl p-6 font-mono text-xs text-emerald-400 shadow-2xl border border-white/10">
              <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3 text-white/50">
                <div className="flex items-center gap-2">
                  <Terminal size={14} /> 
                  <span className="font-bold tracking-widest text-[10px]">INTERNAL_AUDIT_LOG</span>
                </div>
                <div className="flex gap-1">
                  <div className="w-2 h-2 rounded-full bg-red-500/50"></div>
                  <div className="w-2 h-2 rounded-full bg-amber-500/50"></div>
                  <div className="w-2 h-2 rounded-full bg-emerald-500/50"></div>
                </div>
              </div>
              <div className="space-y-2 h-40 overflow-hidden flex flex-col justify-end">
                {debugLog.map((log, i) => (
                  <div key={i} className="flex gap-2 opacity-80 border-l-2 border-emerald-500/20 pl-3">
                    <span className="text-emerald-500/40 shrink-0">[{i}]</span>
                    <span className="truncate">{log}</span>
                  </div>
                ))}
                <div className="animate-pulse flex gap-2">
                   <span className="text-emerald-500/40">[{debugLog.length}]</span>
                   <span>Aguardando resposta do servidor...</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'search' && <SearchScreen onSearch={handleSearch} />}
            {activeTab === 'results' && <ResultsScreen results={results} loading={false} onAddToBasket={(item) => setBasket(prev => [...prev, item])} basketIds={basket.map(i => i.id)} filters={lastFilters} />}
            {activeTab === 'basket' && <BasketScreen basket={basket} onRemove={(id) => setBasket(prev => prev.filter(i => i.id !== id))} filters={lastFilters} />}
          </>
        )}
      </main>
    </div>
  );
};

export default App;
