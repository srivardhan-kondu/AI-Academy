/**
 * Facts about the course. Every page, the FAQ, the structured data, llms.txt and the
 * share image read from this file, so a change here changes them all.
 */

/** ISO date of the first class. */
const STARTS_ON = "2027-01-18";
const startDay = (month: "long" | "short") =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month, year: "numeric", timeZone: "UTC" }).format(new Date(STARTS_ON));

export const batch = {
  /** The amount charged. Every price on the site comes from this number. */
  feeRupees: 4500,
  seats: 30,
  startsOn: STARTS_ON,
  startDate: startDay("long") as string | null,
  startDateShort: startDay("short"),
  classTime: "Monday to Friday, 7 pm to 9 pm IST",
  /** The same class time, for structured data. */
  schedule: { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], from: "19:00", to: "21:00", timezone: "Asia/Kolkata", weeks: 12 },
  where: "Online" as string | null,
  /** 10-digit Indian WhatsApp number. */
  whatsapp: "6302771540",
  email: "contact@srivardhan.net",
  refundRule: "No refunds.",
};

export const FEE = `₹${batch.feeRupees.toLocaleString("en-IN")}`;

export const site = {
  org: "MCC Foundation",
  name: "Placement Accelerator",
  headline: "Live DSA Placement Course — Master 15 Algorithms, Not 1,500 LeetCode Questions",
  summary:
    `Placement Accelerator is a 3-month live online DSA course for placements in India. You learn 15 core algorithms, SQL, aptitude and speaking, build 2 AI projects, and give 3 mock interviews. ` +
    `The batch is limited to ${batch.seats} students, classes run ${batch.classTime}, the fee is ${FEE} for all 3 months, and the next batch starts ${batch.startDate}.`,
};

export const instructor = {
  name: "Kondu Srivardhan Rao",
  /** e.g. "AI Engineer & Educator". Shown on the site and in the About page title once set. */
  role: null as string | null,
  /** One provable credential per line. */
  credentials: [] as string[],
  /** A file in /public, e.g. "/instructor.jpg" (square, at least 600 x 600). */
  photo: null as string | null,
  /** Public profiles, e.g. { label: "LinkedIn", url: "https://www.linkedin.com/in/..." }. */
  profiles: [] as { label: string; url: string }[],
};

/**
 * Not confirmed yet. While a value is `null` the site says nothing about it. Write each
 * one as a full sentence: it appears in the course facts and as the answer in the FAQ.
 */
export const unconfirmed = {
  language: null as string | null,
  certificate: null as string | null,
  recordings: null as string | null,
  doubtSupport: null as string | null,
  demoClass: null as string | null,
  invoice: null as string | null,
  city: null as string | null,
  responseTime: null as string | null,
};

/** Opens WhatsApp with the first message already typed. */
export const WHATSAPP_URL = `https://wa.me/91${batch.whatsapp}?text=${encodeURIComponent("Hi, need to know more about the course.")}`;
