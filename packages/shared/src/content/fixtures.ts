/**
 * Hand-written sample content for tests (T1.7). The CV 5512 plan is a real-format lesson plan
 * for Global Success 6, Unit 1, Getting Started; the owner's own sample should be added beside it.
 */
import type { GrammarSheet } from "./grammar";
import type { LessonPlan5512, TutorLessonPlan } from "./lesson-plan";
import type { ExerciseSet, Question } from "./questions";
import type { VocabList } from "./vocab";

const doc = "00000000-0000-4000-8000-000000000001";
const src = (page: number, locator: string | null = null) => [{ documentId: doc, page, locator }];

export const lessonPlan5512: LessonPlan5512 = {
  template: "cv5512",
  info: {
    school: "Trường THCS Nguyễn Du",
    department: "Tổ Ngoại ngữ",
    teacher: null,
    grade: 6,
    unitTitle: "Unit 1: My new school",
    lessonTitle: "Lesson 1: Getting started - A special day",
    periods: 1,
  },
  objectives: {
    knowledge: [
      "Từ vựng về đồ dùng học tập và các môn học: compass, calculator, school bag, pencil sharpener...",
      "Cụm động từ: do homework, play football, study science, have lessons.",
    ],
    competences: {
      general: [
        "Tự chủ và tự học: tự tìm từ mới về chủ đề trường học.",
        "Giao tiếp và hợp tác: làm việc theo cặp, nhóm.",
      ],
      specific: [
        "Nghe và đọc hiểu đoạn hội thoại về ngày đầu tiên đến trường.",
        "Nói về đồ dùng học tập và các môn học của mình.",
      ],
    },
    qualities: ["Yêu trường lớp, tôn trọng thầy cô và bạn bè."],
  },
  materials: {
    teacher: [
      "Sách giáo khoa Tiếng Anh 6 Global Success, tập 1",
      "Máy chiếu, loa, tranh đồ dùng học tập",
    ],
    students: ["Sách giáo khoa, vở ghi"],
  },
  activities: {
    warmUp: {
      title: "Hoạt động 1: Mở đầu - Trò chơi 'Kim's game'",
      durationMinutes: 5,
      objectives: ["Tạo hứng thú, gợi lại từ vựng về đồ dùng học tập."],
      content: "Học sinh nhìn tranh 10 giây rồi viết lại tên đồ dùng học tập nhớ được.",
      product: "Danh sách từ vựng học sinh viết được.",
      organization: {
        assign: "Giáo viên chiếu tranh 8 đồ dùng học tập trong 10 giây, chia lớp thành 4 đội.",
        perform: "Các đội viết lại tên đồ dùng nhớ được lên bảng phụ.",
        report: "Đại diện các đội đọc danh sách; cả lớp đối chiếu với tranh.",
        conclude: "Giáo viên khen đội thắng, dẫn vào bài: 'Today we read about Phong's first day.'",
      },
      sources: src(8, "Getting started"),
    },
    newKnowledge: [
      {
        title: "Hoạt động 2.1: Nghe và đọc hội thoại",
        durationMinutes: 15,
        objectives: ["Hiểu nội dung hội thoại giữa Phong, Vy và Duy."],
        content: "Bài 1 trang 8: nghe và đọc; bài 2: trả lời câu hỏi True/False.",
        product: "Đáp án bài 2: 1.T 2.F 3.T 4.F 5.T",
        organization: {
          assign: "Giáo viên giới thiệu nhân vật, đặt câu hỏi dẫn: 'Where are they?'",
          perform: "Học sinh nghe 2 lần, đọc thầm, làm bài 2 cá nhân rồi so với bạn.",
          report: "Một số học sinh đọc đáp án và giải thích bằng câu trong bài.",
          conclude: "Giáo viên chốt đáp án, giải thích từ mới trong hội thoại.",
        },
        sources: src(8, "Exercises 1, 2"),
      },
      {
        title: "Hoạt động 2.2: Từ vựng đồ dùng học tập",
        durationMinutes: 10,
        objectives: ["Gọi đúng tên đồ dùng học tập và phát âm đúng."],
        content: "Bài 3 trang 9: nối từ với tranh.",
        product: "Đáp án bài 3, học sinh đọc đúng 10 từ.",
        organization: {
          assign: "Giáo viên yêu cầu học sinh nối từ với tranh trong 3 phút.",
          perform: "Học sinh làm cá nhân, sau đó đọc theo giáo viên.",
          report: "Học sinh lên bảng nối, cả lớp nhận xét.",
          conclude: "Giáo viên sửa phát âm, ghi từ lên bảng.",
        },
        sources: src(9, "Exercise 3"),
      },
    ],
    practice: {
      title: "Hoạt động 3: Luyện tập - Cụm động từ",
      durationMinutes: 8,
      objectives: ["Ghép đúng động từ do, play, study, have với danh từ."],
      content: "Bài 4 trang 9: viết từ vào đúng nhóm.",
      product: "Bảng 4 nhóm cụm từ hoàn chỉnh.",
      organization: {
        assign: "Giáo viên chia nhóm 4, phát phiếu bài tập.",
        perform: "Các nhóm điền từ vào bảng trong 4 phút.",
        report: "Các nhóm trao đổi phiếu chấm chéo.",
        conclude: "Giáo viên chốt đáp án và lưu ý 'do homework', không dùng 'make homework'.",
      },
      sources: src(9, "Exercise 4"),
    },
    application: {
      title: "Hoạt động 4: Vận dụng - Hỏi đáp về trường mới",
      durationMinutes: 7,
      objectives: ["Dùng từ vựng vừa học để nói về trường của mình."],
      content: "Học sinh hỏi đáp theo cặp: 'What do you have in your school bag?'",
      product: "Đoạn hội thoại ngắn của từng cặp.",
      organization: {
        assign: "Giáo viên làm mẫu một lượt hỏi đáp với một học sinh.",
        perform: "Học sinh luyện theo cặp trong 4 phút.",
        report: "2 đến 3 cặp trình bày trước lớp.",
        conclude: "Giáo viên nhận xét, sửa lỗi phổ biến.",
      },
      sources: src(9, "Exercise 5"),
    },
  },
  homework: ["Học thuộc 10 từ vựng mới.", "Chuẩn bị bài A Closer Look 1."],
};

export const tutorLessonPlan: TutorLessonPlan = {
  template: "tutor",
  info: {
    grade: 8,
    unitTitle: "Unit 3: Teenagers",
    lessonTitle: "Ôn thì hiện tại hoàn thành",
    durationMinutes: 90,
  },
  goals: ["Dùng đúng thì hiện tại hoàn thành với for, since, already, yet."],
  review: { durationMinutes: 15, steps: ["Kiểm tra 10 từ vựng Unit 2."], sources: [] },
  newContent: {
    durationMinutes: 30,
    steps: ["Công thức khẳng định, phủ định, nghi vấn.", "Phân biệt for và since."],
    sources: src(30, "Grammar box"),
  },
  practice: { durationMinutes: 40, steps: ["Làm 15 câu chia động từ."], sources: [] },
  homework: ["Viết 5 câu về những việc em đã làm trong tuần."],
  notesForStudent: "Hay quên đổi has với chủ ngữ số ít.",
};

export const grammarSheet: GrammarSheet = {
  grammarPointCode: "present_perfect",
  title: "Present perfect",
  titleVi: "Thì hiện tại hoàn thành",
  forms: {
    affirmative: { structure: "S + have/has + V3/ed", examples: ["I have finished my homework."] },
    negative: { structure: "S + have/has + not + V3/ed", examples: ["She hasn't seen that film."] },
    question: { structure: "Have/Has + S + V3/ed?", examples: ["Have you ever been to Hue?"] },
  },
  usages: [
    {
      explanationVi: "Diễn tả hành động đã xảy ra, không rõ thời điểm, còn liên quan đến hiện tại.",
      examples: ["I have lost my key."],
    },
  ],
  signals: ["already", "yet", "ever", "never", "for", "since", "so far"],
  commonMistakes: [
    {
      wrong: "I have seen him yesterday.",
      right: "I saw him yesterday.",
      explanationVi: "Có mốc thời gian quá khứ cụ thể (yesterday) thì dùng quá khứ đơn.",
    },
  ],
  notesVi: null,
  sources: src(30),
};

export const vocabList: VocabList = {
  title: "Unit 1 - Getting started",
  items: [
    {
      word: "compass",
      ipa: "/ˈkʌmpəs/",
      pos: "noun",
      meaningVi: "com-pa",
      example: "I need a compass to draw a circle.",
      exampleVi: "Mình cần com-pa để vẽ hình tròn.",
      related: ["ruler", "protractor"],
      sources: src(9, "Exercise 3"),
    },
  ],
};

const common = {
  explanationVi: "Giải thích bằng tiếng Việt.",
  skill: "grammar" as const,
  difficulty: "nhan_biet" as const,
  grammarPointCodes: ["present_simple"],
  sources: src(10),
};

/** One valid question of each of the 11 types. */
export const questions: Question[] = [
  {
    type: "mcq",
    ...common,
    stem: "She ____ to school every day.",
    options: ["go", "goes", "going", "gone"],
    answerIndex: 1,
  },
  {
    type: "fill_blank",
    ...common,
    stem: "I ____ breakfast at 6 and ____ at 7.",
    wordBank: [],
    answers: [["have", "eat"], ["leave"]],
  },
  {
    type: "verb_form",
    ...common,
    stem: "He ____ (play) football now.",
    blanks: [{ baseVerb: "play", accepted: ["is playing", "'s playing"] }],
  },
  {
    type: "reorder",
    ...common,
    fragments: ["school", "I", "go", "to"],
    acceptedAnswers: ["I go to school."],
  },
  {
    type: "rewrite",
    ...common,
    original: "It's a pity I can't swim.",
    cue: "I wish",
    acceptedAnswers: ["I wish I could swim."],
  },
  {
    type: "reading",
    ...common,
    skill: "reading",
    title: "My school",
    passage: "My school is big. It has 20 classrooms and a large library.",
    items: [
      {
        kind: "true_false",
        statement: "The school is small.",
        answer: false,
        explanationVi: "Bài viết nói trường lớn (big).",
      },
      {
        kind: "mcq",
        stem: "How many classrooms?",
        options: ["10", "20"],
        answerIndex: 1,
        explanationVi: "It has 20 classrooms.",
      },
      {
        kind: "short_answer",
        stem: "What is large?",
        acceptedAnswers: ["the library", "library"],
        explanationVi: "a large library",
      },
    ],
  },
  {
    type: "error_id",
    ...common,
    sentence: "She don't like milk very much.",
    options: ["She", "don't", "milk", "very much"],
    answerIndex: 1,
    correction: "doesn't",
  },
  {
    type: "pronunciation",
    ...common,
    skill: "pronunciation",
    words: [
      { word: "books", underlined: "s", ipa: "/bʊks/" },
      { word: "pens", underlined: "s", ipa: "/penz/" },
      { word: "cats", underlined: "s", ipa: "/kæts/" },
      { word: "maps", underlined: "s", ipa: "/mæps/" },
    ],
    answerIndex: 1,
  },
  {
    type: "stress",
    ...common,
    skill: "pronunciation",
    words: [
      { word: "teacher", ipa: "/ˈtiːtʃə/" },
      { word: "student", ipa: "/ˈstjuːdnt/" },
      { word: "return", ipa: "/rɪˈtɜːn/" },
      { word: "pencil", ipa: "/ˈpensl/" },
    ],
    answerIndex: 2,
  },
  {
    type: "writing",
    ...common,
    skill: "writing",
    prompt: "Write about your new school.",
    minWords: 40,
    maxWords: 60,
    rubricVi: ["Nêu tên trường", "Mô tả 2 đặc điểm"],
    sampleAnswer: null,
  },
  {
    type: "speaking",
    ...common,
    skill: "speaking",
    prompt: "Read the sentence aloud.",
    targetSentence: "I have a new compass.",
    sampleAnswer: null,
  },
];

export const exerciseSet: ExerciseSet = {
  title: "Unit 1 - Luyện tập",
  instructionsVi: "Làm tất cả các câu.",
  questions,
};
