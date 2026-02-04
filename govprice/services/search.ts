
import { PriceReference, SearchFilters, SourceSystem, EvidenceType } from '../types';
import { GOV_BASE_URLS, PROXY_PROVIDERS, AUDIT_KEYWORDS, MODALIDADES_ALVO } from '../config';

const getHeaders = () => ({
  'Accept': 'application/json',
  'X-Requested-With': 'XMLHttpRequest',
  'User-Agent': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${90 + Math.floor(Math.random() * 10)}.0.0.0 Safari/537.36`
});

const formatGovDate = (isoDate: string) => isoDate.replace(/-/g, "");

/**
 * Função de busca resiliente que tenta múltiplos proxies
 */
async function robustFetch(url: string, logCallback?: (msg: string) => void): Promise<any> {
  let lastError = null;

  for (const getProxyUrl of PROXY_PROVIDERS) {
    const proxyUrl = getProxyUrl(url);
    const proxyName = new URL(proxyUrl).hostname;

    try {
      if (logCallback) logCallback(`Tentando túnel: ${proxyName}...`);
      
      const response = await fetch(proxyUrl, { 
        headers: getHeaders(),
        mode: 'cors'
      });

      if (!response.ok) {
        if (logCallback) logCallback(`Túnel ${proxyName} retornou erro ${response.status}.`);
        continue;
      }

      const raw = await response.json();
      let data = raw.contents || raw;

      // Se for string (comum no AllOrigins), faz o parse manual
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch (e) {
          if (logCallback) logCallback(`Falha ao decodificar JSON do túnel ${proxyName}.`);
          continue;
        }
      }

      if (data && (data.data || Array.isArray(data))) {
        if (logCallback) logCallback(`Conexão estabelecida via ${proxyName}.`);
        return data;
      }
    } catch (e: any) {
      lastError = e;
      const errorMsg = e instanceof TypeError ? "Bloqueio de Rede/CORS" : e.message;
      if (logCallback) logCallback(`Falha no túnel ${proxyName}: ${errorMsg}`);
      continue;
    }
  }
  
  throw lastError || new Error("Todos os túneis de conexão falharam. O PNCP pode estar fora do ar ou bloqueando os proxies.");
}

export const executeSearch = async (filters: SearchFilters, logCallback?: (msg: string) => void): Promise<PriceReference[]> => {
  const di = formatGovDate(filters.data_inicial);
  const df = formatGovDate(filters.data_final);
  
  // Lista de modalidades a pesquisar
  const modalidades = filters.codigoModalidadeContratacao === "all" 
    ? MODALIDADES_ALVO.map(m => m.id)
    : [filters.codigoModalidadeContratacao];

  if (logCallback) logCallback(`Auditoria iniciada: Pesquisando em ${modalidades.length} modalidades.`);

  // Vamos buscar cada modalidade e unificar os resultados
  const allResults: any[] = [];
  
  for (const modId of modalidades) {
    const modNome = MODALIDADES_ALVO.find(m => m.id === modId)?.nome || modId;
    if (logCallback) logCallback(`Pesquisando modalidade: ${modNome}...`);

    const params = new URLSearchParams({
      dataInicial: di,
      dataFinal: df,
      codigoModalidadeContratacao: modId,
      pagina: "1",
      tamanhoPagina: "50"
    });

    if (filters.termo) params.append("termo", filters.termo);
    if (filters.uf) params.append("uf", filters.uf.toUpperCase());

    const url = `${GOV_BASE_URLS.PNCP_PUBLICACAO}?${params.toString()}`;
    
    try {
      const res = await robustFetch(url, logCallback);
      const items = res?.data || [];
      if (items.length > 0) {
        if (logCallback) logCallback(`Encontrados ${items.length} registros em ${modNome}.`);
        allResults.push(...items);
      }
    } catch (e) {
      if (logCallback) logCallback(`Aviso: Falha na modalidade ${modNome}.`);
      // Continua para a próxima modalidade
    }
  }

  // Filtragem local rigorosa e normalização
  const normalize = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const searchTerms = filters.termo.split(' ').filter(t => t.length > 2).map(normalize);

  return allResults
    .map(item => mapToPriceReference(item))
    .filter(item => {
      const desc = normalize(item.description);
      const orgao = normalize(item.org_name);
      
      // Deve conter pelo menos um dos termos da busca ou a descrição deve ser relevante
      const matchesSearch = searchTerms.length === 0 || searchTerms.some(term => desc.includes(term) || orgao.includes(term));
      
      // Deve ter um valor de preço (se não tiver preço, não serve para referência)
      const hasPrice = (item.unit_price || 0) > 0;

      return matchesSearch && hasPrice;
    });
};

function mapToPriceReference(item: any): PriceReference {
  const controle = item.numeroControlePNCP || "";
  // Busca o valor mais real possível (Homologado > Estimado)
  const valor = item.valorTotalHomologado || item.valorTotalEstimado || 0;
  const cnpj = item.orgaoEntidade?.cnpj || "";
  const ano = item.anoCompra || "";
  const seq = item.sequencialCompra || "";

  return {
    id: btoa(controle + (item.sequencialCompra || '')).substring(0, 16),
    source_system: SourceSystem.PNCP,
    evidence_type: EvidenceType.PUBLICACAO,
    relevant_date: item.dataPublicacaoPncp?.split('T')[0] || item.dataAtualizacao?.split('T')[0] || null,
    org_name: item.orgaoEntidade?.razaoSocial || "Órgão Público",
    org_cnpj: cnpj,
    uf: (item.unidadeOrgao?.ufSigla || item.orgaoEntidade?.uf || "").toUpperCase(),
    municipio: item.unidadeOrgao?.municipioNome || "",
    description: item.objetoCompra || "Sem descrição",
    unit: "UN",
    quantity: 1,
    unit_price: valor,
    total_price: valor,
    currency: "BRL",
    url_evidence: item.linkSistemaOrigem || (cnpj && ano && seq ? `https://pncp.gov.br/app/editais/${cnpj}/${ano}/${seq}` : ""),
    numeroControlePNCP: controle,
    modalidadeNome: item.modalidadeNome || "N/A",
    pncpAuditLink: `https://pncp.gov.br/app/buscar?q=${encodeURIComponent(controle)}`
  };
}
