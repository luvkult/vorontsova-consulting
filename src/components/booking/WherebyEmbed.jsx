"use client";

// Iframe embed — Whereby supports plain iframe with autoplay-ish flags via URL params.
// Only rendered when slot is "live" (passed from server). Mock URLs render a placeholder.
export default function WherebyEmbed({ roomUrl }) {
    const isMock = !roomUrl || roomUrl.includes("mock-");
    if (isMock) {
        return (
            <div className="whereby-embed whereby-embed--mock">
                Видео-комната будет доступна, как только настроим Whereby в продакшене.
                Для демо: ссылка <code>{roomUrl ?? "—"}</code>.
            </div>
        );
    }
    const url = new URL(roomUrl);
    url.searchParams.set("embed", "true");
    url.searchParams.set("iframeSource", "vorontsova-consulting");
    return (
        <div className="whereby-embed">
            <iframe
                title="Видео-встреча"
                src={url.toString()}
                allow="camera; microphone; fullscreen; speaker; display-capture; autoplay"
                referrerPolicy="origin"
            />
        </div>
    );
}
