import Link from "next/link";

type BreadcrumbItem = {
  label: string;
  href?: string;
};

type BreadcrumbProps = {
  items: BreadcrumbItem[];
  variant?: "default" | "product-detail";
};

const Breadcrumb = ({ items, variant = "default" }: BreadcrumbProps) => {
  const typography = "text-mobile-caption lg:text-desktop-body-s";
  const itemColor = "text-neutral-700 lg:text-neutral-800";
  const currentColor = "text-neutral-800 lg:text-neutral-900";
  const separatorColor = itemColor;
  return (
    <nav aria-label="مسیر صفحه" className="flex items-center gap-2">
      {items.map((item, index) => {
        const isLastItem = index === items.length - 1;
        const isCurrentPage = isLastItem && variant === "default";
        const color = isLastItem ? currentColor : itemColor;

        return (
          <div
            key={`${item.label}-${index}`}
            className="flex items-center gap-2"
          >
            {item.href && !isCurrentPage ? (
              <Link
                href={item.href}
                className={`${typography} ${color} hover:text-primary-700 transition-colors`}
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isCurrentPage ? "page" : undefined}
                className={`${typography} ${color}`}
              >
                {item.label}
              </span>
            )}

            {!isLastItem && (
              <span
                aria-hidden="true"
                className={`${typography} ${separatorColor}`}
              >
                /
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
};

export default Breadcrumb;
