import { BentoFeatures } from "./bento-features";
import { CommunityPricingFaq } from "./community-pricing-faq";
import { HeroSection } from "./hero-section";
import { HowItWorksSection } from "./how-it-works";
import { IsometricMetricsSection } from "./isometric-metrics";
import { MarqueeSection } from "./marquee-section";
import { PublicHeader } from "./public-header";

export function PublicLanding() {
  return (
    <div className="av-page">
      <PublicHeader />
      <main id="content">
        <HeroSection />
        <MarqueeSection />
        <BentoFeatures />
        <HowItWorksSection />
        <IsometricMetricsSection />
        <CommunityPricingFaq />
      </main>
    </div>
  );
}
