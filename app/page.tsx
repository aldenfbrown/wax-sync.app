import DailyPracticeSection from "./components/daily-practice/DailyPracticeSection";
import Hero from "./components/hero/Hero";
import LessonsSection from "./components/lessons/LessonsSection";
import PracticeLab from "./components/practice-lab/PracticeLab";
import SiteFooter from "./components/site-footer/SiteFooter";
import SiteNav from "./components/site-nav/SiteNav";

export default function Home() {
  return (
    <main>
      <SiteNav />
      <Hero />
      <LessonsSection />
      <PracticeLab />
      <DailyPracticeSection />
      <SiteFooter />
    </main>
  );
}
