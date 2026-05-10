import Link from "next/link";
import { formatSlotRange } from "@/lib/slot-format";

// Pure presentational card — used on /booking listing.
export default function SlotCard({ slot }) {
    return (
        <article className="slot-card">
            <header className="slot-card__head">
                <span className="slot-card__date">{formatSlotRange(slot.startAt, slot.durationMin)}</span>
                <span className="slot-card__duration">{slot.durationMin} мин</span>
            </header>
            <h3 className="slot-card__topic">{slot.topic ?? "1-на-1 встреча"}</h3>
            <p className="slot-card__host">с {slot.host.name ?? "ментором"}</p>
            <Link href={`/booking/${slot.id}`} className="slot-card__cta">
                Записаться →
            </Link>
        </article>
    );
}
