import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { Avatar, HandUnderline, MoneyText } from '../components/ui/index.js';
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

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  usePageTitle('');

  return (
    <main id="main-content" className="container km-landing">
      <section className="km-hero-grid" aria-labelledby="hero-heading">
        <div>
          <span className="km-hero-kicker">For flats, PGs &amp; weekend trips</span>
          <h1 id="hero-heading" className="km-hero-title">
            Keep the khata clean,{' '}
            <span className="km-hero-highlight">
              without the spreadsheet.
              <HandUnderline />
            </span>
          </h1>
          <p className="km-hero-lead">
            Log rent, groceries, Wi-Fi, and evening chai runs in seconds. KhataMate tracks who paid
            what in exact paise and works out the fewest payments to get everyone square.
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

          <div className="km-hero-notes">
            <p>
              <strong>Equal, exact, or percentage splits</strong> — remainder paise are handled
              deterministically so totals always match.
            </p>
            <p>
              <strong>Invite with a 6-character code</strong> — roommates join in one step, no
              phonebook syncing required.
            </p>
          </div>
        </div>

        <aside className="km-ledger-preview" aria-label="Sample group balance sheet">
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
                  <MoneyText paise={row.paise} signed />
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
        </aside>
      </section>
    </main>
  );
}
