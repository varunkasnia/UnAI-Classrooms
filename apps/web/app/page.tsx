import { HomeLanding } from "./components/home-landing";
import { PublicLanding } from "./components/public-landing/public-landing";

export default function Home() {
  return <HomeLanding fallback={<PublicLanding />} />;
}
