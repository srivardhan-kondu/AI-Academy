import Link from "next/link";
import { InfoPage, InfoSection } from "@/components/info-page";
import { InstructorDetails } from "@/components/instructor";
import { STEPS } from "@/content/programme";
import { pageMetadata } from "@/lib/pages";
import { organizationSchema, personSchema } from "@/lib/schema-org";
import { batch, instructor, site } from "@/lib/site";

export const metadata = pageMetadata("/about");

export default function AboutPage() {
  return (
    <InfoPage
      path="/about"
      title={instructor.name}
      intro={`${instructor.name} teaches ${site.name}, a 3-month live online DSA course for placements, run by ${site.org}.`}
      schema={[organizationSchema(), personSchema()]}
    >
      <InstructorDetails />
      <InfoSection title="The idea behind the course">
        <p>Many students try to solve as many coding questions as they can. This course does the opposite. You learn 15 algorithms well enough to write each one without help, then you practise spotting which one a new question needs.</p>
        <p>Next to the algorithms you learn SQL, aptitude and speaking, because placement tests ask for those too. In the last month you build 2 AI projects for your GitHub.</p>
      </InfoSection>
      <InfoSection title="How you learn each algorithm">
        {STEPS.map((s) => <p key={s.title}><strong>{s.title}.</strong> {s.text}</p>)}
      </InfoSection>
      <InfoSection title="The batch">
        <p>There are {batch.seats} students in the whole batch. Classes are live and online, {batch.classTime}. The next batch starts {batch.startDate}.</p>
        <p>See the <Link className="link" href="/syllabus">week-by-week DSA and SQL syllabus</Link>, or read more about the <Link className="link" href="/">live DSA placement course</Link>.</p>
      </InfoSection>
    </InfoPage>
  );
}
