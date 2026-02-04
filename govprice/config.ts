
/**
 * CONFIGURAÇÕES DE API - GOV PRICE ENGINE PRO
 */

export const PROXY_PROVIDERS = [
  // Provedor 1: AllOrigins (Geralmente o mais rápido, mas requer limpeza de dados)
  (url: string) => `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
  // Provedor 2: CorsProxy.io (Transparente e estável)
  (url: string) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  // Provedor 3: Codetabs (Boa alternativa para firewalls)
  (url: string) => `https://proxy.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
  // Provedor 4: ThingProxy (Fallback clássico)
  (url: string) => `https://thingproxy.freeboard.io/fetch/${url}`
];

// Utilitário para envolver URL em proxy padrão
export const wrapProxy = (url: string) => PROXY_PROVIDERS[1](url); // Usando CorsProxy como padrão para discovery

export const GOV_BASE_URLS = {
  PNCP_PUBLICACAO: "https://pncp.gov.br/api/consulta/v1/contratacoes/publicacao",
  PNCP_ITENS: "https://pncp.gov.br/api/consulta/v1/contratacoes/itens",
  PNCP_SPEC: "https://pncp.gov.br/api/consulta/v3/api-docs",
  COMPRAS_SPEC: "https://dadosabertos.compras.gov.br/modulo-contratos/v1/api-docs",
};

export const MODALIDADES_ALVO = [
  { id: "10", nome: "Inexigibilidade" },
  { id: "8", nome: "Dispensa de Licitação" },
  { id: "6", nome: "Pregão" },
  { id: "1", nome: "Convite" },
  { id: "3", nome: "Concurso" },
  { id: "4", nome: "Tomada de Preços" }
];

export const AUDIT_KEYWORDS = [
  "teatral", "teatro", "espetáculo", "peça", "encenação", "artística", "cachê", "show", "apresentação", "musical"
];
