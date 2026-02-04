
export enum SourceSystem {
  PNCP = 'pncp',
  COMPRASGOV = 'comprasgov'
}

export enum EvidenceType {
  CONTRATO = 'contrato',
  ATA_ARP = 'ata_arp',
  CONTRATACAO_AVISO = 'contratacao_aviso',
  ITEM = 'item',
  PUBLICACAO = 'publicacao'
}

export interface PriceReference {
  id: string;
  source_system: SourceSystem;
  evidence_type: EvidenceType;
  relevant_date: string | null;
  org_name: string;
  org_cnpj: string;
  uf: string;
  municipio: string;
  description: string;
  unit: string;
  quantity: number | null;
  unit_price: number | null;
  total_price: number | null;
  currency: string;
  url_evidence: string;
  // Campos de Auditoria
  numeroControlePNCP?: string;
  modalidadeNome?: string;
  pncpAuditLink?: string;
}

export interface SearchFilters {
  termo: string;
  uf: string;
  municipio: string;
  data_inicial: string;
  data_final: string;
  cnpj_orgao: string;
  codigoModalidadeContratacao: string; // Obrigatório para auditoria PNCP
  fontes: string[];
  tipos: string[];
}
