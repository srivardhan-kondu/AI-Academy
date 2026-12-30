import { FEE_INCLUDES } from "@/content/programme";
import { FEE, batch, instructor, unconfirmed } from "@/lib/site";

export type FaqItem = { q: string; a: string };

/** Drops questions whose answer is not confirmed yet in lib/site.ts. */
const answered = (items: { q: string; a: string | null }[]) => items.filter((i): i is FaqItem => i.a !== null);

export const FAQ: { title: string; items: FaqItem[] }[] = [
  {
    title: "The course",
    items: answered([
      {
        q: "Why only 15 algorithms?",
        a: "You learn each one until you can write it without help. Then you practise looking at a new question and naming the algorithm that fits before you code.",
      },
      {
        q: "Which AI projects will I build?",
        a: "An AI Resume Analyzer that you build alone, and a PDF Question Assistant that you build in a team of 3. Both go on your GitHub.",
      },
      {
        q: "What happens in the mock interviews?",
        a: "You get 3, in weeks 4, 8 and 12, each with written feedback. The first two are one-to-one. The third is part of a full mock drive: online test, technical round and HR round in one day.",
      },
      { q: "Will this course get me a job?", a: "No course can promise you a job. You get 3 mock interviews, a full mock placement drive, and help with your resume, LinkedIn and GitHub. We are not partnered with any company." },
      { q: "Do I get a certificate?", a: unconfirmed.certificate },
    ]),
  },
  {
    title: "Joining",
    items: answered([
      { q: "Who can join?", a: "College students from first year to final year, and graduates. The booking form asks for your college and year of study." },
      {
        q: "Do I need to know coding first?",
        a: "Week 1 starts with arrays, time complexity and your first SQL query. If you are not sure you are ready, talk to us before you book.",
      },
      { q: "Can I attend a demo class?", a: unconfirmed.demoClass },
    ]),
  },
  {
    title: "Classes",
    items: answered([
      { q: "When are the classes?", a: `Classes run ${batch.classTime}, for 12 weeks. The next batch starts ${batch.startDate}.` },
      { q: "Are the classes live or recorded?", a: `Classes are live and online, with ${batch.seats} students in the whole batch.` },
      { q: "Who teaches the course?", a: `${instructor.name} is the instructor.` },
      { q: "Which language are the classes in?", a: unconfirmed.language },
      { q: "Can I watch a recording if I miss a class?", a: unconfirmed.recordings },
      { q: "How do I get my doubts answered?", a: unconfirmed.doubtSupport },
    ]),
  },
  {
    title: "Fee and booking",
    items: answered([
      { q: "How much does the course cost?", a: `${FEE} in total for all 3 months. It covers ${FEE_INCLUDES.slice(0, -1).join(", ")}, and help with your ${FEE_INCLUDES.at(-1)}.` },
      { q: "How do I pay?", a: "You pay online through PayU when you book. PayU shows the payment methods you can use." },
      { q: "What happens after I book?", a: `Your seat is booked once the payment goes through. Log in and open "My seat" to see your payment details, batch details and class link. The class link appears there before classes start.` },
      { q: "Can I get a refund?", a: `${batch.refundRule} Please check the syllabus and class timings, and ask us anything you are unsure about, before you pay.` },
      { q: "Do I get an invoice?", a: unconfirmed.invoice },
    ]),
  },
];

export const ALL_QUESTIONS = FAQ.flatMap((g) => g.items);

export const WHO_FOR = [
  "You are a college student or graduate preparing for placement tests and interviews.",
  `You can attend live online classes, ${batch.classTime}.`,
  "You want to write code yourself and explain it aloud, not only watch.",
];

export const WHO_NOT_FOR = [
  "You want a guaranteed job. No course can promise that.",
  "You cannot attend on weekday evenings.",
  "You are not sure yet and may want your money back. There are no refunds.",
];

