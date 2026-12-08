/** Decorative left panel of the login / sign-up pages: brand, tagline and an animated glucose curve. */
export default function AuthHero() {
  return (
    <aside className="auth-hero">
      <div className="hero-brand">
        <span className="hero-logo">🩸</span> Sweety
      </div>

      <div className="hero-copy">
        <h2>Track every reading.<br />Understand every trend.</h2>
        <p>Log up to four blood glucose readings a day and see your daily and monthly reports in one place.</p>
        <ul>
          <li>✔ Four daily slots, from fasting to after dinner</li>
          <li>✔ Highest, lowest and average at a glance</li>
          <li>✔ Charts that show how your month is going</li>
        </ul>
      </div>

      <div className="hero-visual" aria-hidden="true">
        <svg viewBox="0 0 600 220" preserveAspectRatio="none">
          <defs>
            <linearGradient id="hero-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            className="hero-area"
            fill="url(#hero-fill)"
            d="M0 150 C40 140 60 90 100 100 S160 170 200 140 S260 50 310 70 S370 160 420 130 S490 40 540 60 S590 110 600 100 V220 H0 Z"
          />
          <path
            className="hero-line"
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
            d="M0 150 C40 140 60 90 100 100 S160 170 200 140 S260 50 310 70 S370 160 420 130 S490 40 540 60 S590 110 600 100"
          />
        </svg>
        <div className="hero-chip chip-a"><span>Fasting</span><strong>98 <small>mg/dl</small></strong></div>
        <div className="hero-chip chip-b"><span>After lunch</span><strong>142 <small>mg/dl</small></strong></div>
        <div className="hero-chip chip-c"><span>Average</span><strong>121.4 <small>mg/dl</small></strong></div>
      </div>
    </aside>
  );
}
