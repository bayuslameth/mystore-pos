import { requireSession } from "@/lib/auth/guards";
import { getPosTaxRatePercent } from "@/lib/config/pos";
import { getCategoryOptions } from "@/lib/services/category.service";
import { searchPosProducts } from "@/lib/services/pos.service";
import { KasirClient } from "@/components/kasir/KasirClient";

export default async function KasirPage() {
  await requireSession();

  const [initialProducts, categories, taxRatePercent] = await Promise.all([
    searchPosProducts({ limit: 24 }),
    getCategoryOptions(),
    Promise.resolve(getPosTaxRatePercent()),
  ]);

  return (
    <KasirClient
      initialProducts={initialProducts}
      categories={categories}
      taxRatePercent={taxRatePercent}
    />
  );
}
