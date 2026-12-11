import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { createGroup, fetchGroups, joinGroup } from '../api/groups.api.js';
import { useAuth } from '../hooks/useAuth.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useToast } from '../hooks/useToast.js';
import { createGroupSchema, joinGroupSchema } from '../validators/group.schema.js';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  GraffitiBackground,
  HandUnderline,
  Input,
  Modal,
  MoneyText,
  Skeleton,
} from '../components/ui/index.js';
import './GroupsPage.css';

export function GroupsPage() {
  usePageTitle('Your groups');
  const { user } = useAuth();
  const { addToast } = useToast();

  const [groups, setGroups] = useState([]);
  const [groupNets, setGroupNets] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createValues, setCreateValues] = useState({ name: '', description: '' });
  const [createErrors, setCreateErrors] = useState({});
  const [creating, setCreating] = useState(false);

  const [joinOpen, setJoinOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchGroups();
      setGroups(list);
      const entries = list.map((g) => [g._id, g.myNetPaise ?? 0]);
      setGroupNets(Object.fromEntries(entries));
    } catch (err) {
      setError(err.message || 'Could not load your groups.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totals = useMemo(() => {
    let owedToYou = 0;
    let youOwe = 0;
    for (const net of Object.values(groupNets)) {
      if (net > 0) owedToYou += net;
      else if (net < 0) youOwe += -net;
    }
    return {
      owedToYou,
      youOwe,
      net: owedToYou - youOwe,
    };
  }, [groupNets]);

  async function handleCopyCode(code) {
    try {
      await navigator.clipboard.writeText(code);
      addToast(`Copied invite code ${code}`, { tone: 'success' });
    } catch {
      addToast(`Invite code: ${code}`);
    }
  }

  async function handleCreateSubmit(e) {
    e.preventDefault();
    const parsed = createGroupSchema.safeParse(createValues);
    if (!parsed.success) {
      const next = {};
      for (const issue of parsed.error.issues) {
        if (!next[issue.path[0]]) next[issue.path[0]] = issue.message;
      }
      setCreateErrors(next);
      return;
    }

    setCreating(true);
    try {
      const created = await createGroup(parsed.data);
      setGroups((prev) => [created, ...prev]);
      setGroupNets((prev) => ({ ...prev, [created._id]: 0 }));
      setCreateValues({ name: '', description: '' });
      setCreateErrors({});
      setCreateOpen(false);
      addToast(`Created "${created.name}" (Code: ${created.inviteCode})`, { tone: 'success' });
    } catch (err) {
      setCreateErrors({ form: err.message });
    } finally {
      setCreating(false);
    }
  }

  async function handleJoinSubmit(e) {
    e.preventDefault();
    const parsed = joinGroupSchema.safeParse({ inviteCode });
    if (!parsed.success) {
      setJoinError(parsed.error.issues[0]?.message || 'Enter a valid invite code');
      return;
    }

    setJoining(true);
    setJoinError('');
    try {
      const joined = await joinGroup(parsed.data.inviteCode);
      setGroups((prev) => [joined, ...prev]);
      setInviteCode('');
      setJoinOpen(false);
      addToast(`Joined "${joined.name}"`, { tone: 'success' });
      loadDashboard();
    } catch (err) {
      setJoinError(err.message || 'Could not join group');
    } finally {
      setJoining(false);
    }
  }

  return (
    <>
      <GraffitiBackground variant="app" />
      <main id="main-content" className="container km-dash">
        <div className="km-dash-header">
          <div>
            <h1 className="km-dash-title">
              Your groups
              <HandUnderline />
            </h1>
            <p className="km-dash-sub">Signed in as {user?.name}</p>
          </div>

          <div className="km-dash-actions">
            <Button variant="ghost" onClick={() => setJoinOpen(true)}>
              Join with code
            </Button>
            <Button onClick={() => setCreateOpen(true)}>+ New group</Button>
          </div>
        </div>

        {loading ? (
          <>
            <div className="km-summary-strip">
              <Skeleton height="5.5rem" />
              <Skeleton height="5.5rem" />
              <Skeleton height="5.5rem" />
            </div>
            <div className="km-groups-grid">
              <Skeleton height="10rem" />
              <Skeleton height="10rem" />
            </div>
          </>
        ) : error ? (
          <div className="km-error-box" role="alert">
            <p>{error}</p>
            <Button variant="secondary" size="sm" onClick={loadDashboard}>
              Try again
            </Button>
          </div>
        ) : (
          <>
            <section className="km-summary-strip" aria-label="Overall balance summary">
              <Card className="km-stat-card" flat>
                <span className="km-stat-label">You are owed</span>
                <span className="km-stat-value">
                  <MoneyText
                    paise={totals.owedToYou}
                    tone={totals.owedToYou > 0 ? 'owed' : 'neutral'}
                    animate
                  />
                </span>
              </Card>
              <Card className="km-stat-card" flat>
                <span className="km-stat-label">You owe</span>
                <span className="km-stat-value">
                  <MoneyText
                    paise={totals.youOwe}
                    tone={totals.youOwe > 0 ? 'owe' : 'neutral'}
                    animate
                  />
                </span>
              </Card>
              <Card className="km-stat-card" flat>
                <span className="km-stat-label">Overall net</span>
                <span className="km-stat-value">
                  <MoneyText paise={totals.net} signed animate />
                </span>
              </Card>
            </section>

            {groups.length === 0 ? (
              <Card>
                <EmptyState
                  title="Ready for your first khata?"
                  description="Get your flat, PG, or trip crew set up in three quick steps:"
                  action={
                    <div>
                      <ol className="km-checklist">
                        <li className="km-checklist-item">
                          <span className="km-checklist-num">1</span>
                          <span>Create a group</span>
                        </li>
                        <li className="km-checklist-item">
                          <span className="km-checklist-num">2</span>
                          <span>Share the 6-character invite code</span>
                        </li>
                        <li className="km-checklist-item">
                          <span className="km-checklist-num">3</span>
                          <span>Add your first expense</span>
                        </li>
                      </ol>
                      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <Button onClick={() => setCreateOpen(true)}>+ New group</Button>
                        <Button variant="secondary" onClick={() => setJoinOpen(true)}>
                          Join with code
                        </Button>
                      </div>
                    </div>
                  }
                />
              </Card>
            ) : (
              <section className="km-groups-grid" aria-label="Your groups">
                {groups.map((group) => {
                  const net = groupNets[group._id] || 0;
                  return (
                    <Card key={group._id} className="km-group-card">
                      <div>
                        <div className="km-group-top">
                          <div>
                            <Link to={`/groups/${group._id}`} className="km-group-name">
                              {group.name}
                            </Link>
                            {group.description && (
                              <p className="km-group-desc">{group.description}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            className="km-code-btn"
                            onClick={() => handleCopyCode(group.inviteCode)}
                            aria-label={`Copy invite code ${group.inviteCode}`}
                            title="Copy invite code"
                          >
                            {group.inviteCode}
                          </button>
                        </div>
                      </div>

                      <div className="km-group-bottom">
                        <div
                          className="km-avatar-stack"
                          aria-label={`${group.members.length} members`}
                        >
                          {group.members.slice(0, 5).map((member) => (
                            <Avatar key={member._id} name={member.name} size={30} />
                          ))}
                        </div>

                        <div className="km-group-balance">
                          {net === 0 ? (
                            <span style={{ color: 'var(--ink-subtle)' }}>All square</span>
                          ) : net > 0 ? (
                            <span>
                              Owed <MoneyText paise={net} tone="owed" />
                            </span>
                          ) : (
                            <span>
                              You owe <MoneyText paise={-net} tone="owe" />
                            </span>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </section>
            )}
          </>
        )}

        <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create a new group">
          <form className="km-modal-form" onSubmit={handleCreateSubmit} noValidate>
            {createErrors.form && (
              <span className="km-field-error" role="alert">
                {createErrors.form}
              </span>
            )}
            <Input
              label="Group name"
              placeholder="Indiranagar Flat 402"
              value={createValues.name}
              onChange={(e) => {
                setCreateValues((p) => ({ ...p, name: e.target.value }));
                setCreateErrors((p) => ({ ...p, name: undefined }));
              }}
              error={createErrors.name}
            />
            <Input
              label="Description (optional)"
              placeholder="Rent, groceries, and chai runs"
              value={createValues.description}
              onChange={(e) => setCreateValues((p) => ({ ...p, description: e.target.value }))}
              error={createErrors.description}
            />
            <div className="km-modal-actions">
              <Button variant="ghost" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={creating}>
                Create group
              </Button>
            </div>
          </form>
        </Modal>

        <Modal open={joinOpen} onClose={() => setJoinOpen(false)} title="Join a group">
          <form className="km-modal-form" onSubmit={handleJoinSubmit} noValidate>
            <Input
              label="Invite code"
              placeholder="FLAT42"
              value={inviteCode}
              onChange={(e) => {
                setInviteCode(e.target.value.toUpperCase());
                setJoinError('');
              }}
              error={joinError}
              hint="Ask a roommate for their 6-character group code."
            />
            <div className="km-modal-actions">
              <Button variant="ghost" onClick={() => setJoinOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={joining}>
                Join group
              </Button>
            </div>
          </form>
        </Modal>
      </main>
    </>
  );
}
