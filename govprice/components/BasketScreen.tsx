
import React, { useState } from 'react';
import { Trash2, FileDown, FileBarChart, Loader2, AlertCircle, ShoppingBasket } from 'lucide-react';
import { PriceReference, SearchFilters } from '../types';

interface BasketScreenProps {
  basket: PriceReference[];
  onRemove: (id: string) => void;
  filters: SearchFilters | null;
}

const BasketScreen: React.FC<BasketScreenProps> = ({ basket, onRemove, filters }) => {
  const [generating, setGenerating] = useState(false);

  if (basket.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-xl border border-dashed border-gray-300">
        <ShoppingBasket className="mx-auto text-gray-300 mb-4" size={48} />
        <p className="text-xl text-gray-500 font-bold">Sua cesta está vazia.</p>
        <p className="text-sm text-gray-400 mt-2">Pesquise e adicione itens para gerar seu relatório de preços.</p>
      </div>
    );
  }

  const generateReportHTML = (items: PriceReference[], searchFilters: SearchFilters | null) => {
    const prices = items.map(i => i.unit_price || 0).sort((a, b) => a - b);
    const avg = prices.reduce((a, b) => a + b, 0) / (prices.length || 1);
    const min = prices[0];
    const max = prices[prices.length - 1];

    return `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: sans-serif; padding: 40px; color: #1e293b; line-height: 1.5; }
          .header { border-bottom: 3px solid #0f172a; padding-bottom: 20px; margin-bottom: 30px; }
          .title { font-size: 24px; font-weight: bold; text-transform: uppercase; }
          .stats-grid { display: flex; gap: 20px; margin-bottom: 30px; }
          .stat-card { flex: 1; padding: 15px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; }
          .stat-label { font-size: 10px; font-weight: bold; color: #64748b; text-transform: uppercase; }
          .stat-value { font-size: 18px; font-weight: bold; margin-top: 5px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
          th { background: #0f172a; color: white; padding: 10px; text-align: left; text-transform: uppercase; font-size: 10px; }
          td { border-bottom: 1px solid #e2e8f0; padding: 12px 10px; }
          .link { color: #2563eb; text-decoration: none; font-size: 10px; font-weight: bold; word-break: break-all; }
          .footer { margin-top: 50px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 20px; }
          @media print { .no-print { display: none; } }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">Relatório de Referências de Preço</div>
          <div style="font-size: 12px; margin-top: 5px; color: #64748b;">
            Gerado em: ${new Date().toLocaleString('pt-BR')} | Pesquisa: ${searchFilters?.termo || 'N/A'}
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">Quantidade</div>
            <div class="stat-value">${items.length} evidências</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Preço Médio</div>
            <div class="stat-value">R$ ${avg.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Mínimo / Máximo</div>
            <div class="stat-value">R$ ${min.toLocaleString('pt-BR')} / R$ ${max.toLocaleString('pt-BR')}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th width="15%">Fonte / UF</th>
              <th width="25%">Órgão / Data</th>
              <th width="45%">Objeto / Descrição</th>
              <th width="15%" style="text-align:right">Valor (R$)</th>
            </tr>
          </thead>
          <tbody>
            ${items.map(item => `
              <tr>
                <td>
                  <b style="color:#2563eb">${item.source_system.toUpperCase()}</b><br/>
                  ${item.uf} - ${item.municipio}
                </td>
                <td>
                  <b>${item.org_name}</b><br/>
                  ${item.relevant_date ? new Date(item.relevant_date).toLocaleDateString('pt-BR') : 'N/A'}
                </td>
                <td>
                  ${/* Renamed description_raw to description to match PriceReference */ (item.description || '').substring(0, 300)}...<br/>
                  <br/>
                  <a href="${item.url_evidence}" class="link">URL: ${item.url_evidence}</a>
                </td>
                <td style="text-align:right; font-weight:bold; white-space:nowrap;">
                  ${(item.unit_price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="footer">
          Este documento é uma consolidação de dados abertos governamentais para fins de orçamentação e auditoria.<br/>
          ID Verificação: ${Math.random().toString(36).substring(2, 15).toUpperCase()}
        </div>
      </body>
      </html>
    `;
  };

  const handleGeneratePDF = async () => {
    setGenerating(true);
    let success = false;
    
    // Tenta backend primeiro
    try {
      const response = await fetch('http://localhost:3000/api/export/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ basket, filters }),
        signal: AbortSignal.timeout(5000)
      });

      if (response.ok) {
        const html = await response.text();
        const win = window.open('', '_blank');
        if (win) {
          win.document.write(html);
          win.document.close();
          win.print();
          success = true;
        }
      }
    } catch (e) {
      console.warn("Backend não respondeu para PDF. Usando gerador local.");
    }

    // Fallback: Gerador Local no Frontend
    if (!success) {
      const html = generateReportHTML(basket, filters);
      const win = window.open('', '_blank');
      if (win) {
        win.document.write(html);
        win.document.close();
        // Pequeno delay para garantir que o renderizador do browser processou o HTML
        setTimeout(() => win.print(), 500);
      } else {
        alert("O bloqueador de pop-ups impediu a abertura do relatório.");
      }
    }
    
    setGenerating(false);
  };

  const calculateStats = (items: PriceReference[]) => {
    const prices = items.map(i => Number(i.unit_price || 0)).filter(p => p > 0).sort((a, b) => a - b);
    if (prices.length === 0) return { min: 0, max: 0, avg: 0, median: 0, count: 0 };
    
    const sum = prices.reduce((a, b) => a + b, 0);
    const avg = sum / prices.length;
    const min = prices[0];
    const max = prices[prices.length - 1];
    const median = prices.length % 2 === 0 
      ? (prices[prices.length/2 - 1] + prices[prices.length/2]) / 2 
      : prices[Math.floor(prices.length/2)];

    return { min, max, avg, median, count: items.length };
  };

  const stats = calculateStats(basket);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900">Cesta de Referências</h2>
          <p className="text-slate-500 font-medium">Consolidando {basket.length} evidências para o relatório oficial.</p>
        </div>
        <div className="flex gap-3">
          <button 
            disabled={generating}
            className="flex items-center gap-2 px-6 py-3 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition font-black text-sm shadow-sm disabled:opacity-50"
            onClick={() => alert('Exportação CSV em desenvolvimento.')}
          >
            <FileDown size={18} /> CSV
          </button>
          <button 
            onClick={handleGeneratePDF}
            disabled={generating}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition font-black text-sm shadow-[0_10px_20px_-5px_rgba(37,99,235,0.4)] disabled:opacity-50"
          >
            {generating ? <Loader2 size={18} className="animate-spin" /> : <FileBarChart size={18} />}
            {generating ? 'GERANDO...' : 'GERAR RELATÓRIO PDF'}
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl border-2 border-slate-100 shadow-sm">
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Média Aritmética</div>
          <div className="text-xl font-black text-slate-900">R$ {stats.avg.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="bg-white p-6 rounded-2xl border-2 border-slate-100 shadow-sm">
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Mediana</div>
          <div className="text-xl font-black text-slate-900">R$ {stats.median.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="bg-white p-6 rounded-2xl border-2 border-emerald-50 shadow-sm">
          <div className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Menor Preço</div>
          <div className="text-xl font-black text-emerald-700">R$ {stats.min.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="bg-white p-6 rounded-2xl border-2 border-red-50 shadow-sm">
          <div className="text-[10px] font-black text-red-600 uppercase tracking-widest mb-1">Maior Preço</div>
          <div className="text-xl font-black text-red-700">R$ {stats.max.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
        </div>
      </div>

      {/* Item List */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900 text-white">
            <tr className="text-[10px] font-black uppercase tracking-widest">
              <th className="p-5">Referência / Origem</th>
              <th className="p-5">Órgão Público</th>
              <th className="p-5 text-right">Valor Praticado</th>
              <th className="p-5 text-center">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {basket.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50 transition">
                <td className="p-5">
                  <div className="font-black text-blue-600 uppercase text-[10px] mb-1">{item.source_system}</div>
                  {/* Renamed description_raw to description to match PriceReference interface */}
                  <div className="text-slate-900 font-bold text-sm line-clamp-2">{item.description}</div>
                </td>
                <td className="p-5">
                  <div className="text-slate-800 font-bold text-sm truncate max-w-[250px]">{item.org_name}</div>
                  <div className="text-[10px] text-slate-400 font-black uppercase mt-1">CNPJ: {item.org_cnpj} | {item.uf}</div>
                </td>
                <td className="p-5 text-right whitespace-nowrap">
                  <div className="font-black text-slate-900 text-lg">R$ {(item.unit_price || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase">Data: {item.relevant_date ? new Date(item.relevant_date).toLocaleDateString('pt-BR') : 'N/A'}</div>
                </td>
                <td className="p-5 text-center">
                  <button 
                    onClick={() => onRemove(item.id)}
                    className="p-3 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                    title="Remover da Cesta"
                  >
                    <Trash2 size={20} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-blue-900 text-white p-6 rounded-2xl flex items-start gap-4 shadow-lg">
        <AlertCircle className="text-blue-400 shrink-0" size={24} />
        <div>
          <h4 className="font-black text-lg uppercase tracking-tight">Rastreabilidade e Auditoria</h4>
          <p className="text-blue-100 text-sm mt-1 leading-relaxed">
            Todas as referências selecionadas possuem links diretos para os portais oficiais. Ao gerar o PDF, os links serão impressos e ficarão ativos no documento para validação futura por órgãos de controle (TCU/TCE).
          </p>
        </div>
      </div>
    </div>
  );
};

export default BasketScreen;
