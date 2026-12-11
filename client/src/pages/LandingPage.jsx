import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { Avatar, GraffitiBackground, HandUnderline, MoneyText } from '../components/ui/index.js';
import './LandingPage.css';

const SAMPLE_BALANCES = [
  { name: 'Aarav Sharma', paise: 1425000 },
  { name: 'Priya Nair', paise: 185000 },
  { name: 'Rohan Verma', paise: -840000 },
  { name: 'Meera Kulkarni', paise: -770000 },
];

const SAMPLE_SETTLE_UP = [
  { from: 'Rohan', to: 'Aarav', paise: 840000 },
  { from: 'Meera', to: 'Aarav', paise: 585000 },
  { from: 'Meera', to: 'Priya', paise: 185000 },
];

const STEPS = [
  {
    num: '01',
    title: 'Create a group',
    desc: 'Start a flat, PG, or trip ledger in seconds and drop the 6-character invite code into your group chat.',
  },
  {
    num: '02',
    title: 'Add expenses',
    desc: 'Log rent, Wi-Fi, groceries, or chai runs. Split equally, by exact rupees, or by percentage.',
  },
  {
    num: '03',
    title: 'Settle up',
    desc: 'See live net balances and pay back in the fewest direct transfers—no messy back-and-forth.',
  },
];

const SPLIT_DEMO_MODES = {
  equal: {
    label: 'Equal',
    note: 'Remainder paise go deterministically to the first member so ₹1,000.00 matches to the paise.',
    rows: [
      { name: 'Aarav Sharma', detail: '33.34%', paise: 33334 },
      { name: 'Priya Nair', detail: '33.33%', paise: 33333 },
      { name: 'Rohan Verma', detail: '33.33%', paise: 33333 },
    ],
  },
  exact: {
    label: 'Exact (₹)',
    note: 'Custom amounts validated to match the ₹1,000.00 bill total before saving.',
    rows: [
      { name: 'Aarav Sharma', detail: 'Ordered extra coffee', paise: 45000 },
      { name: 'Priya Nair', detail: 'Shared staples', paise: 30000 },
      { name: 'Rohan Verma', detail: 'Snacks & milk', paise: 25000 },
    ],
  },
  percentage: {
    label: 'Percent (%)',
    note: 'Percentages must total 100%; largest-remainder rounding keeps paise exact.',
    rows: [
      { name: 'Aarav Sharma', detail: '50%', paise: 50000 },
      { name: 'Priya Nair', detail: '30%', paise: 30000 },
      { name: 'Rohan Verma', detail: '20%', paise: 20000 },
    ],
  },
};

function MarkerSwash() {
  return (
    <svg
      className="km-marker-swash"
      viewBox="0 0 240 22"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M3 14C55 7 155 6 237 12"
        stroke="var(--sunshine)"
        strokeWidth="14"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [demoMode, setDemoMode] = useState('equal');
  usePageTitle('');

  const activeDemo = SPLIT_DEMO_MODES[demoMode];

  return (
    <>
      <GraffitiBackground variant="landing" />
      <main id="main-content" className="container km-landing">
        {/* Hero */}
        <section className="km-hero-grid" aria-labelledby="hero-heading">
          <div>
            <span className="km-hero-kicker">For flats, PGs &amp; weekend trips</span>
            <h1 id="hero-heading" className="km-hero-title">
              Keep the khata clean, without{' '}
              <span className="km-marker-wrap">
                the spreadsheet.
                <MarkerSwash />
              </span>
            </h1>
            <p className="km-hero-lead">
              Log rent, groceries, Wi-Fi, and evening chai runs in seconds. KhataMate tracks who
              paid what in exact paise and works out the fewest payments to get everyone square.
            </p>

            <div className="km-hero-cta">
              {isAuthenticated ? (
                <Link to="/groups" className="km-btn km-btn--primary km-btn--lg">
                  Open your groups
                </Link>
              ) : (
                <>
                  <Link to="/register" className="km-btn km-btn--primary km-btn--lg">
                    Start a group
                  </Link>
                  <Link to="/login" className="km-btn km-btn--secondary km-btn--lg">
                    Sign in
                  </Link>
                </>
              )}
            </div>

            <p className="km-hero-meta">
              Free for your flat &middot; No phonebook syncing &middot; Invite via 6-char code
            </p>
          </div>

          <aside className="km-ledger-stage" aria-label="Sample group balance sheet">
            <span className="km-hand-note" aria-hidden="true">
              Rohan, pay up! &darr;
            </span>

            <div className="km-ledger-preview">
              <div className="km-ledger-head">
                <span className="km-ledger-group">Indiranagar Flat 402</span>
                <span className="km-ledger-code">CODE: FLAT42</span>
              </div>

              <div className="km-ledger-section">
                <div className="km-ledger-label">Net balances this month</div>
                <div className="km-ledger-rows">
                  {SAMPLE_BALANCES.map((row) => (
                    <div key={row.name} className="km-ledger-row">
                      <span className="km-ledger-person">
                        <Avatar name={row.name} size={28} />
                        <span>{row.name}</span>
                      </span>
                      <MoneyText paise={row.paise} signed animate />
                    </div>
                  ))}
                </div>
              </div>

              <div className="km-ledger-section">
                <div className="km-ledger-label">Simplified settle-up (3 payments)</div>
                <div className="km-ledger-rows">
                  {SAMPLE_SETTLE_UP.map((txn) => (
                    <div key={`${txn.from}-${txn.to}`} className="km-settle-chip">
                      <span>
                        <strong>{txn.from}</strong> pays <strong>{txn.to}</strong>
                      </span>
                      <MoneyText paise={txn.paise} tone="neutral" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </section>

        {/* (a) How it works */}
        <section className="km-section-block" aria-labelledby="how-heading">
          <h2 id="how-heading" className="km-section-heading">
            How it works
            <HandUnderline />
          </h2>
          <p className="km-section-lead">
            Three steps from &ldquo;who paid for the Wi-Fi?&rdquo; to everyone square.
          </p>
          <ol className="km-steps-list">
            {STEPS.map((step) => (
              <li key={step.num} className="km-step-card">
                <div className="km-step-num">{step.num}</div>
                <h3 className="km-step-title">{step.title}</h3>
                <p className="km-step-desc">{step.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* (b) Split your way interactive demo */}
        <section className="km-section-block km-split-showcase" aria-labelledby="split-heading">
          <div>
            <span className="km-hero-kicker">Split your way</span>
            <h2 id="split-heading" className="km-section-heading">
              Exact down to the last paise
              <HandUnderline color="var(--coral)" />
            </h2>
            <p className="km-section-lead" style={{ marginBottom: 0 }}>
              Switch between equal, exact rupee amounts, or percentage splits. Every rupee is stored
              as integer paise so rounding drift never sneaks into your flat ledger.
            </p>
          </div>

          <div className="km-demo-box">
            <div className="km-demo-head">
              <strong>BigBasket Groceries</strong>
              <MoneyText paise={100000} tone="neutral" />
            </div>

            <div className="km-demo-tabs" role="tablist" aria-label="Interactive split demo">
              {Object.entries(SPLIT_DEMO_MODES).map(([key, cfg]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={demoMode === key}
                  className={`km-demo-tab ${demoMode === key ? 'km-demo-tab--active' : ''}`}
                  onClick={() => setDemoMode(key)}
                >
                  {cfg.label}
                </button>
              ))}
            </div>

            <div className="km-demo-rows">
              {activeDemo.rows.map((row) => (
                <div key={row.name} className="km-demo-row">
                  <span>
                    <strong>{row.name}</strong>{' '}
                    <span style={{ color: 'var(--ink-muted)', fontSize: 'var(--text-xs)' }}>
                      ({row.detail})
                    </span>
                  </span>
                  <MoneyText paise={row.paise} tone="neutral" showZeroDecimals />
                </div>
              ))}
            </div>

            <p
              style={{
                marginTop: '0.75rem',
                fontSize: 'var(--text-xs)',
                color: 'var(--ink-muted)',
              }}
            >
              {activeDemo.note}
            </p>
          </div>
        </section>

        {/* (c) Fewest payments explainer */}
        <section className="km-section-block" aria-labelledby="fewest-heading">
          <h2 id="fewest-heading" className="km-section-heading">
            Settle up with the fewest payments
            <HandUnderline color="var(--owed)" />
          </h2>
          <p className="km-section-lead">
            Instead of settling every bill one by one, KhataMate computes each member&apos;s net
            balance and matches the largest debtor with the largest creditor.
          </p>

          <div className="km-compare-grid">
            <div className="km-compare-card">
              <span className="km-compare-tag km-compare-tag--before">Before: 6 payments</span>
              <div className="km-ledger-rows">
                <div className="km-ledger-row">
                  <span>Rohan &rarr; Aarav</span>
                  <span>₹4,500</span>
                </div>
                <div className="km-ledger-row">
                  <span>Rohan &rarr; Priya</span>
                  <span>₹3,900</span>
                </div>
                <div className="km-ledger-row">
                  <span>Priya &rarr; Aarav</span>
                  <span>₹2,050</span>
                </div>
                <div className="km-ledger-row">
                  <span>Meera &rarr; Aarav</span>
                  <span>₹7,700</span>
                </div>
                <div className="km-ledger-row">
                  <span>Aarav &rarr; Meera</span>
                  <span>₹1,850</span>
                </div>
                <div className="km-ledger-row">
                  <span>Meera &rarr; Priya</span>
                  <span>₹1,850</span>
                </div>
              </div>
            </div>

            <div className="km-compare-arrow" aria-hidden="true">
              simplified &rarr;
            </div>

            <div className="km-compare-card km-compare-card--after">
              <span className="km-compare-tag km-compare-tag--after">After: 3 payments</span>
              <div className="km-ledger-rows">
                {SAMPLE_SETTLE_UP.map((txn) => (
                  <div key={`${txn.from}-${txn.to}`} className="km-settle-chip">
                    <span>
                      <strong>{txn.from}</strong> pays <strong>{txn.to}</strong>
                    </span>
                    <MoneyText paise={txn.paise} tone="owed" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* (d) Munshi AI bookkeeper teaser */}
        <section className="km-section-block km-munshi-showcase" aria-labelledby="munshi-heading">
          <div>
            <span className="km-hero-kicker">Meet Munshi</span>
            <h2 id="munshi-heading" className="km-section-heading">
              Your AI bookkeeper inside every group
              <HandUnderline />
            </h2>
            <p className="km-section-lead" style={{ marginBottom: 0 }}>
              Ask Munshi who owes whom or what you spent on groceries this month. Or type{' '}
              <em>&ldquo;paid 450 for chai, split between me and Priya&rdquo;</em> to get an
              editable draft—nothing saves without your confirmation.
            </p>
          </div>

          <div className="km-munshi-sample" aria-label="Example Munshi conversation">
            <div className="km-sample-q">
              How much did we spend on Chai &amp; Snacks this month?
            </div>
            <div className="km-sample-a">
              You spent <strong>₹1,285.00</strong> across 4 Chai &amp; Snacks bills this month—most
              recently Zepto Late Night Snacks (₹565.00) and Chai Point Ginger Tea (₹340.00).
            </div>
          </div>
        </section>

        {/* (e) Final CTA */}
        <section className="km-section-block" aria-label="Get started">
          <div className="km-cta-box">
            <div>
              <h2 className="km-section-heading" style={{ marginBottom: '0.25rem' }}>
                Ready to sort out this month&apos;s khata?
              </h2>
              <p style={{ color: 'var(--ink-muted)', fontSize: 'var(--text-sm)' }}>
                Create a group in ten seconds and invite your flatmates with a code.
              </p>
            </div>
            <Link
              to={isAuthenticated ? '/groups' : '/register'}
              className="km-btn km-btn--primary km-btn--lg"
            >
              {isAuthenticated ? 'Go to your groups' : 'Start a group'}
            </Link>
          </div>
        </section>
      </main>

      <footer className="km-footer">
        <div className="container km-footer-inner">
          <span>Built by Karan Garg</span>
          <a
            href="https://github.com/Drakowarrior/frigga-technical-task"
            target="_blank"
            rel="noreferrer"
          >
            GitHub Repository
          </a>
        </div>
      </footer>
    </>
  );
}
