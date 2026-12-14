import { Hero } from '@/components/Hero';
import { Categories, PopularCourses } from '@/components/Sections';
import { CtaBand, Footer, HowItWorks, Institutes, JobsPreview, RegistrationBand, Testimonials, WhyUs } from '@/components/Sections2';
import { getFeaturedInstitutes, getLatestJobs, getPopularCourses, getTestimonials } from '@/lib/content';
import { getSettings } from '@/lib/settings';
import { getContent } from '@/lib/pageContent';
import { filterOptions } from '@/lib/catalog';

// Always read fresh content from the database.
export const dynamic = 'force-dynamic';

export default async function Home() {
  const [s, c, opts, courses, institutes, jobs, testimonials] = await Promise.all([getSettings(), getContent(), filterOptions(), getPopularCourses(), getFeaturedInstitutes(), getLatestJobs(), getTestimonials()]);
  return (
    <main>
      <Hero image={s.hero_image} logo={s.logo_image} popular={courses.slice(0, 5).map((x) => x.title)} title={c.content_home_title} subtitle={c.content_home_subtitle} cities={opts.cities} />
      <Categories images={{ courses: s.cat_courses_image, jobs: s.cat_jobs_image, registration: s.cat_registration_image }} />
      <PopularCourses courses={courses} />
      <Institutes items={institutes} />
      <JobsPreview jobs={jobs} />
      <RegistrationBand image={s.registration_image} />
      <HowItWorks />
      <WhyUs />
      <Testimonials items={testimonials} />
      <CtaBand image={s.cta_image} />
      <Footer s={s} />
    </main>
  );
}
