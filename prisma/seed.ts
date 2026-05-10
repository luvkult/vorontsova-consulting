import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import "dotenv/config";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await bcrypt.hash("Admin1234!", 12);

  // ─── Users ─────────────────────────────────────
  const admin = await prisma.user.upsert({
    where: { email: "admin@vorontsova-consulting.ru" },
    update: {},
    create: {
      email: "admin@vorontsova-consulting.ru",
      name: "Мария Воронцова",
      role: "ADMIN",
      passwordHash,
      emailVerified: new Date(),
    },
  });

  const curator = await prisma.user.upsert({
    where: { email: "curator@vorontsova-consulting.ru" },
    update: {},
    create: {
      email: "curator@vorontsova-consulting.ru",
      name: "Анна Куратор",
      role: "CURATOR",
      passwordHash: await bcrypt.hash("Curator1234!", 12),
      emailVerified: new Date(),
    },
  });

  const student = await prisma.user.upsert({
    where: { email: "student@example.com" },
    update: {},
    create: {
      email: "student@example.com",
      name: "Анастасия Студентка",
      role: "STUDENT",
      passwordHash: await bcrypt.hash("Student1234!", 12),
      emailVerified: new Date(),
    },
  });

  // ─── Courses ─────────────────────────────────────
  const courses = [
    {
      slug: "lichnyy-brend",
      title: "Личный бренд",
      summary: "Упакуй экспертизу — стань узнаваемой в своей нише за 6 недель",
      fullDescription:
        "Курс для женщин-предпринимателей, которые хотят перестать прятаться и начать продавать через личный бренд. " +
        "Шаг за шагом разберём позиционирование, упаковку, контент-стратегию и tone of voice.",
      priceRub: 14900,
      durationDays: 90,
      mentorName: "Мария Воронцова",
      lessons: [
        { title: "Введение: почему личный бренд — это деньги", drip: 0 },
        { title: "Аудит твоей текущей упаковки", drip: 0, hasHomework: true },
        { title: "Бренд-стратегия за 7 шагов", drip: 3 },
        { title: "Tone of voice: как звучать своим голосом", drip: 7, hasHomework: true },
        { title: "Контент-план на 30 дней", drip: 14, hasHomework: true },
        { title: "Личный сторителлинг: упражнения", drip: 21 },
      ],
    },
    {
      slug: "zapusk-biznesa",
      title: "Запуск бизнеса",
      summary: "От идеи до первой выручки за 8 недель",
      fullDescription:
        "Практический курс для женщин, которые хотят запустить своё дело без стартового капитала. " +
        "Финмодель, юр-основы, упаковка, первые продажи — каждый этап с домашкой и обратной связью куратора.",
      priceRub: 24900,
      durationDays: 120,
      mentorName: "Мария Воронцова",
      lessons: [
        { title: "Идея → Гипотеза → Тест", drip: 0, hasHomework: true },
        { title: "Юридические основы: ИП vs самозанятость", drip: 3 },
        { title: "Финмодель — Excel шаблон", drip: 7, hasHomework: true },
        { title: "MVP за неделю", drip: 14 },
        { title: "Первые продажи: 5 каналов", drip: 21, hasHomework: true },
      ],
    },
    {
      slug: "mentoring-1-na-1",
      title: "Менторинг 1-на-1",
      summary: "Индивидуальная программа развития на 3 месяца",
      fullDescription:
        "Глубокая индивидуальная работа с Марией Воронцовой: разбор бизнес-модели, стратегия роста, антикризис. " +
        "Включает 6 индивидуальных сессий по 1 часу + неограниченный чат-доступ.",
      priceRub: 89900,
      durationDays: 90,
      mentorName: "Мария Воронцова",
      lessons: [
        { title: "Стартовая диагностика", drip: 0 },
        { title: "План работы на 3 месяца", drip: 1 },
      ],
    },
  ];

  for (const c of courses) {
    const created = await prisma.course.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        slug: c.slug,
        title: c.title,
        summary: c.summary,
        fullDescription: c.fullDescription,
        priceRub: c.priceRub,
        durationDays: c.durationDays,
        mentorName: c.mentorName,
        isPublished: true,
      },
    });

    for (let i = 0; i < c.lessons.length; i++) {
      const l = c.lessons[i];
      const slug = `lesson-${i + 1}`;
      await prisma.lesson.upsert({
        where: { courseId_slug: { courseId: created.id, slug } },
        update: {},
        create: {
          courseId: created.id,
          slug,
          title: l.title,
          contentMd: `# ${l.title}\n\nКонтент урока появится после загрузки командой школы.`,
          orderIndex: i,
          dripUnlockDays: l.drip,
          hasHomework: !!l.hasHomework,
        },
      });
    }
  }

  // ─── Welcome email sequence ─────────────────────────────
  const welcomeSeq = await prisma.emailSequence.upsert({
    where: { slug: "welcome" },
    update: {},
    create: {
      slug: "welcome",
      title: "Приветственная цепочка",
      description: "3 письма для новых учениц после регистрации",
      autoEnrollOnSignup: true,
      isActive: true,
    },
  });
  // Re-seed steps idempotently — delete existing if count mismatch.
  const existingSteps = await prisma.emailSequenceStep.count({ where: { sequenceId: welcomeSeq.id } });
  if (existingSteps === 0) {
    await prisma.emailSequenceStep.createMany({
      data: [
        {
          sequenceId: welcomeSeq.id,
          orderIndex: 0,
          delayDays: 1,
          subject: "Добро пожаловать в школу!",
          bodyMd: "Привет, {{name}}!\n\n**Спасибо, что присоединились к школе Воронцова Консалтинг.** Мы рады, что вы с нами.\n\nВ ближайшие дни мы пришлём пару писем с тем, как извлечь максимум из обучения. Если есть вопросы — просто ответьте на это письмо.",
        },
        {
          sequenceId: welcomeSeq.id,
          orderIndex: 1,
          delayDays: 3,
          subject: "Как проходить курсы — наш опыт",
          bodyMd: "Привет, {{name}}!\n\nВот несколько советов от наших выпускниц:\n\n* Выделяйте 30-40 минут в день — этого достаточно\n* Делайте домашки сразу после урока\n* Не стесняйтесь задавать вопросы куратору\n\n[Каталог курсов](https://vorontsova-consulting.ru/courses)",
        },
        {
          sequenceId: welcomeSeq.id,
          orderIndex: 2,
          delayDays: 5,
          subject: "Закрытый клуб выпускниц",
          bodyMd: "Привет, {{name}}!\n\nХотим рассказать про **клуб выпускниц** — это наше закрытое сообщество с ежемесячными встречами и форумом. Подписка отменяется в один клик.\n\n[Узнать подробнее](https://vorontsova-consulting.ru/club)",
        },
      ],
    });
  }

  console.log("Seed complete:", { admin: admin.email, curator: curator.email, student: student.email });
  console.log("Courses created:", courses.map((c) => c.slug).join(", "));
  console.log("Welcome sequence:", welcomeSeq.slug);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
