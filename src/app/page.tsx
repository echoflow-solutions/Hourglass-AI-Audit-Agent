import { AboutBuilder } from '@/components/landing/AboutBuilder';
import { BackgroundAnimation } from '@/components/landing/BackgroundAnimation';
import { DemoPreview } from '@/components/landing/DemoPreview';
import { Features } from '@/components/landing/Features';
import { Footer } from '@/components/landing/Footer';
import { Hero } from '@/components/landing/Hero';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { Nav } from '@/components/landing/Nav';
import { ProblemSection } from '@/components/landing/ProblemSection';
import { StatsBar } from '@/components/landing/StatsBar';
import { VideoDemo } from '@/components/landing/VideoDemo';

export default function HomePage() {
  return (
    <>
      <BackgroundAnimation />
      <main className="relative z-10 min-h-screen overflow-x-hidden">
        <Nav />
        {/* Hero zone — content vertically centered in the viewport so
            slack is split evenly above and below, and the next section
            stays cleanly off-screen until the user scrolls. */}
        <div className="flex min-h-screen flex-col justify-center gap-6 md:gap-10">
          <Hero />
          <StatsBar />
        </div>
        <ProblemSection />
        <HowItWorks />
        <Features />
        <DemoPreview />
        <VideoDemo />
        <AboutBuilder />
        <Footer />
      </main>
    </>
  );
}
