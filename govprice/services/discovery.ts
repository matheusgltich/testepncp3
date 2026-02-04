
import { GOV_BASE_URLS, wrapProxy } from '../config';

export const discoveryService = {
  discoverAll: async () => {
    console.group("🔍 Discovery: OpenAPI Specs");
    try {
      const pncpSpec = await fetch(wrapProxy(GOV_BASE_URLS.PNCP_SPEC)).then(r => r.json()).catch(() => null);
      const comprasSpec = await fetch(wrapProxy(GOV_BASE_URLS.COMPRAS_SPEC)).then(r => r.json()).catch(() => null);

      if (pncpSpec) console.log("✅ PNCP Spec Descoberto:", pncpSpec.info?.title);
      if (comprasSpec) console.log("✅ ComprasGov Spec Descoberto:", comprasSpec.info?.title);
    } catch (e) {
      console.warn("⚠️ Falha parcial na descoberta de specs.");
    }
    console.groupEnd();
  }
};
