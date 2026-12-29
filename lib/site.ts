/**
 * Facts about the batch. A `null` value shows as a highlighted [PLACEHOLDER] on the
 * site, so fill these in before you start taking real bookings.
 */
export const site = {
  org: "MCC Foundation",
  name: "Placement Accelerator",
  tagline: "Master 15 algorithms, not 1,500 LeetCode questions.",
  description:
    "A 3-month programme that gets you ready for placement tests and interviews. You learn 15 algorithms, SQL, aptitude and speaking, and build 2 AI projects.",
};

export const batch = {
  /** The amount charged. Every price on the site comes from this number. */
  feeRupees: 4500,
  seats: 30,
  startDate: "18 January 2027" as string | null,
  classTime: "Monday to Friday, 7 pm to 9 pm",
  where: "Online" as string | null,
  /** 10-digit Indian WhatsApp number. */
  whatsapp: "6302771540",
  email: "contact@srivardhan.net",
  refundRule: null as string | null,
};

export const FEE = `₹${batch.feeRupees.toLocaleString("en-IN")}`;

/** Opens WhatsApp with the first message already typed. */
export const WHATSAPP_URL = `https://wa.me/91${batch.whatsapp}?text=${encodeURIComponent("Hi, need to know more about the course.")}`;
