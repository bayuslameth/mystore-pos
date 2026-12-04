import LandingExperience, {
  type LandingCategory,
  type LandingProduct,
} from "@/components/landing/LandingExperience";
import { auth } from "@/lib/auth";
import { ROLES } from "@/lib/auth/roles";
import { prisma } from "@/lib/prisma";

export default async function HomePage() {
  const [session, productRows, productCount, categoryRows] = await Promise.all([
    auth(),
    prisma.product.findMany({
      where: { is_active: true },
      select: {
        id: true,
        category_id: true,
        code: true,
        name: true,
        image_url: true,
        price: true,
        stock: true,
        unit: true,
        category: {
          select: { name: true },
        },
      },
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
    }),
    prisma.product.count({ where: { is_active: true } }),
    prisma.category.findMany({
      where: { products: { some: { is_active: true } } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const products: LandingProduct[] = productRows.map((product) => ({
    id: product.id,
    category_id: product.category_id,
    category_name: product.category.name,
    code: product.code,
    name: product.name,
    image_url: product.image_url,
    price: Number(product.price),
    stock: Number(product.stock),
    unit: product.unit,
  }));
  const categories: LandingCategory[] = categoryRows;
  const destination = session?.user
    ? session.user.role === ROLES.KASIR
      ? "/kasir"
      : "/dashboard"
    : "/login";

  return (
    <LandingExperience
      products={products}
      categories={categories}
      productCount={productCount}
      destination={destination}
      isLoggedIn={Boolean(session?.user)}
      copyrightYear={new Date().getFullYear()}
    />
  );
}
