/** Sample exams so a new instructor can see results in a minute, before uploading their own. Invented for VARIA. */
import type { Exam } from "./types";

export interface SampleExam {
  id: string;
  label: string;
  blurb: string;
  exam: Exam;
}

const algebra: Exam = {
  title: "College Algebra — Unit 2 Quiz",
  course: "MAC 1105 College Algebra (sample)",
  instructions: "Answer every question. Show your work on the worked problem. Calculators allowed.",
  questions: [
    {
      id: "q1", type: "multiple_choice", points: 2, skill: "Solve a linear equation in one variable", difficulty: "easy",
      stem: "Solve for x: 3x − 7 = 11",
      choices: [{ text: "x = 6", correct: true }, { text: "x = 4/3", correct: false }, { text: "x = 18", correct: false }, { text: "x = −6", correct: false }],
    },
    {
      id: "q2", type: "numeric", points: 2, skill: "Find the slope of a line through two points", difficulty: "easy",
      stem: "What is the slope of the line through (2, 5) and (6, 13)?",
      numeric: { answer: 2, tolerance: 0 }, modelAnswer: "(13 − 5) / (6 − 2) = 8 / 4 = 2",
    },
    {
      id: "q3", type: "true_false", points: 1, skill: "Recognize whether a relation is a function", difficulty: "easy",
      stem: "The set of points {(1, 2), (2, 3), (1, 4)} represents a function.",
      choices: [{ text: "True", correct: false }, { text: "False", correct: true }],
    },
    {
      id: "q4", type: "fill_blank", points: 2, skill: "Evaluate a function at a given input", difficulty: "easy",
      stem: "If f(x) = x² − 4x + 1, then f(3) = ____.",
      answers: ["-2", "−2"],
    },
    {
      id: "q5", type: "multiple_answers", points: 3, skill: "Identify the zeros of a factored quadratic", difficulty: "medium",
      stem: "Select ALL zeros of g(x) = (x − 5)(2x + 3).",
      choices: [{ text: "x = 5", correct: true }, { text: "x = −3/2", correct: true }, { text: "x = −5", correct: false }, { text: "x = 3/2", correct: false }],
    },
    {
      id: "q6", type: "matching", points: 3, skill: "Match a function's equation to its graph shape", difficulty: "medium",
      stem: "Match each function to the shape of its graph.",
      pairs: [{ left: "y = 2x + 1", right: "A straight line" }, { left: "y = x² − 3", right: "A U-shaped parabola" }, { left: "y = |x|", right: "A V shape" }],
    },
    {
      id: "q7", type: "problem", points: 5, skill: "Model a real situation with a linear function and use it", difficulty: "medium",
      stem: "A phone plan costs $25 a month plus $0.10 per text message. (a) Write a function C(t) for the monthly cost of t texts. (b) How many texts can you send if your bill must stay at or under $40?",
      modelAnswer: "(a) C(t) = 25 + 0.10t. (b) 25 + 0.10t ≤ 40 → 0.10t ≤ 15 → t ≤ 150 texts. Full credit: correct function, correct inequality or equation, and the answer 150 with units.",
    },
  ],
};

const nursing: Exam = {
  title: "Fundamentals of Nursing — Midterm (excerpt)",
  course: "NUR 1020 Fundamentals of Nursing (sample)",
  instructions: "Choose the best answer. Round dosage answers to one decimal place.",
  questions: [
    {
      id: "q1", type: "numeric", points: 2, skill: "Calculate a tablet dose from an order and the available strength", difficulty: "medium",
      stem: "The provider orders metoprolol 75 mg by mouth. The tablets available are 50 mg each. How many tablets will the nurse give?",
      numeric: { answer: 1.5, tolerance: 0 }, modelAnswer: "75 mg ÷ 50 mg per tablet = 1.5 tablets",
    },
    {
      id: "q2", type: "multiple_choice", points: 2, skill: "Prioritize care using airway, breathing, circulation", difficulty: "medium",
      stem: "A nurse receives report on four clients. Which client should the nurse see first?",
      choices: [
        { text: "A client after surgery with a respiratory rate of 8 and difficult to arouse", correct: true },
        { text: "A client with a fever of 38.3 °C (101 °F) who is asking for a blanket", correct: false },
        { text: "A client with pain rated 6 of 10 who is due for medication in 30 minutes", correct: false },
        { text: "A client who needs discharge teaching about a new medication", correct: false },
      ],
    },
    {
      id: "q3", type: "multiple_answers", points: 3, skill: "Select correct infection-control actions for contact precautions", difficulty: "medium",
      stem: "A client is on contact precautions. Which actions are correct? Select all that apply.",
      choices: [
        { text: "Wear a gown and gloves when entering the room", correct: true },
        { text: "Use dedicated equipment, such as a stethoscope, for this client", correct: true },
        { text: "Place the client in a negative-pressure room", correct: false },
        { text: "Perform hand hygiene after removing gloves", correct: true },
        { text: "Wear an N95 respirator for all care", correct: false },
      ],
    },
    {
      id: "q4", type: "case", points: 5, skill: "Recognize and respond to a change in a client's condition", difficulty: "hard",
      stem: "Mr. R., 68, is two days after hip surgery. At 0800 his vital signs were normal. At 1100 he is restless, his heart rate is 118, respiratory rate 26, and oxygen saturation 89% on room air. He says, \"I can't catch my breath.\" Describe what the nurse should do first and why, and what information the nurse should report to the provider.",
      modelAnswer: "First: stay with the client, raise the head of the bed, apply oxygen per protocol, and reassess airway, breathing and circulation (suspect pulmonary embolism after orthopedic surgery). Call the rapid response team or provider promptly. Report using SBAR: sudden onset, vital signs trend from 0800 to 1100, SpO2 89%, surgery two days ago, actions taken. Full credit: an immediate safety/oxygenation action, a correct priority rationale, and a structured report.",
    },
    {
      id: "q5", type: "true_false", points: 1, skill: "Apply the rights of medication administration", difficulty: "easy",
      stem: "It is acceptable to give a medication prepared by another nurse if the label looks correct.",
      choices: [{ text: "True", correct: false }, { text: "False", correct: true }],
    },
  ],
};

const hospitality: Exam = {
  title: "Food Safety & Sanitation — Final (excerpt)",
  course: "FSS 1240 Food Safety (sample)",
  instructions: "Answer all questions. Temperatures are in °F.",
  questions: [
    {
      id: "q1", type: "multiple_choice", points: 2, skill: "Apply safe cold-holding temperatures", difficulty: "easy",
      stem: "A line cook checks a cold well holding sliced tomatoes. Which reading means the food is held safely?",
      choices: [{ text: "38 °F", correct: true }, { text: "45 °F", correct: false }, { text: "50 °F", correct: false }, { text: "60 °F", correct: false }],
    },
    {
      id: "q2", type: "numeric", points: 2, skill: "Calculate food cost percentage", difficulty: "medium",
      stem: "A dish costs $4.20 in ingredients and sells for $14.00. What is its food cost percentage?",
      numeric: { answer: 30, tolerance: 0.5 }, modelAnswer: "4.20 ÷ 14.00 × 100 = 30%",
    },
    {
      id: "q3", type: "short_answer", points: 4, skill: "Explain how to prevent cross-contamination during prep", difficulty: "medium",
      stem: "A prep cook has just cut raw chicken and now needs to cut lettuce for salads. Explain two things the cook must do before cutting the lettuce, and why.",
      modelAnswer: "Wash, rinse and sanitize the cutting board and knife (or switch to clean, color-coded ones) and wash hands / change gloves, because raw poultry can carry pathogens such as Salmonella onto ready-to-eat food. Full credit: two correct actions and the reason.",
    },
  ],
};

const analytics: Exam = {
  title: "Data Analytics — Applied Skills Check",
  course: "Introduction to Data Analytics (sample)",
  instructions: "Use the data given in each question. Show your reasoning on the written questions.",
  questions: [
    {
      id: "q1", type: "multiple_choice", points: 2, skill: "Write a SQL query that summarizes data by group", difficulty: "easy",
      stem: "A table `shipments` has one row per shipment, with columns `carrier` and `delivered_on_time` (1 or 0). Which query returns the number of shipments for each carrier?",
      choices: [
        { text: "SELECT carrier, COUNT(*) FROM shipments GROUP BY carrier;", correct: true },
        { text: "SELECT carrier, COUNT(*) FROM shipments;", correct: false },
        { text: "SELECT COUNT(carrier) FROM shipments ORDER BY carrier;", correct: false },
        { text: "SELECT carrier FROM shipments WHERE COUNT(*) > 0;", correct: false },
      ],
    },
    {
      id: "q2", type: "numeric", points: 2, skill: "Calculate an on-time delivery rate", difficulty: "easy",
      stem: "Last month a distributor shipped 1,200 orders. 1,140 arrived on time. What was the on-time delivery rate, as a percentage?",
      numeric: { answer: 95, tolerance: 0.1 }, modelAnswer: "1,140 ÷ 1,200 × 100 = 95%",
    },
    {
      id: "q3", type: "multiple_answers", points: 3, skill: "Find data problems that must be fixed before analysis", difficulty: "medium",
      stem: "Before calculating the average days to deliver, which of these problems in the shipment data must be fixed? Select all that apply.",
      choices: [
        { text: "The same shipment appears twice", correct: true },
        { text: "Some rows have no delivery date", correct: true },
        { text: "A few rows show a delivery date before the ship date", correct: true },
        { text: "The carrier names are not in alphabetical order", correct: false },
      ],
    },
    {
      id: "q4", type: "fill_blank", points: 2, skill: "Choose the spreadsheet function to look up a value", difficulty: "easy",
      stem: "In Excel, to pull each carrier's contract rate from a rates table into the shipments sheet by carrier name, a modern choice is the ____ function.",
      answers: ["XLOOKUP", "xlookup", "XLOOKUP()"],
    },
    {
      id: "q5", type: "case", points: 6, skill: "Explain a change in a KPI to a manager and recommend an action", difficulty: "hard",
      stem: "You maintain the on-time delivery dashboard for a regional grocery distributor. In March the on-time rate fell from 96% to 88%. The same month, Carrier B's share of shipments doubled, from 15% to 30%, and Carrier B's own on-time rate was 74%. The other carriers held steady at about 94%. Write three to four sentences for the operations manager: what happened, the likely cause, one recommendation, and one more piece of data you would check before acting.",
      modelAnswer: "What happened: on-time delivery fell 8 points in March. Likely cause: more volume moved to Carrier B, whose on-time rate (74%) is far below the others (about 94%), so the mix shift explains most of the drop. Recommendation: move volume back toward the better carriers or set a service-level target with Carrier B. Data to check: whether Carrier B's late shipments cluster on particular routes or days, or whether its new loads were harder routes. Full credit: states the change with numbers, links it to the carrier mix, gives one concrete action, and names one check.",
    },
  ],
};

export const SAMPLE_EXAMS: SampleExam[] = [
  { id: "algebra", label: "College Algebra quiz", blurb: "7 questions · multiple choice, numeric, matching, a worked problem", exam: algebra },
  { id: "nursing", label: "Nursing midterm", blurb: "5 questions · dosage calculation, priority, a clinical case", exam: nursing },
  { id: "hospitality", label: "Food safety final", blurb: "3 questions · temperatures, food cost, a short answer", exam: hospitality },
  { id: "analytics", label: "Data analytics skills check", blurb: "5 questions · SQL, an on-time rate, data cleaning, a KPI case for a manager", exam: analytics },
];
