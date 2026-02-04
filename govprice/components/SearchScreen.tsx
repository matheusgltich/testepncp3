
import React, { useState } from 'react';
import { Search, ShieldCheck, Info } from 'lucide-react';
import { SearchFilters } from '../types';

interface SearchScreenProps {
  onSearch: (filters: SearchFilters) => void;
}

const SearchScreen: React.FC<SearchScreenProps> = ({ onSearch }) => {
  const getToday = () => new Date().toISOString().split('T')[0];
  const getPeriodAgo = () => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 1);
    return d.toISOString().split('T')[0];
  };

  const [filters, setFilters] = useState<SearchFilters>({
    termo: 'Apresentação Teatral',
    uf: '',
    municipio: '',
    data_inicial: getPeriodAgo(),
    data_final: getToday(),
    cnpj_orgao: '',
    codigoModalidadeContratacao: 'all', // Padrão: Todas
    fontes: ['pncp'],
    tipos: ['publicacao']
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(filters);
  };

  return (
    <div className="max-w-4xl mx-auto mt-6 animate-in slide-in-from-bottom-8 duration-500">
      <div className="bg-white rounded-[3rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.14)] border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 p-12 text-white relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-5xl font-black tracking-tighter flex items-center gap-4">
              <ShieldCheck className="text-blue-500" size={44} />
              BUSCA DE PREÇOS
            </h2>
            <p className="text-slate-400 mt-4 font-bold uppercase tracking-[0.4em] text-[10px]">Auditoria Financeira na Base Nacional (PNCP)</p>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
        </div>

        <form onSubmit={handleSubmit} className="p-12 space-y-10">
          <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex justify-between">
              <span>Objeto da Pesquisa</span>
              <span className="text-blue-500">Dica: Use termos curtos</span>
            </label>
            <input 
              type="text" 
              placeholder="Ex: Teatro, Ar condicionado, Consultoria..."
              className="w-full p-8 bg-slate-50 border-2 border-slate-100 rounded-3xl text-3xl font-black text-slate-900 focus:border-blue-600 outline-none transition-all placeholder:text-slate-200"
              value={filters.termo}
              onChange={(e) => setFilters({...filters, termo: e.target.value})}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Modalidade de Contratação</label>
              <div className="relative">
                <select 
                  className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold text-slate-900 outline-none focus:border-blue-600 appearance-none cursor-pointer"
                  value={filters.codigoModalidadeContratacao}
                  onChange={(e) => setFilters({...filters, codigoModalidadeContratacao: e.target.value})}
                >
                  <option value="all">🔎 TODAS (Inexigibilidade + Dispensa + Pregão)</option>
                  <option value="10">10 - Inexigibilidade</option>
                  <option value="8">08 - Dispensa de Licitação</option>
                  <option value="6">06 - Pregão Eletrônico</option>
                  <option value="4">04 - Tomada de Preços</option>
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300">
                  ▼
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">UF do Órgão (Filtro Local)</label>
              <select 
                className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold text-slate-900 outline-none focus:border-blue-600"
                value={filters.uf}
                onChange={(e) => setFilters({...filters, uf: e.target.value})}
              >
                <option value="">🌎 BRASIL (TODOS OS ESTADOS)</option>
                {['AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS', 'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC', 'SE', 'SP', 'TO'].map(uf => (
                  <option key={uf} value={uf}>{uf}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest font-mono">📅 Período Inicial</label>
              <input type="date" className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold text-slate-900 focus:border-blue-600 outline-none" value={filters.data_inicial} onChange={(e) => setFilters({...filters, data_inicial: e.target.value})} />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest font-mono">📅 Período Final</label>
              <input type="date" className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold text-slate-900 focus:border-blue-600 outline-none" value={filters.data_final} onChange={(e) => setFilters({...filters, data_final: e.target.value})} />
            </div>
          </div>

          <div className="pt-6">
            <button type="submit" className="group w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-8 rounded-[2.5rem] text-2xl shadow-2xl transition-all active:scale-[0.98] flex items-center justify-center gap-4">
              <Search size={28} className="group-hover:scale-125 transition-transform" />
              BUSCAR REFERÊNCIAS DE PREÇO
            </button>
            <p className="text-center text-slate-400 text-[9px] font-black uppercase tracking-[0.3em] mt-6">
              Acesso direto via túneis de proxy distribuídos
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SearchScreen;
