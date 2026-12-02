import { CalculatingSection } from "@/features/calculating/components/calculating-section";
import { HeroSection } from "./hero/hero-section";
import { ProductSources } from "./product-sources/product-sources";
import { ServicesSection } from "./services/services-section";
import { TrustedCustomers } from "./trusted-customers/trusted-customers";
import { SalesExpertsSection } from "@/features/sales-experts/components/SalesExpertsSection";

import {
  LandingScrollSection,
  LandingScrollTransitions,
} from "./landing-scroll-transitions";

export function LandingPage() {
  return (
    <LandingScrollTransitions>
      <HeroSection />
      <LandingScrollSection tone="100">
        <ServicesSection />
      </LandingScrollSection>
      <LandingScrollSection tone="50">
        <TrustedCustomers />
      </LandingScrollSection>
      <LandingScrollSection tone="100">
        <ProductSources />
      </LandingScrollSection>
      <LandingScrollSection tone="50">
        <CalculatingSection />
      </LandingScrollSection>
      <LandingScrollSection tone="100">
        <SalesExpertsSection />
      </LandingScrollSection>
    </LandingScrollTransitions>
  );
}
