
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

const USER_AGENT = "GovPriceAudit/1.5 (Worker Proxy; Auditor Service)";

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS });

    const url = new URL(request.url);

    // 1. Health Check Rigoroso
    if (url.pathname === "/health") {
      return new Response(JSON.stringify({ ok: true, ts: Date.now() }), { headers: CORS_HEADERS });
    }

    // 2. Busca Unificada com Cache API do Cloudflare
    if (url.pathname === "/search") {
      const cache = caches.default;
      let cachedResponse = await cache.match(request);
      if (cachedResponse) return cachedResponse;

      const term = url.searchParams.get("term") || "";
      const di = url.searchParams.get("di") || ""; 
      const df = url.searchParams.get("df") || "";
      const uf = url.searchParams.get("uf") || "";
      const page = url.searchParams.get("page") || "1";

      try {
        // Promise.all com Fail-Fast explícito
        const [pncpResults, comprasResults] = await Promise.all([
          fetchPNCPWithRetry(term, di, df, page, uf),
          fetchComprasWithRetry(term, di, df, page, uf)
        ]);

        const combined = [...pncpResults, ...comprasResults];
        
        // Deduplicação por URL de Evidência Auditável
        const unique = Array.from(new Map(combined.map(item => [item.url_evidence, item])).values());

        // Ordenação por Relevância (term na descrição) e Recência
        unique.sort((a, b) => {
          const scoreA = (a.description || "").toLowerCase().includes(term.toLowerCase()) ? 10 : 0;
          const scoreB = (b.description || "").toLowerCase().includes(term.toLowerCase()) ? 10 : 0;
          const dateA = new Date(a.relevant_date || 0).getTime();
          const dateB = new Date(b.relevant_date || 0).getTime();
          return (scoreB + dateB) - (scoreA + dateA);
        });

        const responseData = {
          meta: { page: parseInt(page), size: unique.length, total: null },
          items: unique
        };

        const response = new Response(JSON.stringify(responseData), { 
          headers: { 
            ...CORS_HEADERS, 
            "Cache-Control": "public, max-age=600", // 10 minutos
            "X-Gov-Cache": "MISS"
          } 
        });

        // Grava no cache do Cloudflare
        ctx.waitUntil(cache.put(request, response.clone()));
        return response;

      } catch (e) {
        return new Response(JSON.stringify({ 
          error: "Falha na consulta oficial", 
          source_error: e.message 
        }), { status: 502, headers: CORS_HEADERS });
      }
    }

    return new Response(JSON.stringify({ error: "Endpoint não encontrado" }), { status: 404, headers: CORS_HEADERS });
  }
};

async function fetchPNCPWithRetry(term, di, df, page, uf, retries = 1) {
  const dIni = di.replace(/-/g, ""); 
  const dFim = df.replace(/-/g, "");
  const url = `https://pncp.gov.br/api/consulta/v1/contratos?dataInicial=${dIni}&dataFinal=${dFim}&termo=${encodeURIComponent(term)}&pagina=${page}&tamanhoPagina=25`;

  try {
    const res = await fetchWithTimeout(url);
    if (!res.ok) throw new Error(`PNCP falhou (${res.status})`);
    const json = await res.json();
    return (json.data || [])
      .filter(i => !uf || (i.unidadeOrgao?.uf || i.orgaoEntidade?.uf || "").toUpperCase() === uf.toUpperCase())
      .map(normalizePNCP);
  } catch (e) {
    if (retries > 0) return fetchPNCPWithRetry(term, di, df, page, uf, retries - 1);
    throw new Error(`Upstream PNCP indisponível: ${e.message}`);
  }
}

async function fetchComprasWithRetry(term, di, df, page, uf, retries = 1) {
  // Conforme Manual de Dados Abertos Compras.gov.br
  const url = `https://dadosabertos.compras.gov.br/modulo-contratos/v1/1_consultarContratos?dataInicial=${di}&dataFinal=${df}&pagina=${page}&tamanhoPagina=50`;
  
  try {
    const res = await fetchWithTimeout(url);
    if (!res.ok) throw new Error(`ComprasGov falhou (${res.status})`);
    const json = await res.json();
    
    // Filtragem local rigorosa de termo e UF
    return (json.data || [])
      .filter(item => {
        const desc = (item.objeto || "").toLowerCase();
        const matchTerm = !term || desc.includes(term.toLowerCase());
        const matchUF = !uf || (item.ufOrgao || "").toUpperCase() === uf.toUpperCase();
        return matchTerm && matchUF;
      })
      .map(normalizeCompras);
  } catch (e) {
    if (retries > 0) return fetchComprasWithRetry(term, di, df, page, uf, retries - 1);
    throw new Error(`Upstream Compras.gov.br indisponível: ${e.message}`);
  }
}

function normalizePNCP(item) {
  const cnpj = item.orgaoEntidade?.cnpj || "";
  const data = item.dataAssinatura || item.dataPublicacao || null;
  const ano = data ? new Date(data).getFullYear() : "";
  const seq = item.sequencialContrato || "";
  const id = btoa(`pncp-${cnpj}-${ano}-${seq}`).substring(0, 16);

  return {
    id,
    source_system: "pncp",
    evidence_type: "contrato",
    relevant_date: data ? data.split('T')[0] : null,
    org_name: item.orgaoEntidade?.razaoSocial || "",
    org_cnpj: cnpj,
    uf: (item.unidadeOrgao?.uf || item.orgaoEntidade?.uf || "").toUpperCase(),
    municipio: item.unidadeOrgao?.municipioNome || "",
    description: item.objetoContrato || "",
    unit: "",
    quantity: null,
    unit_price: null,
    total_price: item.valorTotalOriginal || item.valorTotal || null,
    currency: "BRL",
    url_evidence: `https://pncp.gov.br/app/contratos/${cnpj}/${ano}/${seq}`
  };
}

function normalizeCompras(item) {
  const cnpj = item.cnpjOrgao || "";
  const id = btoa(`comprasgov-${cnpj}-${item.numeroContrato || Date.now()}`).substring(0, 16);
  return {
    id,
    source_system: "comprasgov",
    evidence_type: "contrato",
    relevant_date: item.dataAssinatura ? item.dataAssinatura.split('T')[0] : null,
    org_name: item.nomeOrgao || "",
    org_cnpj: cnpj,
    uf: (item.ufOrgao || "").toUpperCase(),
    municipio: item.municipioOrgao || "",
    description: item.objeto || "",
    unit: "",
    quantity: null,
    unit_price: null,
    total_price: item.valorTotal || null,
    currency: "BRL",
    url_evidence: item.linkContrato || `https://www.comprasnet.gov.br/livre/Contratos/consulta_contratos.asp?cnpj=${cnpj}`
  };
}

async function fetchWithTimeout(url) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 15000); // 15s timeout
  try {
    return await fetch(url, {
      headers: { "User-Agent": USER_AGENT, "Accept": "application/json" },
      signal: controller.signal
    });
  } finally {
    clearTimeout(id);
  }
}
