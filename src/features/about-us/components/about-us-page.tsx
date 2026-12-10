import Image from "next/image";
import banner from "../assets/banner.svg";
import map from "../assets/map.svg";
import { AboutOrderJourney } from "./about-order-journey";
import { AboutTeamSection } from "./about-team-section";
import { aboutUsIntroduction, aboutUsSections } from "../content/about-us-content";

const paragraphClass = "text-justify text-mobile-body-s max-lg:leading-[1.9] text-neutral-900 lg:text-desktop-body-s";

export function AboutUsPage() {
  return <article dir="rtl" aria-labelledby="about-us-title" className="bg-neutral-50 px-4 pt-4 sm:px-6 lg:px-10 lg:pt-6">
    <div className="mx-auto max-w-[1440px]">
      <Image src={banner} width={1440} height={480}
        alt="از چین و امارات، تا انبار شما؛ ایران موبیکس همراه خرید، پرداخت، حمل و ترخیص کالا"
        className="block h-auto w-full" sizes="(max-width: 1536px) 100vw, 1440px"
        loading="eager" fetchPriority="high" />
      <div className="mt-6 space-y-6 lg:mt-10 lg:space-y-8">
        <section aria-labelledby="about-us-title">
          <h1 id="about-us-title" className="mb-3 text-mobile-h6 text-neutral-900 lg:mb-4 lg:text-desktop-h2">
            گاهی یک عکس برای شروع کافی‌ست...
          </h1>
          <div className="space-y-2">
            {aboutUsIntroduction.map(paragraph => <p key={paragraph} className={paragraphClass}>{paragraph}</p>)}
          </div>
        </section>
        {aboutUsSections.map((section, index) => <section key={section.title} aria-labelledby={"about-us-section-" + index}>
          <h2 id={"about-us-section-" + index} className="mb-2 text-mobile-label-l text-neutral-900 lg:text-desktop-label-l">
            {section.title}
          </h2>
          <div className="space-y-2">
            {section.paragraphs.map(paragraph => <p key={paragraph} className={paragraphClass}>{paragraph}</p>)}
          </div>
        </section>)}
      </div>
      <Image src={map} width={1440} height={654}
        alt="نقشه ایران موبیکس"
        className="mt-6 block h-auto w-full lg:mt-8"
        sizes="(max-width: 1536px) 100vw, 1440px" />
      <AboutOrderJourney />
    </div>
    <AboutTeamSection />
  </article>;
}
