import styles from "./remittance-page.module.css";

const steps = ["ورود/ثبت‌نام", "ثبت درخواست", "بررسی و اعلام نرخ توسط کارشناسان", "پرداخت و بارگذاری رسید", "تأیید پرداخت و بسته شدن حواله"];

export default function RemittanceProgress({ currentStep }: { currentStep: number }) {
  return <nav aria-label="مراحل ثبت حواله" className={styles.progress}>
    <ol>{steps.map((step, index) => <li key={step} data-complete={index < currentStep}
      aria-current={index === currentStep ? "step" : undefined} className={index <= currentStep ? styles.activeStep : ""}>
      <span className={index < currentStep ? styles.completeDot : styles.dot} aria-hidden="true" />
      <span>{step}</span>
    </li>)}</ol>
  </nav>;
}
