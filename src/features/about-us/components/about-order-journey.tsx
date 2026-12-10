const steps = [
  {
    title: "تأمین و اعتبارسنجی",
    description: "مشخصات کالا، فروشنده و شرایط خرید را بررسی می‌کنیم.",
  },
  {
    title: "خرید و پرداخت",
    description: "با تأیید شما، سفارش را ثبت و مبلغ را به یوان یا درهم پرداخت می‌کنیم.",
  },
  {
    title: "انتخاب مسیر و حمل",
    description: "مسیر مناسب را با توجه به نوع بار، هزینه و زمان موردنظرتان پیشنهاد می‌دهیم.",
  },
  {
    title: "ترخیص و تحویل",
    description: "ترخیص و تحویل تا انبار معرفی‌شده شما را طبق توافق پیگیری می‌کنیم.",
  },
] as const;

export function AboutOrderJourney() {
  return <section aria-labelledby="about-order-journey" className="mx-auto mt-8 max-w-[1204px] lg:mt-10">
    <h2 id="about-order-journey" className="text-mobile-h6 text-neutral-900 lg:text-desktop-h2">مسیر سفارش شما</h2>
    <p className="mt-2 text-mobile-body-s max-lg:leading-7 text-neutral-800 lg:text-desktop-body-m">
      می‌توانید هر مرحله را جداگانه نیز به ما بسپارید.
    </p>
    <ol className="mt-6 grid grid-cols-1 gap-y-6 lg:mt-8 lg:grid-cols-4 lg:gap-x-12">
      {steps.map((step, index) => <li key={step.title}
        className="relative grid grid-cols-[40px_minmax(0,1fr)] items-start gap-x-4 before:absolute before:top-10 before:right-5 before:bottom-[-1.5rem] before:w-px before:bg-primary-100 before:content-[''] last:before:hidden lg:block lg:before:top-5 lg:before:bottom-auto lg:before:h-px lg:before:w-[calc(100%+3rem)]">
        <span aria-hidden="true" className="relative z-10 flex size-10 items-center justify-center rounded-full border border-primary-100 bg-neutral-50 text-mobile-caption text-primary-500 lg:text-desktop-caption">
          {(index + 1).toLocaleString("fa-IR", {minimumIntegerDigits: 2})}
        </span>
        <div className="lg:mt-4">
          <h3 className="text-mobile-label-l text-neutral-900 lg:text-desktop-h5">{step.title}</h3>
          <p className="mt-2 text-justify text-mobile-body-s max-lg:leading-[1.9] text-neutral-900 lg:text-desktop-body-s">{step.description}</p>
        </div>
      </li>)}
    </ol>
  </section>;
}
