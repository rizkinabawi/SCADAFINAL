import { Router, type IRouter } from "express";
import {
  GetQuizQuestionsResponse,
  SubmitQuizAnswerBody,
  SubmitQuizAnswerResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

type Question = {
  id: string;
  question: string;
  options: string[];
  category: "basics" | "chemistry" | "calculation" | "practical";
  correctIndex: number;
  explanation: string;
};

const QUIZ_QUESTIONS: Question[] = [
  {
    id: "q1",
    question: "Apa tujuan utama dari proses elektroplating?",
    options: [
      "Melarutkan logam dalam asam",
      "Melapisi permukaan benda dengan logam tipis menggunakan arus listrik",
      "Membuat kawat tembaga",
      "Menghasilkan listrik dari reaksi kimia",
    ],
    category: "basics",
    correctIndex: 1,
    explanation:
      "Elektroplating adalah proses pelapisan permukaan suatu benda dengan lapisan logam tipis menggunakan prinsip elektrolisis. Benda yang dilapisi berfungsi sebagai katoda dalam rangkaian listrik.",
  },
  {
    id: "q2",
    question:
      "Dalam proses elektroplating, logam pengisi (yang melapisi benda) berada di elektroda mana?",
    options: ["Katoda", "Anoda", "Kedua elektroda", "Elektrolit"],
    category: "basics",
    correctIndex: 1,
    explanation:
      "Anoda terbuat dari logam yang akan digunakan sebagai pelapis (misalnya tembaga, nikel). Anoda melarut dan melepaskan ion logam ke larutan, sementara ion tersebut menempel di katoda.",
  },
  {
    id: "q3",
    question: "Apa yang dimaksud dengan Konstanta Faraday (F)?",
    options: [
      "Jumlah elektron dalam satu mol = 96485 C/mol",
      "Tegangan minimal untuk elektrolisis = 1.23 V",
      "Massa molar tembaga = 63.55 g/mol",
      "Kecepatan ion dalam larutan",
    ],
    category: "chemistry",
    correctIndex: 0,
    explanation:
      "Konstanta Faraday (F = 96485 C/mol) menyatakan muatan listrik total yang dibawa oleh satu mol elektron. Ini digunakan dalam hukum Faraday untuk menghitung massa logam yang mengendap.",
  },
  {
    id: "q4",
    question:
      "Jika arus 2 A mengalir selama 30 menit dalam proses pelapisan tembaga (M=63.55, n=2), berapa massa tembaga yang mengendap (dalam gram)?",
    options: [
      "Sekitar 1.19 gram",
      "Sekitar 0.60 gram",
      "Sekitar 2.38 gram",
      "Sekitar 0.30 gram",
    ],
    category: "calculation",
    correctIndex: 0,
    explanation:
      "Menggunakan rumus m = (M × I × t) / (n × F): m = (63.55 × 2 × 1800) / (2 × 96485) = 228780 / 192970 ≈ 1.19 gram",
  },
  {
    id: "q5",
    question:
      "Apa yang terjadi jika tegangan yang digunakan terlalu tinggi (overvoltage) dalam elektroplating?",
    options: [
      "Lapisan logam menjadi lebih tebal dan kuat",
      "Proses berlangsung lebih cepat tanpa efek samping",
      "Muncul gelembung gas (hidrogen/oksigen) dan lapisan menjadi kasar atau tidak merata",
      "Larutan elektrolit menjadi lebih pekat",
    ],
    category: "practical",
    correctIndex: 2,
    explanation:
      "Overvoltage menyebabkan elektrolisis air menghasilkan gelembung gas hidrogen di katoda dan oksigen di anoda. Gelembung ini mengganggu pengendapan logam, menghasilkan lapisan yang kasar, berpori, dan tidak merata.",
  },
  {
    id: "q6",
    question:
      "Apa fungsi larutan elektrolit dalam proses elektroplating?",
    options: [
      "Sebagai sumber arus listrik",
      "Menghantarkan ion logam dari anoda ke katoda",
      "Mencegah korosi pada anoda",
      "Mengatur suhu proses",
    ],
    category: "chemistry",
    correctIndex: 1,
    explanation:
      "Larutan elektrolit berfungsi sebagai media penghantar ion. Ion logam positif (misalnya Cu²⁺) bergerak dari anoda menuju katoda melalui larutan ini, kemudian direduksi dan menempel pada katoda.",
  },
  {
    id: "q7",
    question:
      "Mengapa emas (gold) sering digunakan dalam elektroplating untuk komponen elektronik?",
    options: [
      "Karena emas adalah logam yang paling murah",
      "Karena emas memiliki konduktivitas listrik tinggi, tahan korosi, dan tahan oksidasi",
      "Karena emas mudah dilarutkan dalam air",
      "Karena emas memiliki titik leleh yang rendah",
    ],
    category: "practical",
    correctIndex: 1,
    explanation:
      "Emas memiliki konduktivitas listrik yang sangat baik, sangat tahan terhadap korosi dan oksidasi (tidak berkarat), serta memiliki kontak listrik yang andal. Ini menjadikannya pilihan ideal untuk melapisi konektor dan komponen elektronik meskipun mahal.",
  },
  {
    id: "q8",
    question: "Dalam hukum Faraday, variabel 'n' dalam rumus m = (M×I×t)/(n×F) mewakili apa?",
    options: [
      "Jumlah atom logam yang mengendap",
      "Jumlah elektron yang terlibat dalam reaksi reduksi ion logam",
      "Nomor atom logam",
      "Konsentrasi larutan dalam mol/L",
    ],
    category: "calculation",
    correctIndex: 1,
    explanation:
      "Variabel 'n' adalah jumlah elektron yang diperlukan untuk mereduksi satu ion logam menjadi atom logam netral. Contoh: Cu²⁺ + 2e⁻ → Cu, jadi n=2 untuk tembaga. Ag⁺ + e⁻ → Ag, jadi n=1 untuk perak.",
  },
  {
    id: "q9",
    question: "Rumus untuk menghitung molaritas (M) larutan elektrolit adalah...",
    options: [
      "M = massa × volume / Mm",
      "M = (massa / Mm) / volume dalam liter",
      "M = Mm × volume / massa",
      "M = massa / (Mm × volume)",
    ],
    category: "calculation",
    correctIndex: 1,
    explanation:
      "Molaritas dihitung dengan: M = n/V, di mana n = jumlah mol zat (n = massa/Mm) dan V adalah volume larutan dalam liter. Jadi M = (massa / Mm) / V. Satuannya adalah mol/L atau disimbolkan M.",
  },
  {
    id: "q10",
    question: "Larutan HCl pekat memiliki kadar 37%, densitas 1,19 g/mL, dan Mm = 36,46 g/mol. Berapakah molaritasnya?",
    options: [
      "Sekitar 6,1 mol/L",
      "Sekitar 9,0 mol/L",
      "Sekitar 12,1 mol/L",
      "Sekitar 18,4 mol/L",
    ],
    category: "calculation",
    correctIndex: 2,
    explanation:
      "Menggunakan rumus M = (% × ρ × 10) / Mm = (37 × 1,19 × 10) / 36,46 = 440,3 / 36,46 ≈ 12,1 mol/L. Rumus ini berlaku untuk mengkonversi % massa dan densitas menjadi molaritas.",
  },
  {
    id: "q11",
    question: "Berapa % massa NaOH jika 40 gram NaOH dilarutkan dalam 360 gram air?",
    options: [
      "10%",
      "11,1%",
      "40%",
      "25%",
    ],
    category: "calculation",
    correctIndex: 0,
    explanation:
      "% massa = (massa zat / massa larutan) × 100%. Massa larutan = 40g NaOH + 360g air = 400g. Jadi % = (40/400) × 100% = 10%. Perhatikan bahwa massa larutan adalah massa total (zat + pelarut), bukan hanya pelarutnya.",
  },
  {
    id: "q12",
    question: "Mengapa konsentrasi larutan elektrolit yang terlalu rendah dalam bak elektroplating akan menurunkan kualitas lapisan?",
    options: [
      "Karena larutan menjadi terlalu pekat dan sulit diaduk",
      "Karena kekurangan ion logam di larutan membuat pengendapan tidak merata dan efisiensi arus menurun",
      "Karena listrik tidak dapat mengalir dalam larutan encer",
      "Karena konsentrasi rendah meningkatkan suhu larutan",
    ],
    category: "practical",
    correctIndex: 1,
    explanation:
      "Konsentrasi larutan elektrolit menentukan jumlah ion logam yang tersedia. Jika terlalu encer, ion logam di sekitar katoda cepat habis (deplesi), menyebabkan arus turun, lapisan tidak merata, berpori, dan bisa timbul endapan hidrogen. Konsentrasi optimal menjaga pasokan ion tetap stabil.",
  },
  {
    id: "q13",
    question: "Satuan molaritas yang benar adalah...",
    options: [
      "gram per liter (g/L)",
      "mol per mililiter (mol/mL)",
      "mol per liter (mol/L atau M)",
      "gram per mol (g/mol)",
    ],
    category: "basics",
    correctIndex: 2,
    explanation:
      "Molaritas (M) menyatakan jumlah mol zat terlarut dalam setiap 1 liter larutan. Satuannya adalah mol/L, sering ditulis sebagai M (molar). Misalnya: larutan 0,5 M NaCl berarti terdapat 0,5 mol NaCl dalam setiap 1 liter larutan.",
  },
];

router.get("/questions", (_req, res) => {
  const questions = GetQuizQuestionsResponse.parse(
    QUIZ_QUESTIONS.map(({ id, question, options, category }) => ({
      id,
      question,
      options,
      category,
    }))
  );
  res.json(questions);
});

router.post("/submit", (req, res) => {
  const parsed = SubmitQuizAnswerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error });
    return;
  }

  const { questionId, selectedOption } = parsed.data;
  const question = QUIZ_QUESTIONS.find((q) => q.id === questionId);

  if (!question) {
    res.status(404).json({ error: "Question not found" });
    return;
  }

  const correct = selectedOption === question.correctIndex;

  const result = SubmitQuizAnswerResponse.parse({
    correct,
    explanation: question.explanation,
    correctOptionIndex: question.correctIndex,
  });

  res.json(result);
});

export default router;
