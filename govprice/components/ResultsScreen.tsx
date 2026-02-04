
import React from 'react';
// Added AlertCircle to the imports from lucide-react
import { ExternalLink, ShoppingCart, MapPin, Calendar, Landmark, FileCheck, Search, AlertCircle } from 'lucide-react';
import { PriceReference } from '../types';

interface ResultsScreenProps {
  results: PriceReference[];
  loading: boolean;
  onAddToBasket: (item: PriceReference) => void;
  basketIds: string[];
  // Added optional filters prop to match usage in App.tsx
  filters?: any;
}

const ResultsScreen: React.FC<ResultsScreenProps> = ({ results, loading, onAddToBasket, basketIds }) => {
  const formatCurrency = (val: number | null) => val?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end px-2">
        <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">
          {results.length} Registros Encontrados
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-5">
        {results.map((item) => (
          <div key={item.id} className="bg-white rounded-3xl border-2 border-slate-100 p-6 flex flex-col md:flex-row gap-6 hover:border-blue-500 transition-all shadow-sm">
            <div className="flex-1">
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-[10px] font-black uppercase">
                  {item.modalidadeNome || 'Contratação'}
                </span>
                <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-[10px] font-black flex items-center gap-1">
                  <FileCheck size={12} /> {item.numeroControlePNCP}
                </span>
                <span className="bg-slate-50 text-slate-500 px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-1">
                  <Calendar size={12} /> {item.relevant_date}
                </span>
                <span className="bg-slate-50 text-slate-500 px-3 py-1 rounded-full text-[10px] font-bold flex items-center gap-1">
                  <MapPin size={12} /> {item.uf} - {item.municipio}
                </span>
              </div>

              <h3 className="text-lg font-black text-slate-900 mb-2 uppercase flex items-center gap-2">
                <Landmark size={18} className="text-blue-600" />
                {item.org_name}
              </h3>
              
              <p className="text-slate-600 text-sm font-medium bg-slate-50 p-4 rounded-2xl italic">
                "{item.description}"
              </p>
              
              <div className="mt-3 text-[10px] font-bold text-slate-400 uppercase">
                CNPJ Órgão: {item.org_cnpj}
              </div>
            </div>

            <div className="md:w-72 flex flex-col justify-between bg-slate-50 p-5 rounded-2xl border border-slate-100">
              <div className="text-center md:text-right mb-4">
                <div className="text-[10px] font-black text-blue-600 uppercase mb-1">Valor Homologado/Estimado</div>
                <div className="text-3xl font-black text-slate-900 tracking-tighter">
                  {formatCurrency(item.unit_price)}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button 
                  onClick={() => onAddToBasket(item)}
                  disabled={basketIds.includes(item.id)}
                  className={`col-span-2 flex items-center justify-center gap-2 py-3 rounded-xl text-[10px] font-black uppercase transition-all ${basketIds.includes(item.id) ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-900 text-white hover:bg-blue-600'}`}
                >
                  <ShoppingCart size={16} /> {basketIds.includes(item.id) ? 'Cesta' : 'Add Cesta'}
                </button>
                <a 
                  href={item.pncpAuditLink} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  title="Verificar no PNCP Oficial"
                  className="flex items-center justify-center p-3 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-600 transition-all"
                >
                  <Search size={20} />
                </a>
              </div>
            </div>
          </div>
        ))}
        {results.length === 0 && !loading && (
          <div className="p-20 text-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
            {/* AlertCircle now imported correctly */}
            <AlertCircle size={48} className="mx-auto text-slate-300 mb-4" />
            <h3 className="text-xl font-black text-slate-400 uppercase">Nenhum registro encontrado</h3>
            <p className="text-slate-400 text-sm mt-2">Tente ampliar o período ou mudar a modalidade.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultsScreen;
