import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const PNCP_PUBLICACAO = "https://pncp.gov.br/api/consulta/v1/contratacoes/publicacao";

function toYYYYMMDD(s) {
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.replace(/-/g, "");
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) {
    const [dd, mm, yyyy] = s.split("/");
    return `${yyyy}${mm}${dd}`;
  }
  return s.replace(/\D/g, "");
}

app.get("/api/search", async (req, res) => {
  try {
    const term = (req.query.term || "").toString().trim();
    const uf = (req.query.uf || "").toString().trim().toUpperCase();
    const di = toYYYYMMDD((req.query.di || "").toString());
    const df = toYYYYMMDD((req.query.df || "").toString());
    const page = Math.max(1, parseInt(req.query.page || "1", 10));
    const size = Math.min(100, Math.max(1, parseInt(req.query.size || "20", 10)));
    const modalidade = (req.query.modalidade || "all").toString();

    if (!di || !df) {
      return res.status(400).json({ error: "Informe di e df (YYYY-MM-DD ou DD/MM/YYYY)." });
    }

    const MODS = ["10", "8", "6", "1"];
    const modalidades = modalidade === "all" ? MODS : [modalidade];

    const all = [];

    for (const modId of modalidades) {
      const params = new URLSearchParams({
        dataInicial: di,
        dataFinal: df,
        codigoModalidadeContratacao: modId,
        pagina: String(page),
        tamanhoPagina: String(size),
      });
      if (term) params.append("termo", term);
      if (uf) params.append("uf", uf);

      const url = `${PNCP_PUBLICACAO}?${params.toString()}`;
      const r = await fetch(url, { headers: { Accept: "application/json" } });
      if (!r.ok) continue;

      const j = await r.json();
      const data = Array.isArray(j?.data) ? j.data : [];
      all.push(...data);
    }

    const out = all.map((item) => {
      const controle = item.numeroControlePNCP || "";
      const valor = item.valorTotalHomologado || item.valorTotalEstimado || 0;
      const cnpj = item?.orgaoEntidade?.cnpj || "";
      const ano = item?.anoCompra || "";
      const seq = item?.sequencialCompra || "";

      return {
        source: "PNCP",
        numeroControlePNCP: controle,
        data: (item?.dataPublicacaoPncp || item?.dataAtualizacao || "").split("T")[0] || null,
        orgao: item?.orgaoEntidade?.razaoSocial || null,
        cnpj,
        uf: (item?.unidadeOrgao?.ufSigla || item?.orgaoEntidade?.uf || "").toUpperCase(),
        municipio: item?.unidadeOrgao?.municipioNome || null,
        objeto: item?.objetoCompra || null,
        valor,
        link:
          item?.linkSistemaOrigem ||
          (cnpj && ano && seq ? `https://pncp.gov.br/app/editais/${cnpj}/${ano}/${seq}` : null),
        auditLink: controle ? `https://pncp.gov.br/app/buscar?q=${encodeURIComponent(controle)}` : null,
      };
    });

    res.json({ meta: { page, size, total: out.length, modalidades }, data: out });
  } catch (e) {
    res.status(500).json({ error: "Falha no /api/search", details: String(e?.message || e) });
  }
});

app.get("/openapi.json", (req, res) => {
  res.json({
    openapi: "3.0.0",
    info: { title: "GovPrice Tool", version: "1.0.0" },
    paths: {
      "/api/search": {
        get: {
          summary: "Busca publicações no PNCP",
          parameters: [
            { name: "term", in: "query", schema: { type: "string" } },
            { name: "uf", in: "query", schema: { type: "string" } },
            { name: "di", in: "query", schema: { type: "string" }, required: true },
            { name: "df", in: "query", schema: { type: "string" }, required: true },
            { name: "page", in: "query", schema: { type: "integer", default: 1 } },
            { name: "size", in: "query", schema: { type: "integer", default: 20 } },
            { name: "modalidade", in: "query", schema: { type: "string", default: "all" } },
          ],
          responses: { "200": { description: "OK" } },
        },
      },
    },
  });
});

app.get("/", (req, res) => res.send("OK"));

app.listen(PORT, () => console.log(`OK: http://localhost:${PORT}`));
