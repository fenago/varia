/* type-scale: applied */
import { Link } from "react-router-dom";
import { Blueprint, Corners } from "@ui/components";
import { GUIDES, PERSPECTIVES } from "@shared/guides";

export default function Guides() {
  return (
    <div className="va-page" style={{ gap: 26 }}>
      <Blueprint className="va-dark" style={{ padding: "26px 28px" }}>
        <div className="va-kicker">Guides</div>
        <h3 style={{ margin: "6px 0 10px", maxWidth: "36ch" }}>Experience it yourself</h3>
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.6, maxWidth: "70ch" }}>
          Five step-by-step guides, one per discipline. Each follows a real assignment through VARIA with three students, with numbered
          marks on every screenshot showing exactly what to click, from the instructor, student, employer and college points of view.
        </p>
        <div className="va-btn-row" style={{ marginTop: 18 }}>
          <Link className="btn btn-primary blueprint" to="/import" style={{ textDecoration: "none" }}>
            <Corners />
            Try it with your own assignment
          </Link>
          <Link className="btn va-btn-onDark" to="/agents" style={{ textDecoration: "none" }}>
            Ask the expert team how it works
          </Link>
        </div>
      </Blueprint>

      <div className="va-guides-grid">
        {GUIDES.map((g) => (
          <Blueprint key={g.slug} className="va-guide-card" style={{ padding: 0 }}>
            {g.ready ? (
              <a href={`/guides/varia-guide-${g.slug}.pdf`} target="_blank" rel="noopener" className="va-guide-thumb" aria-label={`Open the ${g.title} guide (PDF)`}>
                <img src={`/guides/varia-guide-${g.slug}.jpg`} alt="" loading="lazy" width={1440} height={900} />
              </a>
            ) : (
              <div className="va-guide-thumb va-guide-pending">Being prepared</div>
            )}
            <div style={{ padding: "16px 18px 18px" }}>
              <div className="va-kicker">{g.title}</div>
              <h5 style={{ margin: "4px 0 6px" }}>{g.problem}</h5>
              <p className="va-muted-125" style={{ margin: "0 0 4px" }}>{g.course}</p>
              <p className="va-muted-125" style={{ margin: "0 0 12px" }}>
                Employer problem: {g.employer} · Worry: {g.worry}
              </p>
              {g.ready && <div className="va-btn-row">
                <a className="btn btn-secondary" href={`/guides/varia-guide-${g.slug}.pdf`} download style={{ textDecoration: "none" }}>
                  Download PDF
                </a>
                <a className="btn btn-ghost" href={`/guides/varia-guide-${g.slug}.pdf`} target="_blank" rel="noopener" style={{ textDecoration: "none" }}>
                  Open
                </a>
              </div>}
            </div>
          </Blueprint>
        ))}
      </div>

      <Blueprint style={{ padding: "20px 22px" }}>
        <h6 style={{ margin: "0 0 10px" }}>Four points of view in every guide</h6>
        <div className="va-guides-persp">
          {PERSPECTIVES.map((p) => (
            <div key={p.who}>
              <b>{p.who}</b>
              <p style={{ margin: "4px 0 0", fontSize: 15.5, lineHeight: 1.55 }}>{p.what}</p>
            </div>
          ))}
        </div>
        <p className="va-muted-12" style={{ margin: "14px 0 0" }}>
          Employers, people and figures in the guides are invented for teaching; the students are fictional. Each guide makes three versions, one per student.
        </p>
      </Blueprint>
    </div>
  );
}
