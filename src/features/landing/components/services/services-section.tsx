import Image from "next/image";
import { ServicesReveal } from "./services-reveal";
import { ServicesCard } from "./services-card";
import { services } from "./services.data";

export function ServicesSection() {
  return (
    <ServicesReveal>
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-2.5 py-6 lg:gap-10 lg:px-[120px] lg:py-20">
        <h2
          data-service-reveal
          data-landing-motion="intro"
          className="text-mobile-h4 text-neutral-1000 lg:text-heading-lg text-center lg:font-semibold"
        >
          خدمات ما
        </h2>

        <div
          data-service-grid
          data-landing-grid
          className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-6"
        >
          {services.map((service) => (
            <ServicesCard
              key={service.title}
              icon={<Image src={service.icon} alt={service.title} />}
              title={service.title}
              description={service.description}
              mobileDescription={service.mobileDescription}
            />
          ))}
        </div>
      </div>
    </ServicesReveal>
  );
}
