"use client";

import { useLayoutEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import crystalCargo from "../../assets/iranmobix-crystal-cargo.webp";
import styles from "./hero.module.css";

export function HeroSection() {
  const heroRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const hero = heroRef.current;
    const header = document.querySelector("header");
    if (!hero || !header) return;

    const fitToHeader = () => {
      hero.style.setProperty(
        "--hero-header-size",
        `${header.getBoundingClientRect().height}px`,
      );
    };

    fitToHeader();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", fitToHeader);
      return () => window.removeEventListener("resize", fitToHeader);
    }

    const observer = new ResizeObserver(fitToHeader);
    observer.observe(header);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={heroRef}
      className={styles.hero}
      dir="rtl"
      aria-labelledby="landing-hero-title"
    >
      <div className={styles.layout}>
        <div className={styles.copy}>
          <h1
            id="landing-hero-title"
            className="text-mobile-h3 text-neutral-1000 lg:text-desktop-h1 lg:text-primary-1000"
          >
            واردات کالا از چین و امارات
          </h1>
          <p className="text-mobile-body-m lg:text-desktop-h5 text-neutral-900">
            تأمین، خرید، حمل و ترخیص از چین و امارات تا تحویل مطمئن کالا در مقصد
            با همراهی تیم متخصص
          </p>
          <Link
            className={`${styles.cta} bg-primary-700 text-mobile-label-m hover:bg-primary-800 lg:text-desktop-body-l text-neutral-50`}
            href="/contact-us"
          >
            شروع واردات
            <ArrowLeft aria-hidden="true" size="1em" strokeWidth={1.6} />
          </Link>
        </div>

        <div className={styles.visual}>
          <Image
            src={crystalCargo}
            alt="کره زمین، هواپیما، کشتی باری، کانتینر و کامیون با نمای کریستالی"
            className={styles.artwork}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1440px) 52vw, 750px"
            fetchPriority="high"
            loading="eager"
          />
        </div>
      </div>
    </section>
  );
}
