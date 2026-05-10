import { notFound, redirect } from "next/navigation";

import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth-helpers";
import PrintButton from "@/components/learn/PrintButton";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Сертификат — Воронцова Консалтинг",
};

const formatDateRu = (date) =>
    new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "long", year: "numeric" }).format(date);

export default async function CertificatePage({ params }) {
    const { slug } = await params;
    const session = await requireAuth(`/learn/${slug}/certificate`);
    const userId = session.user.id;
    const userName = session.user.name?.trim() || session.user.email;

    const course = await prisma.course.findUnique({
        where: { slug },
        include: { lessons: { select: { id: true } } },
    });
    if (!course) notFound();

    const purchase = await prisma.coursePurchase.findFirst({
        where: { userId, courseId: course.id, status: "PAID" },
        select: { id: true, paidAt: true },
    });
    if (!purchase) redirect(`/courses/${slug}`);

    const completed = await prisma.lessonProgress.count({
        where: { userId, lessonId: { in: course.lessons.map((l) => l.id) } },
    });
    if (completed < course.lessons.length) {
        redirect(`/learn/${slug}`);
    }

    const issuedAt = new Date();
    const certificateId = purchase.id.slice(-10).toUpperCase();

    return (
        <div className="certificate-stage">
            <div className="certificate-stage__bar">
                <a href={`/learn/${slug}`} className="auth-form__link">← К курсу</a>
                <PrintButton />
            </div>

            <article className="certificate" id="certificate">
                <header className="certificate__header">
                    <p className="certificate__overline">Школа бизнес-наставничества</p>
                    <h1 className="certificate__brand">Воронцова Консалтинг</h1>
                </header>

                <p className="certificate__lead">сертифицирует, что</p>
                <h2 className="certificate__name">{userName}</h2>
                <p className="certificate__lead">успешно прошёл программу</p>
                <h3 className="certificate__course">«{course.title}»</h3>
                <p className="certificate__lead certificate__lead--small">
                    под наставничеством <strong>{course.mentorName}</strong>
                </p>

                <footer className="certificate__footer">
                    <div className="certificate__sign">
                        <span className="certificate__sign-name">Мария Воронцова</span>
                        <span className="certificate__sign-role">Основатель школы</span>
                    </div>
                    <div className="certificate__id">
                        <span>{formatDateRu(issuedAt)}</span>
                        <span className="certificate__id-num">№ {certificateId}</span>
                    </div>
                </footer>
            </article>

            <p className="certificate-stage__hint">
                Чтобы сохранить сертификат — нажмите Cmd + P (Mac) или Ctrl + P (Win) и выберите «Сохранить как PDF».
            </p>
        </div>
    );
}
