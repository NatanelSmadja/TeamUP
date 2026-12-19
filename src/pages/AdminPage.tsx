import PlayerAvatar from '../components/PlayerAvatar';
import {useEffect, useState} from 'react';
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {BellRing, CalendarCheck, Copy, Edit3, ExternalLink, Lock, Plus, Shuffle, Trash2, Unlock, UserMinus, UserPlus} from 'lucide-react';
import {Link, useNavigate} from 'react-router-dom';
import {toast} from 'sonner';
import {Badge, Button, Card, FieldHelp, Input, Tooltip} from '../components/ui';
import {useGroup, canManage, isSystemAdmin} from '../hooks/useGroup';
import {useAuth} from '../contexts/AuthContext';
import {supabase} from '../lib/supabase';
import {statusLabel, fullName, isPollPast} from '../lib/utils';
import type {Match} from '../types';
import {useRealtimeInvalidation} from '../hooks/useRealtime';
import {RatingAuditPanel} from '../components/RatingAuditPanel';

const dayNames = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const localDateValue = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const nextWeekday = (day: number) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  const add = (day - d.getDay() + 7) % 7;
  d.setDate(d.getDate() + add);
  return localDateValue(d);
};
const sundayOfWeek = (offset = 0) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay() + offset * 7);
  return localDateValue(d);
};
const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('he-IL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
const perms = [
  ['create_match', 'פתיחת משחקים'],
  ['edit_match', 'עריכת פרטי משחק'],
  ['close_registration', 'סגירה ופתיחה של הרשמה'],
  ['manage_registrations', 'שליחת תזכורות להרשמה'],
  ['generate_teams', 'יצירת וחלוקת קבוצות'],
  ['edit_teams', 'עריכת קבוצות ושחקנים'],
  ['enter_results', 'ניהול תוצאות ושערים'],
  ['open_ratings', 'פתיחת דירוגים'],
  ['view_rating_audit', 'צפייה בפירוט דירוגים'],
  ['manage_polls', 'פתיחה וניהול סקרים'],
  ['manage_members', 'ניהול שחקנים ובקשות'],
];

type Tab = 'matches' | 'ratings' | 'polls' | 'members';
export default function AdminPage() {
  const {data: g} = useGroup();
  const navigate = useNavigate();
  const {profile} = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>(() => {
    const requested = new URLSearchParams(location.search).get('tab');
    return requested === 'members' || requested === 'polls' || requested === 'ratings' ? requested : 'matches';
  });
  const [open, setOpen] = useState(false);
  const [pollOpen, setPollOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState(2);
  const [f, setF] = useState({
    title: 'משחק TEAMUP',
    match_date: nextWeekday(2),
    start_time: '21:00',
    end_time: '22:30',
    location: 'Gol Time',
    capacity: '15',
    team_count: '3',
    team_size: '5',
    price_per_player: '0',
  });
  const [pollForm, setPollForm] = useState({
    title: 'סקר זמינות למשחק',
    week_start: sundayOfWeek(0),
    description: '',
  });
  const isMainAdmin = g?.member.role === 'admin' || g?.group.owner_id === g?.member.user_id;
  const canCreateMatch = canManage(g, 'create_match'),
    canCloseRegistration = canManage(g, 'close_registration'),
    canManageRegistrations = canManage(g, 'manage_registrations'),
    canGenerateTeams = canManage(g, 'generate_teams'),
    canManageResults = canManage(g, 'enter_results'),
    canOpenRatings = canManage(g, 'open_ratings'),
    canViewRatingAudit = isSystemAdmin(profile) || canManage(g, 'view_rating_audit'),
    canManagePolls = canManage(g, 'manage_polls'),
    canManageMembers = canManage(g, 'manage_members');
  const canManageMatches = canCreateMatch || canCloseRegistration || canManageRegistrations || canGenerateTeams || canManageResults || canOpenRatings;
  const allowed = canManageMatches || canViewRatingAudit || canManagePolls || canManageMembers;
  useEffect(() => {
    if (!allowed) return;
    const fallback: Tab = canManageMatches ? 'matches' : canViewRatingAudit ? 'ratings' : canManagePolls ? 'polls' : 'members';
    if (tab === 'matches' && !canManageMatches) setTab(fallback);
    else if (tab === 'ratings' && !canViewRatingAudit) setTab(fallback);
    else if (tab === 'polls' && !canManagePolls) setTab(fallback);
    else if (tab === 'members' && !canManageMembers) setTab(fallback);
  }, [allowed, tab, canManageMatches, canViewRatingAudit, canManagePolls, canManageMembers]);
  const {data: matches = []} = useQuery({
    queryKey: ['admin-matches', g?.group.id],
    enabled: !!g && canManageMatches,
    queryFn: async () => {
      const {data, error} = await supabase.from('matches').select('*').eq('group_id', g!.group.id).order('match_date', {ascending: false}).order('start_time', {ascending: false});
      if (error) throw error;
      return data as Match[];
    },
  });
  const {data: polls = []} = useQuery({
    queryKey: ['admin-polls', g?.group.id],
    enabled: !!g && canManagePolls,
    queryFn: async () => {
      const {data, error} = await supabase.from('weekly_polls').select('*,availability_votes(count),weekly_poll_responses(count)').eq('group_id', g!.group.id).order('week_start', {ascending: false}).order('created_at', {ascending: false});
      if (error) throw error;
      return data || [];
    },
  });
  const {data: members = []} = useQuery({
    queryKey: ['admin-members', g?.group.id],
    enabled: !!g && canManageMembers,
    queryFn: async () => {
      const {data, error} = await supabase.from('group_members').select('*,profiles(*),member_permissions(permission_key)').eq('group_id', g!.group.id).order('joined_at');
      if (error) throw error;
      return data as any[];
    },
  });
  useRealtimeInvalidation(
    `admin-${g?.group.id}`,
    ['matches', 'match_registrations', 'group_members', 'member_permissions', 'weekly_polls', 'availability_votes', 'weekly_poll_responses'],
    [
      ['admin-matches', g?.group.id],
      ['admin-members', g?.group.id],
      ['admin-polls', g?.group.id],
    ],
    !!g && allowed,
  );
  const create = useMutation({
    mutationFn: async () => {
      const teamCount = Number(f.team_count),
        teamSize = Number(f.team_size),
        capacity = Number(f.capacity);
      if (!Number.isInteger(teamCount) || teamCount < 2 || teamCount > 4) throw new Error('מספר הקבוצות צריך להיות בין 2 ל־4.');
      if (!Number.isInteger(teamSize) || teamSize < 1) throw new Error('גודל קבוצה צריך להיות לפחות שחקן אחד.');
      if (!Number.isInteger(capacity) || capacity < teamCount) throw new Error('יעד הנרשמים צריך להיות לפחות כמספר הקבוצות, כדי שלא תיווצר קבוצה ריקה.');
      const {error} = await supabase.rpc('create_match_secure', {
        p_group_id: g!.group.id,
        p_title: f.title,
        p_match_date: f.match_date,
        p_start_time: f.start_time,
        p_end_time: f.end_time || null,
        p_location: f.location,
        p_capacity: capacity,
        p_team_count: teamCount,
        p_team_size: teamSize,
        p_price_per_player: +f.price_per_player,
      });
      if (error) {
        if (error.message.includes('matches_team_count_check')) throw new Error('מספר הקבוצות צריך להיות בין 2 ל־4.');
        throw error;
      }
    },
    onSuccess: () => {
      toast.success('ההרשמה נפתחה');
      setOpen(false);
      qc.invalidateQueries();
    },
    onError: (e: any) => toast.error(e.message),
  });
  const createPoll = useMutation({
    mutationFn: async () => {
      const {data, error} = await supabase.rpc('create_weekly_poll_secure', {
        p_group_id: g!.group.id,
        p_title: pollForm.title.trim() || 'סקר זמינות',
        p_description: pollForm.description.trim() || null,
        p_week_start: pollForm.week_start,
      });
      if (error) throw error;
      return {id: data as string};
    },
    onSuccess: (row) => {
      toast.success('הסקר נפתח');
      setPollOpen(false);
      qc.invalidateQueries({queryKey: ['admin-polls', g?.group.id]});
      window.location.assign(`/availability?poll=${row.id}`);
    },
    onError: (e: any) => toast.error(e.message),
  });
  const rpc = async (name: string, args: any, success: string, onSuccess?: () => void) => {
    const {error} = await supabase.rpc(name, args);
    if (error) toast.error(error.message);
    else {
      toast.success(success);
      qc.invalidateQueries();
      onSuccess?.();
    }
  };
  const updatePoll = async (id: string, patch: any, success: string) => {
    const {error} = await supabase.rpc('update_weekly_poll_secure', {
      p_poll_id: id,
      p_title: patch.title ?? null,
      p_week_start: patch.week_start ?? null,
      p_status: patch.status ?? null,
    });
    if (error) toast.error(error.message);
    else {
      toast.success(success);
      qc.invalidateQueries({queryKey: ['admin-polls', g?.group.id]});
    }
  };
  const editPoll = async (p: any) => {
    const title = prompt('שם הסקר', p.title || 'סקר זמינות');
    if (title === null) return;
    const week = prompt('תאריך תחילת השבוע בפורמט YYYY-MM-DD', p.week_start);
    if (week === null) return;
    await updatePoll(p.id, {title: title.trim() || 'סקר זמינות', week_start: week}, 'הסקר עודכן');
  };
  const deletePoll = async (p: any) => {
    if (!confirm(`למחוק את “${p.title || 'הסקר'}” ואת כל ההצבעות שלו?`)) return;
    const {error} = await supabase.rpc('delete_weekly_poll_secure', {p_poll_id: p.id});
    if (error) toast.error(error.message);
    else {
      toast.success('הסקר נמחק');
      qc.invalidateQueries({queryKey: ['admin-polls', g?.group.id]});
    }
  };
  const duplicatePoll = async (p: any) => {
    const {data, error} = await supabase.rpc('duplicate_weekly_poll', {
      p_poll_id: p.id,
      p_week_start: null,
    });
    if (error) toast.error(error.message);
    else {
      toast.success('הסקר שוכפל לשבוע הבא');
      qc.invalidateQueries({queryKey: ['admin-polls', g?.group.id]});
      return data;
    }
  };
  const togglePerm = async (m: any, key: string, on: boolean) => {
    const {error} = await supabase.rpc('set_group_member_permission', {
      p_member_id: m.id,
      p_permission: key,
      p_enabled: on,
    });
    if (error) return toast.error(error.message);
    toast.success('ההרשאות עודכנו');
    qc.invalidateQueries({queryKey: ['admin-members', g?.group.id]});
    qc.invalidateQueries({queryKey: ['my-groups']});
  };
  if (!allowed) return <Card>אין לך הרשאת ניהול.</Card>;
  return (
    <div className="admin-page space-y-5">
      <div className="page-heading admin-page-heading">
        <div>
          <p>שליטה במשחקים, סקרים, הרשאות וחברי הקבוצה</p>
          <h1 data-tour="heading">מרכז ניהול</h1>
        </div>
        <div className="segmented">
          {canManageMatches && (
            <button className={tab === 'matches' ? 'active' : ''} onClick={() => setTab('matches')}>
              משחקים
            </button>
          )}
          {canManagePolls && (
            <button className={tab === 'polls' ? 'active' : ''} onClick={() => setTab('polls')}>
              סקרים
            </button>
          )}
          {canViewRatingAudit && (
            <button className={tab === 'ratings' ? 'active' : ''} onClick={() => setTab('ratings')}>
              ביקורת דירוגים
            </button>
          )}
          {canManageMembers && (
            <button className={tab === 'members' ? 'active' : ''} onClick={() => setTab('members')}>
              שחקנים
            </button>
          )}
        </div>
      </div>
      <section className="admin-command-summary" aria-label="מצב הקבוצה">
        {canManageMatches && <button onClick={() => setTab('matches')}><span>משחקים פעילים</span><strong>{matches.filter((match) => !['completed', 'cancelled'].includes(match.status)).length}</strong><small>פתיחה, הרשמה וחלוקה</small></button>}
        {canManagePolls && <button onClick={() => setTab('polls')}><span>סקרים פתוחים</span><strong>{polls.filter((poll: any) => poll.status === 'open' && !isPollPast(poll.week_start)).length}</strong><small>זמינות לשבוע הקרוב</small></button>}
        {canManageMembers && <button onClick={() => setTab('members')}><span>שחקנים פעילים</span><strong>{members.filter((member: any) => member.status === 'active').length}</strong><small>חברים והרשאות</small></button>}
      </section>
      {tab === 'ratings' && canViewRatingAudit && g && <RatingAuditPanel groupId={g.group.id}/>}
      {tab === 'matches' && canManageMatches && (
        <>
          {canCreateMatch && (
            <Button data-tour="admin-create" onClick={() => setOpen(!open)} title="פתיחת טופס ליצירת משחק">
              <Plus size={18} />
              משחק חדש
            </Button>
          )}
          {open && canCreateMatch && (
            <Card data-tour="admin-form" className="form-card match-create-form">
              <div className="form-card-header">
                <h2>פתיחת הרשמה חדשה</h2>
                <p>אפשר לפתוח כמה משחקים באותו שבוע. כל משחק נשמר ומופיע בנפרד.</p>
              </div>
              <div className="form-grid">
                <div>
                  <FieldHelp title="שם המשחק">כותרת ייחודית תעזור להבדיל בין משחקים באותו שבוע.</FieldHelp>
                  <Input value={f.title} onChange={(e) => setF({...f, title: e.target.value})} />
                </div>
                <div>
                  <FieldHelp title="מיקום">שם המתחם או המגרש.</FieldHelp>
                  <Input value={f.location} onChange={(e) => setF({...f, location: e.target.value})} />
                </div>
                <div className="md:col-span-2 match-date-field">
                  <FieldHelp title="באיזה יום משחקים?">בחירת יום ממלאת את התאריך הקרוב אוטומטית.</FieldHelp>
                  <div className="weekday-picker">
                    {dayNames.map((name, i) => (
                      <button
                        type="button"
                        key={name}
                        className={selectedDay === i ? 'active' : ''}
                        onClick={() => {
                          setSelectedDay(i);
                          setF({...f, match_date: nextWeekday(i)});
                        }}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  <div className="date-preview">
                    <span>התאריך שנבחר</span>
                    <Input type="date" value={f.match_date} onChange={(e) => setF({...f, match_date: e.target.value})} />
                  </div>
                </div>
                <div>
                  <FieldHelp title="שעות">שעת התחלה ושעת סיום.</FieldHelp>
                  <div className="grid grid-cols-2 gap-2">
                    <Input type="time" value={f.start_time} onChange={(e) => setF({...f, start_time: e.target.value})} />
                    <Input type="time" value={f.end_time} onChange={(e) => setF({...f, end_time: e.target.value})} />
                  </div>
                </div>
              </div>
              <div data-tour="admin-planning" className="match-planning-section">
                <h3 className="field-group-title">תכנון שחקנים וקבוצות</h3>
                <div className="form-grid triple">
                  <div>
                    <FieldHelp title="יעד נרשמים">מספר המקומות בהרשמה.</FieldHelp>
                    <Input type="number" value={f.capacity} onChange={(e) => setF({...f, capacity: e.target.value})} />
                  </div>
                  <div>
                    <FieldHelp title="מקסימום קבוצות">לפחות שתי קבוצות נדרשות למשחק.</FieldHelp>
                    <Input type="number" min={2} step={1} value={f.team_count} onChange={(e) => setF({...f, team_count: e.target.value})} />
                  </div>
                  <div>
                    <FieldHelp title="גודל קבוצה רצוי">משמש לחלוקה האוטומטית.</FieldHelp>
                    <Input type="number" value={f.team_size} onChange={(e) => setF({...f, team_size: e.target.value})} />
                  </div>
                </div>
              </div>
              <Button className="form-submit-button" disabled={!f.match_date || !Number.isInteger(Number(f.team_count)) || Number(f.team_count) < 2 || create.isPending} onClick={() => create.mutate()}>
                פתיחת הרשמה
              </Button>
            </Card>
          )}
          <div data-tour="admin-match-list" className="admin-match-list">
            {matches.map((m) => (
              <Card key={m.id}>
                <div className="admin-match-row">
                  <div>
                    <Badge>{statusLabel(m.status)}</Badge>
                    <h2>{m.title}</h2>
                    <p>
                      {formatDate(m.match_date)} · {m.start_time.slice(0, 5)}
                    </p>
                  </div>
                  <div className="action-row">
                    <Link to={`/matches/${m.id}`}><Button variant="ghost"><ExternalLink size={16}/>למסך המשחק</Button></Link>
                    {m.status === 'registration_open' && (canManageRegistrations || canCreateMatch) && (
                      <Tooltip label="שליחת התראה למי שעדיין לא רשום">
                        <Button variant="secondary" onClick={() => rpc('notify_missing_players', {p_match_id: m.id}, 'נשלחה קריאה לשחקנים')}>
                          <BellRing size={17} />
                          חסרים
                        </Button>
                      </Tooltip>
                    )}
                    {m.status === 'registration_open' && canCloseRegistration && (
                      <>
                        <Button variant="secondary" onClick={() => rpc('set_match_registration', {p_match_id: m.id, p_open: false}, 'ההרשמה נסגרה')}>
                          <Lock size={17} />
                          סגירה
                        </Button>
                      </>
                    )}
                    {m.status === 'registration_closed' && canCloseRegistration && (
                      <Button variant="secondary" onClick={() => rpc('set_match_registration', {p_match_id: m.id, p_open: true}, 'ההרשמה נפתחה מחדש')}>
                        <Unlock size={17} />
                        פתיחה
                      </Button>
                    )}
                    {m.status === 'registration_closed' && canGenerateTeams && (
                      <Button variant="secondary" onClick={() => rpc('generate_balanced_teams', {p_match_id: m.id}, 'הקבוצות נוצרו', () => navigate(`/matches/${m.id}?group=${m.group_id}&reveal=teams`))}>
                        <Shuffle size={17} />
                        ערבוב
                      </Button>
                    )}
                    {m.status === 'completed' && !m.ratings_open && canOpenRatings && (
                      <Button variant="secondary" onClick={() => rpc('open_match_ratings', {p_match_id: m.id}, 'הדירוג נפתח')}>
                        פתיחת דירוג
                      </Button>
                    )}
                    {isMainAdmin && (
                      <Button variant="danger" onClick={() => confirm('למחוק את המשחק וכל הנתונים שלו?') && rpc('delete_match', {p_match_id: m.id}, 'המשחק נמחק')}>
                        <Trash2 size={17} />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
      {tab === 'polls' && canManagePolls && (
        <>
          <Button onClick={() => setPollOpen(!pollOpen)}>
            <CalendarCheck size={18} />
            סקר חדש
          </Button>
          {pollOpen && (
            <Card className="form-card poll-create-form">
              <div className="form-card-header">
                <h2>פתיחת סקר חדש</h2>
                <p>אפשר ליצור כמה סקרים באותו שבוע, למשל סקר נפרד לכל משחק מתוכנן.</p>
              </div>
              <div className="form-grid">
                <div>
                  <FieldHelp title="שם הסקר">לדוגמה: “משחק שלישי” או “משחק שישי בבוקר”.</FieldHelp>
                  <Input value={pollForm.title} onChange={(e) => setPollForm({...pollForm, title: e.target.value})} />
                </div>
                <div>
                  <FieldHelp title="השבוע שאליו הסקר שייך">ברירת המחדל היא השבוע הנוכחי.</FieldHelp>
                  <Input type="date" value={pollForm.week_start} onChange={(e) => setPollForm({...pollForm, week_start: e.target.value})} />
                </div>
                <div className="md:col-span-2">
                  <FieldHelp title="הסבר אופציונלי">מידע שהשחקנים צריכים לדעת.</FieldHelp>
                  <Input value={pollForm.description} onChange={(e) => setPollForm({...pollForm, description: e.target.value})} />
                </div>
              </div>
              <Button className="form-submit-button" disabled={createPoll.isPending || !pollForm.week_start} onClick={() => createPoll.mutate()}>
                פתיחת הסקר
              </Button>
            </Card>
          )}
          <div className="admin-match-list">
            {polls.map((p: any) => {
              const voteCount = p.availability_votes?.[0]?.count || 0;
              const unavailableCount = p.weekly_poll_responses?.[0]?.count || 0;
              return (
                <Card key={p.id}>
                  <div className="admin-match-row">
                    <div>
                      <Badge>{isPollPast(p.week_start) ? 'ההצבעה עברה' : p.status === 'open' ? 'פתוח' : 'סגור'}</Badge>
                      <h2>{p.title || 'סקר זמינות'}</h2>
                      <p>
                        {formatDate(p.week_start)} · {voteCount} בחירות ימים · {unavailableCount} לא יכולים
                      </p>
                    </div>
                    <div className="action-row">
                      <Button variant="secondary" onClick={() => location.assign(`/availability?poll=${p.id}`)}>
                        צפייה
                      </Button>
                      <Button variant="secondary" onClick={() => editPoll(p)}>
                        <Edit3 size={16} />
                        עריכה
                      </Button>
                      {p.status === 'open' ? (
                        <Button
                          variant="secondary"
                          onClick={() =>
                            updatePoll(
                              p.id,
                              {
                                status: 'closed',
                                closed_at: new Date().toISOString(),
                              },
                              'הסקר נסגר',
                            )
                          }
                        >
                          <Lock size={16} />
                          סגירה
                        </Button>
                      ) : (
                        <Button variant="secondary" onClick={() => updatePoll(p.id, {status: 'open', closed_at: null}, 'הסקר נפתח מחדש')}>
                          <Unlock size={16} />
                          פתיחה
                        </Button>
                      )}
                      <Button variant="secondary" onClick={() => duplicatePoll(p)}>
                        <Copy size={16} />
                        שכפול
                      </Button>
                      <Button variant="danger" onClick={() => deletePoll(p)}>
                        <Trash2 size={16} />
                        מחיקה
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
            {!polls.length && (
              <Card className="empty-state">
                <CalendarCheck />
                <h2>אין סקרים</h2>
                <p>פתח את הסקר הראשון לקבוצה.</p>
              </Card>
            )}
          </div>
        </>
      )}
      {tab === 'members' && canManageMembers && (
        <div className="member-admin-grid">
          {!isMainAdmin && (
            <Card>
              <p className="empty-inline">אפשר לנהל שחקנים ובקשות הצטרפות. שינוי הרשאות נשאר בידי מנהל הקבוצה.</p>
            </Card>
          )}
          {members.map((m: any) => (
            <Card key={m.id} className={m.status !== 'active' ? 'member-inactive' : ''}>
              <div className="member-head">
                <PlayerAvatar profile={m.profiles} className="player-avatar"/>
                <div>
                  <h2>{fullName(m.profiles)}</h2>
                  <p>{m.role === 'admin' ? 'מנהל קבוצה' : m.role === 'moderator' ? 'מורשה לפי הרשאות' : m.status === 'active' ? 'חבר פעיל' : 'הוסר מהקבוצה'}</p>
                </div>
              </div>
              {m.role !== 'admin' && (
                <>
                  {m.status === 'active' && isMainAdmin && (
                    <div className="permission-grid">
                      {perms.map(([key, label]) => {
                        const on = m.member_permissions?.some((p: any) => p.permission_key === key);
                        return (
                          <label key={key}>
                            <span>{label}</span>
                            <input type="checkbox" checked={on} onChange={(e) => togglePerm(m, key, e.target.checked)} />
                          </label>
                        );
                      })}
                    </div>
                  )}
                  <div className="action-row mt-4">
                    {m.status === 'active' ? (
                      <>
                        <Button variant="danger" onClick={() => confirm('להסיר את השחקן?') && rpc('remove_group_member', {p_member_id: m.id, p_permanent: false}, 'השחקן הוסר')}>
                          <UserMinus size={17} />
                          הסרה
                        </Button>
                        <Button variant="ghost" onClick={() => confirm('מחיקה קבועה. להמשיך?') && rpc('remove_group_member', {p_member_id: m.id, p_permanent: true}, 'המשתמש נמחק')}>
                          <Trash2 size={17} />
                          מחיקה קבועה
                        </Button>
                      </>
                    ) : (
                      <Button onClick={() => rpc('restore_group_member', {p_member_id: m.id}, 'השחקן הוחזר')}>
                        <UserPlus size={17} />
                        החזרה
                      </Button>
                    )}
                  </div>
                </>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
