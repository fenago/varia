/** "What brings you here?" Three doors: instructors, programs, employer partnerships (the rest of the site). */
import { Link } from "react-router-dom";
import { BookOpenCheck, Building2, Handshake } from "lucide-react";

export function FrontDoor() {
  return (
    <section className="va-door" aria-labelledby="door-h">
      <h2 id="door-h" className="va-door-h">What brings you here?</h2>
      <div className="va-door-grid">
        <Link to="/exams" className="va-door-card is-primary">
          <BookOpenCheck size={26} strokeWidth={1.6} aria-hidden="true" />
          <b>I teach a course</b>
          <span>Upload your exam and get fair versions, one per row or one per student, in about five minutes.</span>
          <span className="va-door-go">Make exam versions →</span>
        </Link>
        <Link to="/programs" className="va-door-card">
          <Building2 size={26} strokeWidth={1.6} aria-hidden="true" />
          <b>I lead a program or department</b>
          <span>The same skills tested the same way in every section and campus, nursing to college algebra.</span>
          <span className="va-door-go">See how it works →</span>
        </Link>
        <a href="#employer-path" className="va-door-card">
          <Handshake size={26} strokeWidth={1.6} aria-hidden="true" />
          <b>We partner with employers</b>
          <span>Internships and real employer problems, graded fairly, with records employers can verify.</span>
          <span className="va-door-go">Continue below ↓</span>
        </a>
      </div>
    </section>
  );
}
