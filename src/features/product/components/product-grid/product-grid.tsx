import type { ProductMobileCurrency } from "../product-card/product-mobile-card";
import type {
  Product,
  ProductDataIssue,
} from "../../types/domain/product.types";
import ProductCard from "../product-card/product-card";
import styles from "./product-grid.module.css";

type ProductGridProps = {
  products: Product[];
  mobileCurrency?: ProductMobileCurrency;
  discoveryMobile?: boolean;
  onProductDetailsClick?: (product: Product) => void;
  getProductDetailsLink?: (product: Product) => string | undefined;
  openingProductId?: number | null;
  productDataIssues?: ReadonlyMap<number, ProductDataIssue[]>;
};

const ProductGrid = ({
  products,
  mobileCurrency,
  discoveryMobile = false,
  onProductDetailsClick,
  getProductDetailsLink,
  openingProductId,
  productDataIssues,
}: ProductGridProps) => {
  const renderProduct = (product: Product) => (
    <div key={product.id} className={styles.cell}>
      <ProductCard
        product={product}
        detailsHref={getProductDetailsLink?.(product)}
        mobileLayout
        discoveryMobile={discoveryMobile}
        mobileCurrency={mobileCurrency}
        onDetailsClick={
          onProductDetailsClick
            ? () => onProductDetailsClick(product)
            : undefined
        }
        detailsPending={openingProductId === product.id}
        detailsDisabled={openingProductId != null}
        dataIssues={productDataIssues?.get(product.id)}
      />
    </div>
  );

  return (
    <section className={discoveryMobile ? undefined : styles.catalog} dir="rtl">
      <div
        className={`${styles.grid} grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] lg:gap-4`}
      >
        {products.map(renderProduct)}
      </div>
    </section>
  );
};

export default ProductGrid;
