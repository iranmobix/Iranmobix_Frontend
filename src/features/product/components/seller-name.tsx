type SellerNameProps = { name: string; url?: string | null; className?: string };
export default function SellerName({ name, url, className = "" }: SellerNameProps) {
  let href: string | undefined;
  try {
    const parsed = new URL(url || "");
    href = ["https:", "http:"].includes(parsed.protocol) ? parsed.href : undefined;
  } catch { /* A missing seller URL leaves the name as plain text. */ }
  const classes = `min-w-0 text-neutral-800 ${className}`;
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" dir="auto" title={name}
      className={`relative z-10 pointer-events-auto ${classes}`}>{name}</a>
  ) : <span dir="auto" title={name} className={classes}>{name}</span>;
}
