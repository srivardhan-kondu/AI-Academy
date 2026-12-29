/** Everything the public pages say about the programme. */

export type Item = { n?: number; title: string; text: string };
export type Week = { n: number; topic: string; items: Item[]; side: { title: string; text: string }[] };
export type Month = {
  n: 1 | 2 | 3;
  title: string;
  by: string;
  outcome: string;
  progress: string;
  /** Algorithm numbers taught this month, inclusive. */
  from: number;
  to: number;
  weeks: Week[];
};

const FEEDBACK = "One-to-one, with written feedback";
const APTITUDE = "Aptitude and speaking";

export const MONTHS: Month[] = [
  {
    n: 1,
    title: "Linear DSA and core SQL",
    by: "By week 4:",
    outcome: "write 8 algorithms without help, and join tables in SQL with confidence.",
    progress: "Algorithms 1 to 8 of 15",
    from: 1,
    to: 8,
    weeks: [
      {
        n: 1,
        topic: "Arrays and time complexity",
        items: [
          { n: 1, title: "Prefix sum", text: "Get the total of any range in one step, after a single pass." },
          { n: 2, title: "Two pointers", text: "Walk in from both ends and skip the double loop." },
        ],
        side: [
          { title: "SQL", text: "SELECT, WHERE, ORDER BY" },
          { title: APTITUDE, text: "Percentages, ratios; introducing yourself" },
        ],
      },
      {
        n: 2,
        topic: "Strings and hash maps",
        items: [
          { n: 3, title: "Sliding window", text: "Track the best stretch as it moves, without starting again." },
          { n: 4, title: "Hashing", text: "Remember what you have seen and find it instantly." },
        ],
        side: [
          { title: "SQL", text: "COUNT, SUM, GROUP BY, HAVING" },
          { title: APTITUDE, text: "Averages, profit and loss; two-minute talk" },
        ],
      },
      {
        n: 3,
        topic: "Searching and sorting",
        items: [
          { n: 5, title: "Binary search", text: "Cut the search space in half at every step." },
          { n: 6, title: "Merge sort", text: "Split, sort and join: the base of divide and conquer." },
        ],
        side: [
          { title: "SQL", text: "Inner, left and self joins" },
          { title: APTITUDE, text: "Time and work; group discussion" },
        ],
      },
      {
        n: 4,
        topic: "Stacks, queues, linked lists",
        items: [
          { n: 7, title: "Monotonic stack", text: "Find the next bigger or smaller value in one pass." },
          { n: 8, title: "Fast and slow pointers", text: "Catch loops and midpoints in a linked list." },
        ],
        side: [
          { title: "SQL", text: "Subqueries and EXISTS" },
          { title: "Mock interview 1", text: FEEDBACK },
        ],
      },
    ],
  },
  {
    n: 2,
    title: "Non-linear DSA, advanced SQL",
    by: "By week 8:",
    outcome: "handle trees, heaps and graphs, and write advanced SQL queries from scratch.",
    progress: "Algorithms 9 to 14 of 15",
    from: 9,
    to: 14,
    weeks: [
      {
        n: 5,
        topic: "Recursion",
        items: [
          { title: "Recursion", text: "The idea behind trees, graphs and dynamic programming." },
          { n: 9, title: "Backtracking", text: "Try a choice, undo it, and try the next one." },
        ],
        side: [
          { title: "SQL", text: "CTEs, CASE, dates and NULLs" },
          { title: APTITUDE, text: "Number series; explaining code aloud" },
        ],
      },
      {
        n: 6,
        topic: "Trees and search trees",
        items: [
          { n: 10, title: "Depth-first search", text: "Go all the way down one path before trying the next." },
          { n: 11, title: "Breadth-first search", text: "Go level by level to reach the goal in the fewest steps." },
        ],
        side: [
          { title: "SQL", text: "ROW_NUMBER, RANK, DENSE_RANK" },
          { title: APTITUDE, text: "Seating puzzles; group discussion" },
        ],
      },
      {
        n: 7,
        topic: "Heaps and graphs",
        items: [
          { n: 12, title: "Heap", text: "Keep the largest or smallest items ready at all times." },
          { n: 13, title: "Topological sort", text: "Put tasks in order when some depend on others." },
        ],
        side: [
          { title: "SQL", text: "LAG, LEAD, running totals" },
          { title: APTITUDE, text: "Probability, data charts; email writing" },
        ],
      },
      {
        n: 8,
        topic: "Shortest paths",
        items: [
          { n: 14, title: "Dijkstra's algorithm", text: "Find the cheapest route when every road has a cost." },
          { title: "Spot the algorithm", text: "Timed practice: name the right algorithm before you code." },
        ],
        side: [
          { title: "SQL", text: "Table design, keys, indexes" },
          { title: "Mock interview 2", text: FEEDBACK },
        ],
      },
    ],
  },
  {
    n: 3,
    title: "AI projects and interviews",
    by: "By week 12:",
    outcome: "all 15 algorithms, 2 AI projects on your GitHub and a full mock placement drive behind you.",
    progress: "Algorithm 15 of 15, then all 15 together",
    from: 15,
    to: 15,
    weeks: [
      {
        n: 9,
        topic: "Dynamic programming and AI basics",
        items: [
          { n: 15, title: "Dynamic programming", text: "Solve each small part once, save it, and build up the answer." },
          { title: "How AI models work", text: "Tokens, context and prompts that give reliable answers." },
        ],
        side: [
          { title: "Core CS", text: "OOP and database concepts" },
          { title: APTITUDE, text: "Reasoning sets; explaining your approach" },
        ],
      },
      {
        n: 10,
        topic: "AI project 1, built alone",
        items: [
          { title: "AI Resume Analyzer", text: "Upload a resume, compare it with a job, get clear fixes." },
          { title: "What you learn", text: "Calling an AI model from Python and using its output." },
        ],
        side: [
          { title: "Algorithms", text: "Timed mix of all 15" },
          { title: "Core CS", text: "Operating systems and networks" },
        ],
      },
      {
        n: 11,
        topic: "AI project 2, in a team of 3",
        items: [
          { title: "PDF Question Assistant", text: "Ask a question and get the answer from your own files." },
          { title: "What you learn", text: "Embeddings, vector search and RAG." },
        ],
        side: [
          { title: "SQL", text: "Timed mixed revision" },
          { title: "Career kit", text: "Resume, LinkedIn and GitHub" },
        ],
      },
      {
        n: 12,
        topic: "Placement week",
        items: [
          { title: "Company-style tests", text: "Aptitude, coding and SQL under real time limits." },
          { title: "Full mock drive", text: "Online test, technical round and HR round in one day." },
        ],
        side: [
          { title: "Mock interview 3", text: "Part of the drive, with written feedback" },
          { title: "Demo day", text: "Present both AI projects" },
        ],
      },
    ],
  },
];

export type Algorithm = { n: number; title: string; text: string; when: string; topic: string };

/** The 15 numbered algorithms, taken from the weekly plan so the two never disagree. */
export const ALGORITHMS: Algorithm[] = MONTHS.flatMap((m) =>
  m.weeks.flatMap((w) =>
    w.items.flatMap((i) =>
      i.n ? [{ n: i.n, title: i.title, text: i.text, when: `Month ${m.n}, week ${w.n}`, topic: w.topic[0].toLowerCase() + w.topic.slice(1) }] : [],
    ),
  ),
);

export const STEPS = [
  { title: "Learn it", text: "One algorithm at a time, until you can write it without help." },
  { title: "Spot it", text: "See a new question and know which algorithm fits." },
  { title: "Solve it live", text: "Code it against the clock and explain it like an interview." },
];

export const INCLUDED = [
  { title: "15 algorithms", text: "Arrays to dynamic programming" },
  { title: "SQL", text: "First query to window functions" },
  { title: "2 AI projects", text: "Built by you, on your GitHub" },
  { title: "3 mock interviews", text: "One-to-one, with written feedback" },
  { title: "Aptitude and speaking", text: "Reasoning to group discussion" },
  { title: "Career kit", text: "Resume, LinkedIn and GitHub" },
];

export const FEE_INCLUDES = ["15 algorithms", "SQL", "2 AI projects", "3 one-to-one mock interviews", "Aptitude and speaking", "Resume, LinkedIn and GitHub"];

export const QUESTIONS = [
  {
    q: "Why only 15 algorithms?",
    a: "You learn each one until you can write it without help. Then you practise looking at a new question and naming the algorithm that fits before you code.",
  },
  {
    q: "What happens in the mock interviews?",
    a: "You get 3, in weeks 4, 8 and 12, each with written feedback. The first two are one-to-one. The third is part of a full mock drive: online test, technical round and HR round in one day.",
  },
  {
    q: "Which AI projects will I build?",
    a: "An AI Resume Analyzer that you build alone, and a PDF Question Assistant that you build in a team of 3. Both go on your GitHub.",
  },
  {
    q: "Do I need to know coding first?",
    a: "Week 1 starts with arrays, time complexity and your first SQL query. If you are not sure you are ready, talk to us before you book.",
  },
];

/** Well-known campus recruiters. Not partners: keep the note under the list on the home page. */
export const COMPANIES = [
  {
    title: "IT services",
    text: "Expect aptitude, basic coding, SQL and a speaking round.",
    names: ["TCS", "Infosys", "Wipro", "Accenture", "Cognizant", "Capgemini", "HCLTech", "Tech Mahindra"],
  },
  {
    title: "Product companies",
    text: "Expect algorithm questions, solved live and explained aloud.",
    names: ["Amazon", "Microsoft", "Google", "Adobe", "Flipkart", "Zoho", "PhonePe", "Walmart"],
  },
];
