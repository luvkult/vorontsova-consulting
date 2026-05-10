// Compact hero for inner pages (40-50svh). Brand-pink-gradient italic accent in title.
// Title is split into prefix + accent + suffix to render the accent through CSS gradient text.
export default function PageHero({ overline, prefix, accent, suffix, lead }) {
    return (
        <section className="page-hero">
            <div className="page-hero__inner">
                {overline ? <p className="page-hero__overline">{overline}</p> : null}
                <h1 className="page-hero__title">
                    {prefix ? <span>{prefix} </span> : null}
                    {accent ? <em className="page-hero__accent">{accent}</em> : null}
                    {suffix ? <span> {suffix}</span> : null}
                </h1>
                {lead ? <p className="page-hero__lead">{lead}</p> : null}
            </div>
        </section>
    );
}
