import type { ReactNode } from "react";
import styles from "./login-layout.module.css";

export default function LoginLayout({ children }: { children: ReactNode }) {
  return <main className={styles.page} dir="rtl">
    <div className={styles.card}>{children}</div>
  </main>;
}
