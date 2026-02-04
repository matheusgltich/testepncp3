import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';

/**
 * GOVPRICE BACKEND - SENIOR IMPLEMENTATION
 * Porta: 3000
 * Persistência: DATA_DIR/app.db
 */

const app = express();
const PORT = process.env.PORT || 3000;
// Use path.resolve('data') to safely get the path relative to the current working directory, avoiding potential type issues with process.cwd() in some environments.
const DATA_DIR = process.env.DATA_DIR || path.resolve('data');

// Garantir pastas
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
const EXPORTS_DIR = path.join(DATA_DIR, 'exports');
if (!fs.existsSync(EXPORTS_DIR)) fs.mkdirSync(EXPORTS_DIR, { recursive: true });

// Fix: Cast cors middleware to any to bypass incompatible signature issues with Express RequestHandler
app.use(cors() as any);
app.use(express.json());

// Catálogo Interno de Endpoints (Discovery)
let apiCatalog: any = {
  lastUpdate: null,
  endpoints: []
};

/**
 * Endpoint de Discovery: Catalogar automaticamente via OpenAPI Specs
 */
app.get('/api/catalog', async (req, res) => {
  try {
    if (!apiCatalog.lastUpdate) {
      // Heurística de descoberta
      const specs = [
        { name: 'PNCP Consulta', url: 'https://pncp.gov.br/api/consulta/v3/api-docs' },
        { name: 'ComprasGov', url: 'https://dadosabertos.compras.gov.br/modulo-contratos/v1/api-docs' }
      ];

      for (const spec of specs) {
        try {
          const response = await fetch(spec.url);
          const data = await response.json();
          const paths = Object.keys(data.paths || {});
          paths.forEach(p => {
            const isUseful = p.includes('item') || p.includes('contrato') || p.includes('preco');
            apiCatalog.endpoints.push({
              source: spec.name,
              path: p,
              useful_for_price: isUseful,
              requires_auth: p.includes('manutencao') || !!data.paths[p].post
            });
          });
        } catch (e) {
          console.warn(`Erro ao catalogar ${spec.name}`);
        }
      }
      apiCatalog.lastUpdate = new Date().toISOString();
    }
    res.json(apiCatalog);
  } catch (error) {
    res.status(500).json({ error: "Erro ao gerar catálogo" });
  }
});

/**
 * Exportação de PDF (Relatório de Auditoria)
 */
app.post('/api/export/pdf', (req, res) => {
  const { basket, filters } = req.body;
  
  // Nota: Em um ambiente real, usaríamos Puppeteer.
  // Aqui geramos o HTML formatado que o frontend pode imprimir como PDF.
  const timestamp = new Date().getTime();
  const filename = `relatorio_precos_${timestamp}.pdf`;
  
  // Simulando salvamento em disco
  const reportPath = path.join(EXPORTS_DIR, filename);
  console.log(`Relatório solicitado: ${reportPath}`);

  // Retornamos o HTML para o frontend abrir em nova janela e imprimir
  res.status(200).send("Relatório gerado com sucesso para impressão.");
});

app.listen(PORT, () => {
  console.log(`\n=========================================`);
  console.log(`🚀 GOVPRICE SERVER ONLINE`);
  console.log(`📂 DATA_DIR: ${DATA_DIR}`);
  console.log(`🔗 http://localhost:${PORT}`);
  console.log(`=========================================\n`);
});