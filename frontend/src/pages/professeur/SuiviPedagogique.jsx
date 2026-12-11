import { useEffect, useMemo, useRef, useState } from 'react';
import { FiLoader, FiPrinter, FiDownload, FiCheck, FiX, FiSave, FiEdit2, FiTrash2 } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { openAbsenceDocument } from '../../utils/absenceDocument';
import { downloadHomeworkAttachment } from '../../utils/homeworkAttachment';
import { saveFile } from '../../utils/native';
import useEvaluations from '../../hooks/useEvaluations';
import CoranTeacherPanel from '../../components/coran/CoranTeacherPanel';
import AppreciationsPanel from '../../components/appreciations/AppreciationsPanel';
import NotesScolaireTeacherPanel from '../../components/notesScolaires/NotesScolaireTeacherPanel';
import CoranBulletin from '../../components/coran/CoranBulletin';
import LiaisonTeacherPanel from '../../components/liaison/LiaisonTeacherPanel';

/* ─── Teal teacher palette ─────────────────────────────────────────────────── */
const T = {
  primary: '#0f766e',
  hover:   '#0d6761',
  light:   '#f0fdfa',
  light2:  '#ccfbf1',
  border:  '#5eead4',
  dark:    '#134e4a',
  mid:     '#14b8a6',
};

/* ─── Responsive styles ────────────────────────────────────────────────────── */
const STYLES = `
  :root { --ep: #0f766e; --ep-light: #f0fdfa; --ep-light2: #ccfbf1; --ep-border: #5eead4; }

  .ep-header     { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:14px; }
  .ep-pills      { display:flex; gap:6px; flex-wrap:wrap; }
  .ep-pill       { display:flex; align-items:center; gap:6px; padding:5px 14px 5px 7px; border-radius:999px; border:none; cursor:pointer; font-family:var(--amc-font-family); font-size:13px; font-weight:600; transition:all .15s; background:#fff; color:var(--amc-text); box-shadow:var(--amc-shadow); outline:1.5px solid var(--amc-border); white-space:nowrap; }
  .ep-pill.active{ background:var(--ep); color:#fff; outline-color:var(--ep); box-shadow:0 2px 8px rgba(15,118,110,.35); }

  .ep-tabs       { display:grid; grid-template-columns:repeat(5,1fr); border-radius:var(--amc-border-radius-lg); overflow:hidden; border:1px solid var(--amc-border); background:var(--amc-light-bg-2); margin-bottom:18px; box-shadow:var(--amc-shadow); }
  .ep-tab        { display:flex; flex-direction:column; align-items:center; gap:3px; padding:9px 4px; border:none; cursor:pointer; background:transparent; color:#6B7280; font-family:var(--amc-font-family); font-size:11px; font-weight:500; transition:background .15s,color .15s; text-align:center; line-height:1.2; }
  .ep-tab.active { background:var(--ep); color:#fff; font-weight:700; }
  .ep-tab-icon   { font-size:16px; line-height:1; }
  .ep-tab + .ep-tab { border-left:1px solid var(--amc-border); }
  .ep-tab.active + .ep-tab { border-left-color:var(--ep); }

  .ep-sec        { background:#fff; border-radius:var(--amc-border-radius-lg); border:1px solid var(--amc-border); box-shadow:var(--amc-shadow); overflow:hidden; margin-bottom:14px; }
  .ep-sec-head   { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:10px 14px; background:var(--ep-light); border-bottom:1px solid var(--ep-border); font-weight:700; font-size:13px; color:var(--ep); }
  .ep-sec-body   { padding:12px 14px; }

  .ep-2col       { display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:14px; }
  .ep-3col       { display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:12px; }

  .ep-side-layout { display:grid; grid-template-columns:1fr; gap:16px; align-items:start; }
  @media(min-width:960px) { .ep-side-layout { grid-template-columns:1fr 280px; } }
  .ep-rank-list   { display:flex; flex-direction:column; gap:6px; }
  .ep-rank-item   { display:flex; align-items:center; gap:8px; padding:7px 10px; border-radius:var(--amc-border-radius); background:var(--amc-light-bg-2); }
  .ep-rank-pos    { font-weight:800; font-size:12px; color:#6B7280; width:18px; flex-shrink:0; }
  .ep-rank-name   { flex:1; min-width:0; font-size:13px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .ep-rank-counts { display:flex; gap:4px; flex-shrink:0; }

  .ep-student-card  { display:flex; align-items:center; gap:10px; padding:9px 12px; border-radius:var(--amc-border-radius); background:var(--amc-light-bg-2); border:1px solid var(--amc-border); margin-bottom:8px; }
  .ep-student-card:last-child { margin-bottom:0; }
  .ep-toggle        { display:flex; border-radius:6px; overflow:hidden; border:1.5px solid var(--amc-border); flex-shrink:0; }
  .ep-toggle-btn    { padding:4px 9px; border:none; cursor:pointer; font-size:12px; font-weight:700; background:#fff; color:#6B7280; font-family:var(--amc-font-family); transition:all .1s; }
  .ep-toggle-btn.present  { background:#DCFCE7; color:#166534; }
  .ep-toggle-btn.absent   { background:#FEE2E2; color:#991B1B; }
  .ep-toggle-btn.retard   { background:#FEF3C7; color:#92400E; }

  .ep-hw-card    { padding:10px 12px; border-radius:var(--amc-border-radius); background:var(--amc-light-bg-2); border:1px solid var(--amc-border); margin-bottom:8px; }
  .ep-hw-card:last-child { margin-bottom:0; }

  .ep-note-input { width:60px; padding:4px 6px; border:1px solid var(--amc-border); border-radius:4px; font-size:13px; text-align:center; font-family:var(--amc-font-family); }
  .ep-note-input:focus { outline:2px solid var(--ep); }

  .ep-rank-row   { display:flex; align-items:center; gap:10px; padding:7px 10px; border-radius:var(--amc-border-radius); margin-bottom:6px; }
  .ep-rank-row:last-child { margin-bottom:0; }

  /* bulletin print */
  .ep-bulletin        { background:#fff; border-radius:var(--amc-border-radius-lg); border:1px solid var(--amc-border); padding:24px; }
  .ep-bulletin-header { text-align:center; border-bottom:2px solid var(--ep); padding-bottom:14px; margin-bottom:18px; }
  .ep-bulletin table  { width:100%; border-collapse:collapse; }
  .ep-bulletin td,
  .ep-bulletin th     { border:1px solid #D1D5DB; padding:7px 12px; font-size:13px; }
  .ep-bulletin th     { background:var(--ep-light); color:var(--ep); font-weight:700; }
  .ep-bulletin-avg    { margin-top:16px; padding:12px; background:var(--ep-light); border-radius:var(--amc-border-radius); border:1px solid var(--ep-border); }
  .ep-mention         { display:inline-block; padding:3px 10px; border-radius:999px; font-weight:700; font-size:13px; }

  @media print {
    body > *:not(.ep-print-zone) { display:none !important; }
    .ep-print-zone { display:block !important; }
    .ep-bulletin { border:none; box-shadow:none; }
    .ep-no-print { display:none !important; }
  }

  .ep-class-select { display:none; }

  @media (max-width: 640px) {
    .ep-header    { flex-direction:column; align-items:stretch; }
    .ep-note-input { width:48px; }
    /* Téléphone : liste déroulante à la place des pastilles de classes, et onglets
       défilant horizontalement en gardant leurs libellés. */
    .ep-pills { display:none; }
    .ep-class-select { display:block; width:100%; font-weight:600; }
    .ep-tabs { display:flex; overflow-x:auto; -webkit-overflow-scrolling:touch; scrollbar-width:none; }
    .ep-tabs::-webkit-scrollbar { display:none; }
    .ep-tab { flex:0 0 auto; min-width:78px; padding:9px 8px; }
  }

  @media (max-width: 480px) {
    .ep-2col, .ep-3col { grid-template-columns:1fr; }
  }
`;

/* ─── helpers ──────────────────────────────────────────────────────────────── */
function gradeColor(g, max = 10) {
  if (g == null || g === '') return '#6B7280';
  const pct = (g / max) * 100;
  return pct >= 80 ? '#16A34A' : pct >= 70 ? '#0891B2' : pct >= 60 ? '#D97706' : '#DC2626';
}
function gradeBg(g, max = 10) {
  if (g == null || g === '') return '#F9FAFB';
  const pct = (g / max) * 100;
  return pct >= 80 ? '#F0FDF4' : pct >= 70 ? '#F0F9FF' : pct >= 60 ? '#FFFBEB' : '#FEF2F2';
}
// Les notes arrivent stockées sur 10 ; `max` est le barème d'affichage (10 ou 20,
// paramétré par l'administration dans « Paramétrage des notes »).
function scaleGrade(grade, max = 10) {
  if (grade == null || grade === '') return null;
  return Math.round(((Number(grade) * max) / 10) * 100) / 100;
}

function mention(avg, max = 10) {
  if (avg == null) return null;
  const pct = (Number(avg) / max) * 100;
  if (pct >= 80) return { text: 'Très Bien',   color: '#16A34A', bg: '#F0FDF4' };
  if (pct >= 70) return { text: 'Bien',         color: '#0891B2', bg: '#F0F9FF' };
  if (pct >= 60) return { text: 'Assez Bien',   color: '#D97706', bg: '#FFFBEB' };
  return           { text: 'Passable',        color: '#DC2626', bg: '#FEF2F2' };
}
function fmtDate(d, opts) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('fr-FR', opts || { day: '2-digit', month: 'short', year: 'numeric' });
}
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result?.toString().split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/* ─── sub-components ───────────────────────────────────────────────────────── */
function Avatar({ name, size = 30 }) {
  const initial = String(name || '?')[0].toUpperCase();
  const palette = [T.primary, '#0891B2', '#7C3AED', '#0369A1', '#047857'];
  const bg = palette[initial.charCodeAt(0) % palette.length];
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', background: bg, color: '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: Math.round(size * 0.4), fontWeight: 800, flexShrink: 0, userSelect: 'none',
    }}>
      {initial}
    </div>
  );
}

function SecHead({ children, action }) {
  return (
    <div className="ep-sec-head">
      <span>{children}</span>
      {action && <span>{action}</span>}
    </div>
  );
}

function EmptyState({ icon, text }) {
  return (
    <div style={{ padding: '28px 16px', textAlign: 'center', color: '#6B7280' }}>
      <div style={{ fontSize: 32, marginBottom: 8 }}>{icon}</div>
      <p style={{ margin: 0, fontSize: 13 }}>{text}</p>
    </div>
  );
}

/* ─── déclaration/justification famille d'une absence (feuille d'appel) ─────── */
// Même limite que le serveur (homeworkService).
const MAX_HOMEWORK_ATTACHMENT_BYTES = 10 * 1024 * 1024;

const ABSENCE_REASON_LABELS = { MALADE: 'Malade', VOYAGE: 'Voyage', AUTRE: 'Autre' };
const JUSTIF_STATUS_META = {
  PENDING:   { label: 'En attente de validation', color: '#92400E' },
  VALIDATED: { label: 'Validée',                  color: '#166534' },
  REJECTED:  { label: 'Refusée',                  color: '#991B1B' },
};
const JUSTIF_PAGE_SIZE = 5;

/* ─── tabs config ──────────────────────────────────────────────────────────── */
const TABS = [
  { id: 'dashboard', label: 'Tableau de bord', icon: '📊' },
  { id: 'absences',  label: 'Absences',         icon: '📅' },
  { id: 'devoirs',   label: 'Devoirs',           icon: '📚' },
  { id: 'notes',     label: 'Notes',             icon: '📝' },
  { id: 'bulletin',  label: 'Bulletin',           icon: '📄' },
];
const LIAISON_TAB = { id: 'liaison', label: 'Cahier de liaison', icon: '📒' };

/* ─── main component ───────────────────────────────────────────────────────── */
export default function SuiviPedagogique({ initialClasses, hideClassPicker } = {}) {
  /* ── existing state ── */
  const [classes,             setClasses]             = useState(initialClasses || []);
  const [selectedClassId,     setSelectedClassId]     = useState('');
  const [selectedLessonId,    setSelectedLessonId]    = useState('');
  const [selectedPeriod,      setSelectedPeriod]      = useState('');
  const [dateFilter,          setDateFilter]           = useState('');
  const [rows,                setRows]                = useState([]);
  // Date de séance courante, lue par le chargement des élèves de la classe (voir plus bas).
  const dateFilterRef = useRef('');
  dateFilterRef.current = dateFilter;
  const [noteColumns,         setNoteColumns]         = useState([]);
  const [noteRows,            setNoteRows]            = useState([]);
  const [classStudents,       setClassStudents]       = useState([]);
  const [newNoteDiscipline,   setNewNoteDiscipline]   = useState('');
  const [newNoteSubject,      setNewNoteSubject]      = useState('');
  // Saisie des notes de toute la classe : évaluation existante (clé de colonne) ou nouvelle ('').
  const [noteEntryKey,        setNoteEntryKey]        = useState('');
  const [noteEntryGrades,     setNoteEntryGrades]     = useState({});
  const [gradingConfig,       setGradingConfig]       = useState({ maxGrade: 10, subjects: [] });
  const [saving,              setSaving]              = useState(false);
  const [activeModule,        setActiveModule]        = useState('absences');
  const [homeworkBody,        setHomeworkBody]        = useState('');
  const [homeworkAttachment,  setHomeworkAttachment]  = useState(null);
  const [homeworkFileInputKey, setHomeworkFileInputKey] = useState(0);
  const [homeworkAttachmentUrl, setHomeworkAttachmentUrl] = useState(null);
  const [absenceHistoryModalOpen, setAbsenceHistoryModalOpen] = useState(false);
  const [absenceHistoryRows,  setAbsenceHistoryRows]  = useState([]);
  const [historyLoading,      setHistoryLoading]      = useState(false);
  const [editHomework,        setEditHomework]        = useState(null);
  const [editBody,            setEditBody]            = useState('');
  const [expandedHomeworkId,  setExpandedHomeworkId]  = useState(null);
  const [expandedFamilyDeclId, setExpandedFamilyDeclId] = useState(null);
  const [decidingJustificationId, setDecidingJustificationId] = useState(null);
  const [justifTypeFilter,    setJustifTypeFilter]    = useState('ALL'); // ALL | ADVANCE | POSTERIORI
  const [justifPage,          setJustifPage]          = useState(1);
  const [hwDateFrom,          setHwDateFrom]          = useState('');
  const [hwDateTo,            setHwDateTo]            = useState('');
  const [hwStatusFilter,      setHwStatusFilter]      = useState('ALL'); // ALL | COMPLETE | PARTIAL | NONE
  const [hwAttachmentFilter,  setHwAttachmentFilter]  = useState('ALL'); // ALL | WITH | WITHOUT
  const [hwSearch,            setHwSearch]            = useState('');

  /* ── new: tab + bulletin state ── */
  const [tab,                 setTab]                 = useState('dashboard');
  const [bulletinStudentId,   setBulletinStudentId]   = useState('');
  const [bulletinAppreciation, setBulletinAppreciation] = useState('');
  const [publishing,          setPublishing]          = useState(false);

  /* ── absences ranking sidebar (classe Coran) ── */
  const [absenceRanking,      setAbsenceRanking]      = useState([]);
  const [loadingRanking,      setLoadingRanking]      = useState(false);
  const [rankingJustifFilter, setRankingJustifFilter] = useState('ALL'); // ALL | JUSTIFIED | UNJUSTIFIED
  const [exportingRanking,    setExportingRanking]    = useState(false);

  /* ── derived ── */
  const selectedClass  = classes.find((c) => String(c.id) === String(selectedClassId)) || null;
  const isCoranClass   = (selectedClass?.level?.pole?.name || '').toLowerCase().includes('coran');
  const isSoutienScolaireClass = (selectedClass?.level?.pole?.name || '').toLowerCase().includes('soutien');
  const baseTabs       = isCoranClass
    ? [...TABS.filter((t) => t.id !== 'notes'), { id: 'coran', label: 'Suivi Coran', icon: '📖' }]
    : isSoutienScolaireClass
      ? [...TABS, { id: 'appreciations', label: 'Appréciations régulières', icon: '⭐' }, { id: 'notesScolaires', label: 'Notes Scolaire', icon: '📓' }]
      : TABS;
  // Cahier de liaison en 2e position, juste après le tableau de bord.
  const visibleTabs    = [baseTabs[0], LIAISON_TAB, ...baseTabs.slice(1)];
  const classPeriod    = selectedClass?.level?.pole?.period;
  const periodOptions  = useMemo(() => {
    if (classPeriod === 'TRIMESTRIEL') return [
      { label: 'Trimestre 1', value: 'TRIMESTRE_1' },
      { label: 'Trimestre 2', value: 'TRIMESTRE_2' },
      { label: 'Trimestre 3', value: 'TRIMESTRE_3' },
    ];
    if (classPeriod === 'SEMESTRIEL') return [
      { label: 'Semestre 1', value: 'SEMESTRE_1' },
      { label: 'Semestre 2', value: 'SEMESTRE_2' },
    ];
    if (classPeriod === 'ANNUEL') return [
      { label: 'Année complète', value: 'ANNUEL' },
    ];
    return [{ label: 'Année complète', value: 'ANNUEL' }];
  }, [classPeriod]);

  /* ── classement absences/retards : compte affiché + tri + filtrage justifié/non justifié ──
     "Toutes" affiche tous les élèves (comportement historique). "Justifiées"/"Non justifiées"
     ne gardent que les élèves ayant au moins une absence ou un retard de ce type. */
  const displayedAbsenceRanking = useMemo(() => {
    const pickAbsence = (r) => (rankingJustifFilter === 'JUSTIFIED' ? r.absenceCountJustified : rankingJustifFilter === 'UNJUSTIFIED' ? r.absenceCountUnjustified : r.absenceCount);
    const pickLate = (r) => (rankingJustifFilter === 'JUSTIFIED' ? r.lateCountJustified : rankingJustifFilter === 'UNJUSTIFIED' ? r.lateCountUnjustified : r.lateCount);
    return absenceRanking
      .map((r) => ({ ...r, displayAbsenceCount: pickAbsence(r), displayLateCount: pickLate(r) }))
      .filter((r) => rankingJustifFilter === 'ALL' || r.displayAbsenceCount > 0 || r.displayLateCount > 0)
      .sort((a, b) => b.displayAbsenceCount - a.displayAbsenceCount || b.displayLateCount - a.displayLateCount);
  }, [absenceRanking, rankingJustifFilter]);

  const {
    stats, homeworkHistory, classJustifications, classRanking, loading, error,
    fetchClassRanking, fetchStats, fetchLessons, fetchAbsences,
    fetchAbsenceHistory, fetchClassJustifications, decideJustification, fetchClassStudents, fetchHomeworkMessage, fetchHomeworkHistory,
    saveHomeworkMessage, deleteHomeworkMessage, saveAbsences, saveEvaluations,
    fetchPeriodNotes, savePeriodNotes,
  } = useEvaluations();

  /* ── historique des devoirs : filtrage par date, statut de complétion, pièce jointe et recherche texte ── */
  const filteredHomeworkHistory = useMemo(() => {
    const search = hwSearch.trim().toLowerCase();
    return [...(homeworkHistory || [])]
      .filter((hw) => {
        if (hwDateFrom && new Date(hw.date) < new Date(hwDateFrom)) return false;
        if (hwDateTo && new Date(hw.date) > new Date(hwDateTo)) return false;
        if (hwAttachmentFilter === 'WITH' && !hw.hasAttachment) return false;
        if (hwAttachmentFilter === 'WITHOUT' && hw.hasAttachment) return false;
        if (hwStatusFilter !== 'ALL') {
          const done = (hw.completions || []).length;
          const total = hw.totalStudents ?? 0;
          if (hwStatusFilter === 'COMPLETE' && !(total > 0 && done >= total)) return false;
          if (hwStatusFilter === 'PARTIAL' && !(done > 0 && done < total)) return false;
          if (hwStatusFilter === 'NONE' && done !== 0) return false;
        }
        if (search && !(hw.body || '').toLowerCase().includes(search)) return false;
        return true;
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [homeworkHistory, hwDateFrom, hwDateTo, hwStatusFilter, hwAttachmentFilter, hwSearch]);

  /* ── déclarations/justificatifs famille : filtre par type + pagination (5 par page) ── */
  const filteredJustifications = useMemo(() => {
    return classJustifications.filter((d) => {
      if (justifTypeFilter === 'ADVANCE') return d.declaredInAdvance;
      if (justifTypeFilter === 'POSTERIORI') return !d.declaredInAdvance;
      return true;
    });
  }, [classJustifications, justifTypeFilter]);
  const justifTotalPages = Math.max(Math.ceil(filteredJustifications.length / JUSTIF_PAGE_SIZE), 1);
  const paginatedJustifications = filteredJustifications.slice((justifPage - 1) * JUSTIF_PAGE_SIZE, justifPage * JUSTIF_PAGE_SIZE);

  useEffect(() => {
    setJustifPage(1);
  }, [justifTypeFilter, selectedClassId]);

  useEffect(() => {
    setJustifPage((prev) => Math.min(prev, justifTotalPages));
  }, [justifTotalPages]);

  /* ── sync tab → activeModule ── */
  useEffect(() => {
    if (tab === 'dashboard')               setActiveModule('dashboard');
    else if (tab === 'absences')                setActiveModule('absences');
    else if (tab === 'devoirs')            setActiveModule('devoirs');
    else if (tab === 'notes' || tab === 'bulletin') setActiveModule('notes');
  }, [tab]);

  /* ── load classes (sauté si initialClasses fourni — ex. espace responsable de pôle) ── */
  useEffect(() => {
    if (initialClasses) {
      if (initialClasses.length) setSelectedClassId(String(initialClasses[0].id));
      return;
    }
    api.get('/teacher/classes')
      .then(({ data }) => {
        setClasses(data.classes || []);
        if (data.classes?.length) setSelectedClassId(String(data.classes[0].id));
      })
      .catch(() => toast.error('Impossible de charger les classes'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── load lessons on class/date change ── */
  useEffect(() => {
    if (!selectedClassId) return;
    fetchLessons({ classId: selectedClassId, date: dateFilter })
      .then((items) => {
        if (items.length) {
          setSelectedLessonId((cur) => items.find((l) => l.id === cur)?.id || items[0].id);
        } else {
          setSelectedLessonId('');
        }
      });
  }, [selectedClassId, dateFilter]);

  /* ── load homework history ── */
  useEffect(() => {
    if (activeModule === 'devoirs' && selectedClassId) {
      fetchHomeworkHistory({ classId: selectedClassId });
    }
  }, [activeModule, selectedClassId, fetchHomeworkHistory]);

  /* ── load family absence declarations/justifications ── */
  useEffect(() => {
    if (activeModule === 'absences' && selectedClassId) {
      fetchClassJustifications({ classId: selectedClassId });
    }
  }, [activeModule, selectedClassId, fetchClassJustifications]);

  const handleJustificationDecision = async (evaluationId, decision) => {
    setDecidingJustificationId(evaluationId);
    try {
      await decideJustification({ evaluationId, decision });
      toast.success(decision === 'VALIDATED' ? 'Déclaration validée' : 'Déclaration refusée');
      fetchClassJustifications({ classId: selectedClassId });
    } catch (e) {
      toast.error(e.response?.data?.error || 'Impossible de mettre à jour cette déclaration');
    } finally {
      setDecidingJustificationId(null);
    }
  };

  /* ── load students whenever class changes ── */
  useEffect(() => {
    if (!selectedClassId) { setClassStudents([]); setRows([]); return; }
    fetchClassStudents({ classId: selectedClassId }).then((students) => {
      const list = students || [];
      setClassStudents(list);
      // Une séance est choisie : la feuille d'appel (statuts enregistrés) est chargée
      // par l'effet des absences. Cette liste « tous présents », arrivée après coup,
      // l'écrasait — et un nouvel enregistrement effaçait alors les absences saisies.
      if (!dateFilterRef.current) {
        setRows(list.map((s) => ({ ...s, status: s.status || 'on_time', justification: '' })));
      }
    });
  }, [selectedClassId, fetchClassStudents]);

  /* ── load data by module ── */
  useEffect(() => {
    if (!selectedClassId) { setRows([]); return; }

    if (activeModule === 'dashboard') {
      fetchStats({ classId: selectedClassId, module: 'dashboard' });
      fetchClassRanking({ classId: selectedClassId });
      return;
    }

    if (activeModule === 'absences') {
      if (!dateFilter) return;
      // Ignore la réponse d'une date ou d'une classe quittée entre-temps.
      let cancelled = false;
      fetchAbsences({ classId: selectedClassId, date: dateFilter }).then((data) => {
        if (cancelled) return;
        if (data?.students) setRows(data.students.map((s) => ({ ...s })));
        else setRows([]);
      });
      fetchStats({ classId: selectedClassId, module: 'absences' });
      return () => { cancelled = true; };
    }

    if (activeModule === 'devoirs') {
      if (!dateFilter) { setRows([]); setHomeworkBody(''); setHomeworkAttachmentUrl(null); fetchStats({ classId: selectedClassId, module: 'devoirs' }); return; }
      fetchHomeworkMessage({ classId: selectedClassId, date: dateFilter }).then((hw) => {
        setHomeworkBody(hw?.body || '');
        setHomeworkAttachmentUrl(hw?.hasAttachment ? `/homework/${hw.id}/attachment?classId=${selectedClassId}` : null);
      });
      fetchStats({ classId: selectedClassId, module: 'devoirs' });
      return;
    }

    if (activeModule === 'notes') {
      if (!selectedPeriod) { setNoteColumns([]); setNoteRows([]); return; }
      fetchPeriodNotes({ classId: selectedClassId, period: selectedPeriod }).then(applyPeriodNotes);
      fetchStats({ classId: selectedClassId, module: 'notes' });
    }
  }, [activeModule, dateFilter, selectedClassId, selectedPeriod, fetchAbsences, fetchHomeworkMessage, fetchStats, fetchClassRanking, fetchPeriodNotes]);

  /* ── barème des notes de la classe (paramétré par l'administration) ── */
  useEffect(() => {
    setGradingConfig({ maxGrade: 10, subjects: [] });
    setNewNoteSubject('');
    if (!selectedClassId) return undefined;
    let cancelled = false;
    api.get('/evaluations/grading-config', { params: { classId: selectedClassId } })
      .then(({ data }) => { if (!cancelled) setGradingConfig({ maxGrade: data?.maxGrade || 10, subjects: data?.subjects || [] }); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [selectedClassId]);

  /* ── auto-select period ── */
  useEffect(() => {
    if (periodOptions.length) setSelectedPeriod(periodOptions[0].value);
    else setSelectedPeriod('');
  }, [classPeriod, periodOptions]);

  useEffect(() => { if (error) toast.error(error); }, [error]);

  /* ── leave the Coran / Appréciations tabs if they no longer apply to the selected class ── */
  useEffect(() => {
    if (tab === 'coran' && !isCoranClass) setTab('dashboard');
    if (tab === 'notes' && isCoranClass) setTab('dashboard');
    if (tab === 'appreciations' && !isSoutienScolaireClass) setTab('dashboard');
    if (tab === 'notesScolaires' && !isSoutienScolaireClass) setTab('dashboard');
  }, [selectedClassId, isCoranClass, isSoutienScolaireClass, tab]);

  /* ── reset bulletin selection when the class changes ── */
  useEffect(() => {
    setBulletinStudentId('');
    setBulletinAppreciation('');
  }, [selectedClassId]);

  /* ── absences ranking sidebar (toutes classes) ── */
  useEffect(() => {
    setAbsenceRanking([]);
    if (!selectedClassId) return;

    let cancelled = false;
    setLoadingRanking(true);
    api.get('/absences/ranking', { params: { classId: selectedClassId } })
      .then(({ data }) => { if (!cancelled) setAbsenceRanking(data.ranking || []); })
      .catch(() => { if (!cancelled) toast.error('Impossible de charger le classement des absences'); })
      .finally(() => { if (!cancelled) setLoadingRanking(false); });

    return () => { cancelled = true; };
  }, [selectedClassId]);

  /* ── export Excel du classement absences/retards (respecte le filtre actif) ── */
  const handleExportRanking = async () => {
    if (!selectedClassId) return;
    setExportingRanking(true);
    try {
      const response = await api.get('/absences/ranking/export', {
        params: { classId: selectedClassId, justified: rankingJustifFilter },
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      await saveFile(blob, `classement-absences-${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Impossible d\'exporter le classement');
    } finally {
      setExportingRanking(false);
    }
  };

  /* ── day-of-week validation for absence date ── */
  const DAY_MAP = { DIMANCHE: 0, LUNDI: 1, MARDI: 2, MERCREDI: 3, JEUDI: 4, VENDREDI: 5, SAMEDI: 6 };
  const handleAbsenceDateChange = (value) => {
    if (!value) { setDateFilter(''); return; }
    const expectedDay = DAY_MAP[selectedClass?.dayOfWeek];
    if (expectedDay !== undefined) {
      const [year, month, day] = value.split('-').map(Number);
      const picked = new Date(year, month - 1, day).getDay();
      if (picked !== expectedDay) {
        toast.error(`Ce cours a lieu le ${selectedClass.dayOfWeek.charAt(0) + selectedClass.dayOfWeek.slice(1).toLowerCase()}. Veuillez choisir un autre jour.`);
        return;
      }
    }
    setDateFilter(value);
  };

  // Appel déjà enregistré pour cette séance : il reste modifiable (élève arrivé en retard…).
  const attendanceAlreadySaved = Boolean(dateFilter) && rows.some((r) => r.evaluationId);

  // Rouvre un appel passé depuis l'historique pour le modifier.
  const openAttendanceForEdit = (lessonDate) => {
    const d = new Date(lessonDate);
    const pad = (n) => String(n).padStart(2, '0');
    setDateFilter(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    setAbsenceHistoryModalOpen(false);
  };

  /* ── handlers ── */
  const handleStatusToggle = (studentId, status) => {
    setRows((prev) => prev.map((r) => r.studentId === studentId ? { ...r, status } : r));
  };
  const handleGradeChange = (studentId, grade) => {
    setRows((prev) => prev.map((r) => r.studentId === studentId ? { ...r, grade: Math.min(10, Math.max(0, Number(grade))) } : r));
  };
  const handleAppreciationChange = (studentId, appreciation) => {
    setRows((prev) => prev.map((r) => r.studentId === studentId ? { ...r, appreciation } : r));
  };

  const handleSaveAbsences = async () => {
    if (!dateFilter) { toast.error('Sélectionnez une date'); return; }
    setSaving(true);
    const ok = await saveAbsences({
      classId: selectedClassId, date: dateFilter,
      students: rows.map((r) => ({ studentId: r.studentId, status: r.status || 'on_time', justification: r.justification || '', grade: 0, appreciation: '', submitted: false })),
    });
    setSaving(false);
    if (ok) {
      toast.success(attendanceAlreadySaved ? 'Appel mis à jour' : 'Appel enregistré');
      fetchAbsences({ classId: selectedClassId, date: dateFilter }).then((data) => { if (data?.students) setRows(data.students.map((s) => ({ ...s }))); });
      api.get('/absences/ranking', { params: { classId: selectedClassId } })
        .then(({ data }) => setAbsenceRanking(data.ranking || []))
        .catch(() => {});
    } else { toast.error('Échec de l\'enregistrement'); }
  };

  const handleSaveHomework = async () => {
    if (!dateFilter) { toast.error('Sélectionnez une date'); return; }
    if (!homeworkBody.trim()) { toast.error('Rédigez le message de devoirs'); return; }
    if (homeworkAttachment?.reading) { toast.error('Lecture du fichier en cours, réessayez dans un instant'); return; }
    setSaving(true);
    const result = await saveHomeworkMessage({
      classId: selectedClassId,
      date: dateFilter,
      message: homeworkBody,
      attachmentFilename: homeworkAttachment?.name,
      attachmentMimeType: homeworkAttachment?.type,
      attachmentBase64: homeworkAttachment?.base64,
    });
    setSaving(false);
    if (result.ok) {
      toast.success(homeworkAttachment ? 'Devoir publié avec sa pièce jointe' : 'Devoir publié');
      fetchHomeworkHistory({ classId: selectedClassId });
      setHomeworkBody('');
      setHomeworkAttachment(null);
      setHomeworkFileInputKey((key) => key + 1);
      setDateFilter('');
    } else {
      toast.error(`Échec de la publication : ${result.error}`);
    }
  };

  // Lecture du fichier en base64 avant l'envoi ; le bouton Publier attend la fin de la lecture.
  const handleHomeworkFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) { setHomeworkAttachment(null); return; }
    if (file.size > MAX_HOMEWORK_ATTACHMENT_BYTES) {
      toast.error(`« ${file.name} » dépasse 10 Mo (${(file.size / 1024 / 1024).toFixed(1)} Mo). Compressez le PDF ou scannez en qualité réduite.`);
      e.target.value = '';
      setHomeworkAttachment(null);
      return;
    }
    setHomeworkAttachment({ name: file.name, type: file.type, size: file.size, reading: true });
    const reader = new FileReader();
    reader.onload = () => setHomeworkAttachment({ name: file.name, type: file.type, size: file.size, base64: reader.result?.toString().split(',')[1] });
    reader.onerror = () => {
      toast.error(`Impossible de lire « ${file.name} »`);
      e.target.value = '';
      setHomeworkAttachment(null);
    };
    reader.readAsDataURL(file);
  };

  // Colonnes (évaluations) et lignes (notes stockées sur 10) du tableau des notes.
  function applyPeriodNotes(result) {
    setNoteColumns(result.lessons.map((l, i) => ({ header: l.label || `Note ${i + 1}`, accessorKey: `d_${i}`, maxGrade: l.maxGrade || 10 })));
    setNoteRows(result.students.map((s) => ({
      id: s.studentId || s.id,
      studentName: s.studentName || `${s.firstName || ''} ${s.lastName || ''}`.trim(),
      ...s.notes.reduce((acc, g, i) => { acc[`d_${i}`] = g; return acc; }, {}),
    })));
  }

  // Choix de l'évaluation à saisir : une évaluation existante pré-remplit les notes.
  const selectNoteEntry = (key) => {
    setNoteEntryKey(key);
    if (!key) { setNoteEntryGrades({}); return; }
    const column = noteColumns.find((c) => c.accessorKey === key);
    const grades = {};
    noteRows.forEach((row) => {
      const value = scaleGrade(row[key], column?.maxGrade || 10);
      if (value != null) grades[String(row.id)] = String(value);
    });
    setNoteEntryGrades(grades);
  };

  const handleSaveNotes = async () => {
    if (!selectedPeriod) { toast.error('Sélectionnez une période'); return; }
    const column = noteColumns.find((c) => c.accessorKey === noteEntryKey);
    const discipline = column ? column.header : newNoteDiscipline.trim();
    if (!discipline) { toast.error('Indiquez l\'intitulé de l\'évaluation'); return; }
    const grades = [];
    for (const student of classStudents) {
      const studentId = String(student.studentId || student.id);
      const raw = String(noteEntryGrades[studentId] ?? '').trim().replace(',', '.');
      if (raw === '') {
        // Évaluation existante : un champ vidé efface la note de l'élève.
        if (column) grades.push({ studentId, grade: null });
        continue;
      }
      const value = Number(raw);
      if (!Number.isFinite(value) || value < 0 || value > noteEntryMax) {
        toast.error(`Note invalide pour ${student.studentName || 'un élève'} : entre 0 et ${noteEntryMax}`);
        return;
      }
      grades.push({ studentId, grade: value });
    }
    if (!column && grades.length === 0) { toast.error('Saisissez au moins une note'); return; }
    setSaving(true);
    const result = await savePeriodNotes({
      classId: selectedClassId,
      period: selectedPeriod,
      discipline,
      subject: column ? '' : newNoteSubject,
      grades,
    });
    setSaving(false);
    if (!result.ok) { toast.error(result.error); return; }
    toast.success(`${result.saved} note${result.saved > 1 ? 's' : ''} enregistrée${result.saved > 1 ? 's' : ''}`);
    setNoteEntryKey('');
    setNoteEntryGrades({});
    setNewNoteDiscipline('');
    setNewNoteSubject('');
    fetchPeriodNotes({ classId: selectedClassId, period: selectedPeriod }).then(applyPeriodNotes);
  };

  const handleDeleteHomework = async (id) => {
    if (!window.confirm('Supprimer ce devoir ?')) return;
    setSaving(true);
    const ok = await deleteHomeworkMessage({ homeworkId: id });
    setSaving(false);
    if (ok) { toast.success('Devoir supprimé'); fetchHomeworkHistory({ classId: selectedClassId }); }
  };

  const openAbsenceHistory = async () => {
    setHistoryLoading(true);
    const history = await fetchAbsenceHistory({ classId: selectedClassId });
    setAbsenceHistoryRows(history || []);
    setHistoryLoading(false);
    setAbsenceHistoryModalOpen(true);
  };

  const exportLessonPdf = async (lessonId, lessonTitle) => {
    try {
      const response = await api.get(`/absences/history/${lessonId}/export`, { responseType: 'blob' });
      await saveFile(new Blob([response.data], { type: 'application/pdf' }), `presence-${safeName}.pdf`);
    } catch { toast.error('Impossible de télécharger le PDF'); }
  };

  /* ── dashboard derived ── */
  // classRanking (moyenne par élève sur toute la classe, via /evaluations/ranking)
  // — pas `evaluations`, qui ne contient que les notes d'une seule leçon sélectionnée
  // et n'était jamais chargé sur cet onglet (KPI "Classement"/"En difficulté" à 0).
  const ranking = classRanking;
  const studentsInDifficulty = useMemo(() => classRanking.filter((r) => r.grade < 6).length, [classRanking]);

  /* ── barème des notes ── */
  const classMaxGrade = gradingConfig.maxGrade || 10;
  const noteEntryColumn = noteColumns.find((c) => c.accessorKey === noteEntryKey);
  const noteEntryMax = noteEntryColumn
    ? noteEntryColumn.maxGrade
    : (gradingConfig.subjects.find((s) => s.subject === newNoteSubject)?.maxGrade || classMaxGrade);

  /* ── bulletin derived ── */
  const bulletinRow   = noteRows.find((r) => String(r.id) === String(bulletinStudentId));
  const bulletinGrades = bulletinRow
    ? noteColumns.map((c) => ({ label: c.header, grade: bulletinRow[c.accessorKey], maxGrade: c.maxGrade }))
    : [];
  const validBulletinGrades = bulletinGrades.filter((g) => g.grade != null && g.grade !== '');
  const bulletinAvg   = validBulletinGrades.length > 0
    ? (validBulletinGrades.reduce((s, g) => s + Number(g.grade), 0) / validBulletinGrades.length).toFixed(2)
    : null;
  const bulletinMention = mention(bulletinAvg);

  /* ── render ── */
  return (
    <>
      <style>{STYLES}</style>

      {/* ── header: title + class pills ── */}
      <div className="ep-header">
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: T.primary }}>
          Suivi pédagogique
          {loading && <FiLoader className="spin" style={{ marginLeft: 10, fontSize: 16 }} />}
        </h2>
        {!hideClassPicker && (
          <select
            className="form-control ep-class-select"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            aria-label="Classe"
          >
            {classes.map((cls) => (
              <option key={cls.id} value={String(cls.id)}>
                {[cls.level?.pole?.name, cls.level?.name || 'Classe'].filter(Boolean).join(' · ')} — {cls.dayOfWeek?.slice(0, 3)} {cls.startTime}
              </option>
            ))}
          </select>
        )}
        {!hideClassPicker && (
          <div className="ep-pills">
            {classes.map((cls) => {
              const active = String(cls.id) === selectedClassId;
              return (
                <button
                  key={cls.id}
                  className={`ep-pill${active ? ' active' : ''}`}
                  onClick={() => setSelectedClassId(String(cls.id))}
                >
                  <span style={{ fontSize: 10, background: active ? 'rgba(255,255,255,.25)' : T.light2, color: active ? '#fff' : T.primary, padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>
                    {cls.level?.pole?.name?.slice(0, 3) || ''}
                  </span>
                  {cls.level?.name || 'Classe'} — {cls.dayOfWeek?.slice(0, 3)} {cls.startTime}
                  {cls.level?.pole?.period && cls.level.pole.period !== 'ANNUEL' && (
                    <span style={{ fontSize: 9, background: active ? 'rgba(255,255,255,.2)' : '#E0F2FE', color: active ? '#fff' : '#0369A1', padding: '1px 5px', borderRadius: 3, fontWeight: 600, marginLeft: 2 }}>
                      {cls.level.pole.period === 'TRIMESTRIEL' ? 'Trim.' : 'Sem.'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── tab bar ── */}
      <div className="ep-tabs" style={{ gridTemplateColumns: `repeat(${visibleTabs.length},1fr)` }}>
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            className={`ep-tab${tab === t.id ? ' active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            <span className="ep-tab-icon">{t.icon}</span>
            <span className="ep-tab-label">{t.label}</span>
          </button>
        ))}
      </div>

      {/* ══════════════════════ TABLEAU DE BORD ══════════════════════ */}
      {tab === 'dashboard' && (
        <div>
          {/* stat cards */}
          <div className="stats-grid" style={{ marginBottom: 14 }}>
            <div className="stat-card">
              <div className="stat-icon primary" style={{ background: T.light2, color: T.primary }}>👥</div>
              <div className="stat-info">
                <h4>{stats?.totalStudents ?? '—'}</h4>
                <p>Élèves</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon danger">📅</div>
              <div className="stat-info">
                <h4>{stats?.absenceRate != null ? `${stats.absenceRate}%` : '—'}</h4>
                <p>Taux d'absences</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon warning" style={{ background: T.light2, color: T.primary }}>📚</div>
              <div className="stat-info">
                <h4>{stats?.homeworkCount ?? homeworkHistory?.length ?? '—'}</h4>
                <p>Devoirs publiés</p>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon danger">⚠️</div>
              <div className="stat-info">
                <h4>{studentsInDifficulty}</h4>
                <p>En difficulté</p>
                <small style={{ color: '#6B7280' }}>Moy. &lt; {scaleGrade(6, classMaxGrade)}/{classMaxGrade}</small>
              </div>
            </div>
          </div>

          <div className="ep-2col">
            {/* Classement */}
            <div className="ep-sec">
              <SecHead>🏆 Classement des élèves</SecHead>
              <div className="ep-sec-body">
                {ranking.length === 0 ? (
                  <EmptyState icon="📊" text="Aucune note enregistrée pour cette classe" />
                ) : (
                  ranking.map((r, i) => {
                    const color = gradeColor(r.grade);
                    return (
                      <div key={r.studentId} className="ep-rank-row" style={{ background: gradeBg(r.grade) }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#9CA3AF', minWidth: 20 }}>#{i + 1}</span>
                        <Avatar name={r.studentName} size={28} />
                        <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: 'var(--amc-text)' }}>{r.studentName}</span>
                        <div style={{ width: 48, height: 48, borderRadius: '50%', border: `2.5px solid ${color}`, background: gradeBg(r.grade), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ fontSize: 13, fontWeight: 800, color, lineHeight: 1 }}>{scaleGrade(r.grade, classMaxGrade)}</span>
                          <span style={{ fontSize: 8, color: '#6B7280', lineHeight: 1 }}>/{classMaxGrade}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Derniers devoirs */}
            <div className="ep-sec" style={{ alignSelf: 'start' }}>
              <SecHead>📚 Derniers devoirs publiés</SecHead>
              <div className="ep-sec-body">
                {(homeworkHistory || []).length === 0 ? (
                  <EmptyState icon="📚" text="Aucun devoir publié pour l'instant" />
                ) : (
                  [...(homeworkHistory || [])].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5).map((hw) => (
                    <div key={hw.id} className="ep-hw-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, gap: 8 }}>
                        <strong style={{ fontSize: 12, color: T.primary }}>{fmtDate(hw.date, { day: '2-digit', month: 'short' })}</strong>
                        {hw.hasAttachment && <span className="badge badge-info" style={{ fontSize: 10 }}>📎</span>}
                      </div>
                      <p style={{ margin: 0, fontSize: 12, color: 'var(--amc-text)', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                        {hw.body}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════ ABSENCES ══════════════════════════════ */}
      {tab === 'absences' && (
        <div className="ep-side-layout">
        <div>
          {/* Déclarations & justificatifs des familles */}
          <div className="ep-sec" style={{ marginBottom: 14 }}>
            <SecHead
              action={
                <select
                  className="form-control"
                  style={{ fontSize: 12, padding: '3px 6px', width: 'auto' }}
                  value={justifTypeFilter}
                  onChange={(e) => setJustifTypeFilter(e.target.value)}
                >
                  <option value="ALL">Tous les types</option>
                  <option value="ADVANCE">Déclaration préalable</option>
                  <option value="POSTERIORI">Justification a posteriori</option>
                </select>
              }
            >
              📩 Déclarations & justificatifs des familles
              {classJustifications.length > 0 && (
                <span style={{ fontWeight: 400, fontSize: 12, color: '#6B7280', marginLeft: 8 }}>
                  {classJustifications.filter((d) => d.justificationStatus === 'PENDING').length} en attente / {classJustifications.length}
                </span>
              )}
            </SecHead>
            <div className="ep-sec-body" style={{ overflowX: 'auto' }}>
              {classJustifications.length === 0 ? (
                <EmptyState icon="📩" text="Aucune déclaration ou justificatif famille pour cette classe" />
              ) : filteredJustifications.length === 0 ? (
                <EmptyState icon="🔍" text="Aucune déclaration ne correspond à ce filtre" />
              ) : (
                <>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr>
                      <th style={{ padding: '8px 12px', background: T.primary, color: '#fff', fontWeight: 700, fontSize: 12, textAlign: 'left', whiteSpace: 'nowrap' }}>Élève</th>
                      <th style={{ padding: '8px 10px', background: T.primary, color: '#fff', fontWeight: 700, fontSize: 12, textAlign: 'left', whiteSpace: 'nowrap' }}>Date</th>
                      <th style={{ padding: '8px 10px', background: T.primary, color: '#fff', fontWeight: 700, fontSize: 12, textAlign: 'left', whiteSpace: 'nowrap' }}>Type</th>
                      <th style={{ padding: '8px 10px', background: T.primary, color: '#fff', fontWeight: 700, fontSize: 12, textAlign: 'left' }}>Motif</th>
                      <th style={{ padding: '8px 10px', background: T.primary, color: '#fff', fontWeight: 700, fontSize: 12, textAlign: 'left', width: '38%' }}>Commentaire &amp; pièces jointes</th>
                      <th style={{ padding: '8px 10px', background: T.primary, color: '#fff', fontWeight: 700, fontSize: 12, textAlign: 'left', whiteSpace: 'nowrap' }}>Statut</th>
                      <th style={{ padding: '8px 10px', background: T.primary, color: '#fff', fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedJustifications.map((d) => (
                      <tr key={d.evaluationId}>
                        <td style={{ padding: '7px 12px', fontWeight: 600, fontSize: 13, borderBottom: '1px solid var(--amc-border)', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <Avatar name={d.studentName} size={24} />
                            {d.studentName}
                          </div>
                        </td>
                        <td style={{ padding: '7px 10px', fontSize: 12, borderBottom: '1px solid var(--amc-border)', whiteSpace: 'nowrap' }}>
                          {fmtDate(d.date, { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td style={{ padding: '7px 10px', fontSize: 12, borderBottom: '1px solid var(--amc-border)', whiteSpace: 'nowrap' }}>
                          {d.declaredInAdvance ? (
                            <span className="badge badge-info" style={{ fontSize: 10 }}>📅 Préalable</span>
                          ) : (
                            <span className="badge badge-gray" style={{ fontSize: 10 }}>📝 A posteriori</span>
                          )}
                        </td>
                        <td style={{ padding: '7px 10px', fontSize: 12, borderBottom: '1px solid var(--amc-border)' }}>
                          {ABSENCE_REASON_LABELS[d.absenceReason] || d.absenceReason || '—'}
                        </td>
                        <td style={{ padding: '7px 10px', fontSize: 12, borderBottom: '1px solid var(--amc-border)', minWidth: 280, maxWidth: 480 }}>
                          <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.4, marginBottom: (d.justificationDocuments || []).length > 0 ? 6 : 0 }}>
                            {d.familyJustification || '—'}
                          </div>
                          {(d.justificationDocuments || []).length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                              {d.justificationDocuments.map((doc) => (
                                <a
                                  key={doc.id}
                                  href={doc.fileUrl}
                              onClick={(e) => openAbsenceDocument(e, doc)}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ fontSize: 11, color: T.primary, background: 'var(--amc-light-bg-2)', border: '1px solid var(--amc-border)', borderRadius: 6, padding: '3px 7px', textDecoration: 'none' }}
                                >
                                  📎 {doc.fileName}
                                </a>
                              ))}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '7px 10px', fontSize: 12, borderBottom: '1px solid var(--amc-border)', whiteSpace: 'nowrap' }}>
                          <span style={{ fontWeight: 700, color: JUSTIF_STATUS_META[d.justificationStatus]?.color || '#92400E' }}>
                            {JUSTIF_STATUS_META[d.justificationStatus]?.label || d.justificationStatus}
                          </span>
                        </td>
                        <td style={{ padding: '7px 10px', borderBottom: '1px solid var(--amc-border)', whiteSpace: 'nowrap' }}>
                          {d.justificationStatus === 'PENDING' ? (
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-sm"
                                style={{ background: '#16A34A', color: '#fff', padding: '3px 8px' }}
                                disabled={decidingJustificationId === d.evaluationId}
                                onClick={() => handleJustificationDecision(d.evaluationId, 'VALIDATED')}
                              >
                                ✓ Valider
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-danger"
                                style={{ padding: '3px 8px' }}
                                disabled={decidingJustificationId === d.evaluationId}
                                onClick={() => handleJustificationDecision(d.evaluationId, 'REJECTED')}
                              >
                                ✗ Refuser
                              </button>
                            </div>
                          ) : d.justificationStatus === 'VALIDATED' ? (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline"
                              style={{ padding: '3px 8px', color: '#991B1B' }}
                              title="Passer cette déclaration en refusée"
                              disabled={decidingJustificationId === d.evaluationId}
                              onClick={() => window.confirm('Passer cette déclaration de « Validée » à « Refusée » ?') && handleJustificationDecision(d.evaluationId, 'REJECTED')}
                            >
                              ✗ Refuser
                            </button>
                          ) : d.justificationStatus === 'REJECTED' ? (
                            <button
                              type="button"
                              className="btn btn-sm btn-outline"
                              style={{ padding: '3px 8px', color: '#166534' }}
                              title="Passer cette déclaration en validée"
                              disabled={decidingJustificationId === d.evaluationId}
                              onClick={() => window.confirm('Passer cette déclaration de « Refusée » à « Validée » ?') && handleJustificationDecision(d.evaluationId, 'VALIDATED')}
                            >
                              ✓ Valider
                            </button>
                          ) : (
                            <span style={{ fontSize: 11, color: '#6B7280' }}>—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {justifTotalPages > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, fontSize: 12, color: '#6B7280' }}>
                    <button type="button" className="btn btn-outline btn-sm" disabled={justifPage <= 1} onClick={() => setJustifPage((p) => Math.max(1, p - 1))}>← Précédent</button>
                    <span>Page {justifPage} / {justifTotalPages}</span>
                    <button type="button" className="btn btn-outline btn-sm" disabled={justifPage >= justifTotalPages} onClick={() => setJustifPage((p) => Math.min(justifTotalPages, p + 1))}>Suivant →</button>
                  </div>
                )}
                </>
              )}
            </div>
          </div>

          {/* Filters */}
          <div className="ep-sec" style={{ marginBottom: 14 }}>
            <SecHead>Filtres</SecHead>
            <div className="ep-sec-body">
              <div className="ep-2col">
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, display: 'block' }}>
                    Date de la séance
                    {selectedClass?.dayOfWeek && (
                      <span style={{ marginLeft: 8, fontWeight: 400, fontSize: 12, color: T.primary }}>
                        (cours le {selectedClass.dayOfWeek.charAt(0) + selectedClass.dayOfWeek.slice(1).toLowerCase()})
                      </span>
                    )}
                  </label>
                  <input type="date" className="form-control" value={dateFilter} onChange={(e) => handleAbsenceDateChange(e.target.value)} />
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                  <button className="btn btn-outline btn-sm" onClick={openAbsenceHistory} disabled={historyLoading || !selectedClassId}>
                    {historyLoading ? 'Chargement…' : '📋 Historique'}
                  </button>
                  <button
                    className="btn btn-sm"
                    style={{ background: T.primary, color: '#fff' }}
                    onClick={handleSaveAbsences}
                    disabled={saving || !dateFilter || rows.length === 0}
                  >
                    <FiSave size={14} /> {saving ? 'Enregistrement…' : attendanceAlreadySaved ? 'Mettre à jour l\'appel' : 'Enregistrer l\'appel'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Call sheet */}
          <div className="ep-sec">
            <SecHead>
              📋 Feuille d'appel — {rows.length} élève{rows.length !== 1 ? 's' : ''}
              {dateFilter && <span style={{ fontWeight: 400, fontSize: 12, color: '#6B7280' }}>{fmtDate(dateFilter, { day: '2-digit', month: 'long', year: 'numeric' })}</span>}
            </SecHead>
            <div className="ep-sec-body">
              {rows.length === 0 ? (
                <EmptyState icon="👥" text="Aucun élève trouvé pour cette classe" />
              ) : (
                <>
                  {!dateFilter && (
                    <div style={{ marginBottom: 12, padding: '8px 12px', background: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: 'var(--amc-border-radius)', fontSize: 12, color: '#92400E' }}>
                      Sélectionnez une date ci-dessus pour enregistrer l'appel
                    </div>
                  )}
                  {attendanceAlreadySaved && (
                    <div style={{ marginBottom: 12, padding: '8px 12px', background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 'var(--amc-border-radius)', fontSize: 12, color: '#1E40AF' }}>
                      Appel déjà enregistré pour cette séance. Vous pouvez encore le modifier, par exemple passer un élève arrivé après l'appel de « Absent » à « Retard », puis cliquer sur « Mettre à jour l'appel ». La famille est prévenue par mail du retard, avec le lien du portail.
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 12, marginBottom: 12, flexWrap: 'wrap', fontSize: 12, color: '#6B7280' }}>
                    <span>✅ Présent</span>
                    <span>❌ Absent</span>
                    <span>⏰ Retard</span>
                  </div>
                  {rows.map((r) => {
                    const st = r.status || 'on_time';
                    const hasFamilyDeclaration = !!r.familyJustification;
                    const isExpanded = expandedFamilyDeclId === r.studentId;
                    return (
                      <div key={r.studentId}>
                        <div className="ep-student-card">
                          <Avatar name={r.studentName} size={30} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {r.studentName}
                            </div>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 2 }}>
                              {r.absenceCount > 0 && (
                                <span className="badge badge-danger" style={{ fontSize: 10 }}>{r.absenceCount} abs.</span>
                              )}
                              {hasFamilyDeclaration && (
                                <button
                                  type="button"
                                  className="badge badge-warning"
                                  style={{ fontSize: 10, border: 'none', cursor: 'pointer' }}
                                  onClick={() => setExpandedFamilyDeclId((prev) => (prev === r.studentId ? null : r.studentId))}
                                >
                                  📩 Déclarée par la famille {isExpanded ? '▲' : '▼'}
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="ep-toggle">
                            <button className={`ep-toggle-btn${st === 'on_time' ? ' present' : ''}`} onClick={() => handleStatusToggle(r.studentId, 'on_time')}>✓ P</button>
                            <button className={`ep-toggle-btn${st === 'missing' ? ' absent' : ''}`} onClick={() => handleStatusToggle(r.studentId, 'missing')}>✗ A</button>
                            <button className={`ep-toggle-btn${st === 'late' ? ' retard' : ''}`} onClick={() => handleStatusToggle(r.studentId, 'late')}>⏱ R</button>
                          </div>
                        </div>
                        {hasFamilyDeclaration && isExpanded && (
                          <div style={{ margin: '-4px 0 8px', padding: '8px 12px', background: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: 'var(--amc-border-radius)', fontSize: 12, color: '#92400E' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                              <strong>{ABSENCE_REASON_LABELS[r.absenceReason] || r.absenceReason || 'Motif non précisé'}</strong>
                              <span style={{ fontWeight: 700, color: JUSTIF_STATUS_META[r.justificationStatus]?.color || '#92400E' }}>
                                {JUSTIF_STATUS_META[r.justificationStatus]?.label || 'En attente de validation'}
                              </span>
                            </div>
                            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5, color: 'var(--amc-text)' }}>{r.familyJustification}</div>
                            {(r.justificationDocuments || []).length > 0 && (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
                                {r.justificationDocuments.map((doc) => (
                                  <a
                                    key={doc.id}
                                    href={doc.fileUrl}
                              onClick={(e) => openAbsenceDocument(e, doc)}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{ fontSize: 11, color: T.primary, background: '#fff', border: '1px solid var(--amc-border)', borderRadius: 6, padding: '3px 7px', textDecoration: 'none' }}
                                  >
                                    📎 {doc.fileName}
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        </div>

        <div className="ep-sec">
            <SecHead
              action={
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <select
                    className="form-control"
                    style={{ fontSize: 12, padding: '3px 6px', width: 'auto' }}
                    value={rankingJustifFilter}
                    onChange={(e) => setRankingJustifFilter(e.target.value)}
                  >
                    <option value="ALL">Toutes</option>
                    <option value="JUSTIFIED">Justifiées</option>
                    <option value="UNJUSTIFIED">Non justifiées</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    title="Exporter en Excel"
                    onClick={handleExportRanking}
                    disabled={exportingRanking || displayedAbsenceRanking.length === 0}
                    style={{ padding: '3px 8px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  >
                    <FiDownload size={12} /> {exportingRanking ? '…' : 'Excel'}
                  </button>
                </div>
              }
            >
              📊 Classement absences / retards
            </SecHead>
            <div className="ep-sec-body">
              {loadingRanking ? (
                <p style={{ textAlign: 'center', color: '#6B7280', fontSize: 13 }}>Chargement…</p>
              ) : displayedAbsenceRanking.length === 0 ? (
                <EmptyState icon="📊" text={rankingJustifFilter === 'ALL' ? 'Aucun élève dans cette classe' : 'Aucun élève ne correspond à ce filtre'} />
              ) : (
                <div className="ep-rank-list">
                  {displayedAbsenceRanking.map((r, index) => (
                    <div key={r.studentId} className="ep-rank-item">
                      <span className="ep-rank-pos">#{index + 1}</span>
                      <span className="ep-rank-name">{r.studentName}</span>
                      <div className="ep-rank-counts">
                        <span className="badge badge-danger" style={{ fontSize: 10 }}>{r.displayAbsenceCount} abs.</span>
                        <span className="badge badge-warning" style={{ fontSize: 10 }}>{r.displayLateCount} ret.</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════ DEVOIRS ═══════════════════════════════ */}
      {tab === 'devoirs' && (
        <div>
          <div className="ep-2col">
            {/* Publication form */}
            <div>
              <div className="ep-sec">
                <SecHead>✏️ Publier un devoir</SecHead>
                <div className="ep-sec-body">
                  <div className="form-group">
                    <label style={{ fontSize: 13, fontWeight: 700 }}>Date du devoir</label>
                    <input type="date" className="form-control" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label style={{ fontSize: 13, fontWeight: 700 }}>Consignes / message</label>
                    <textarea
                      className="form-control"
                      rows={5}
                      placeholder="Rédigez les consignes visibles par les familles…"
                      value={homeworkBody}
                      onChange={(e) => setHomeworkBody(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label style={{ fontSize: 13, fontWeight: 700 }}>Pièce jointe (optionnelle)</label>
                    <input
                      key={homeworkFileInputKey}
                      type="file"
                      className="form-control"
                      accept=".pdf,application/pdf,image/*,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.txt,.mp3,.mp4"
                      onChange={handleHomeworkFileChange}
                    />
                    <small style={{ color: '#6B7280', display: 'block', marginTop: 4 }}>
                      {homeworkAttachment
                        ? `${homeworkAttachment.reading ? 'Lecture de' : 'Fichier prêt :'} ${homeworkAttachment.name} (${(homeworkAttachment.size / 1024 / 1024).toFixed(1)} Mo)`
                        : 'PDF, image, Word… 10 Mo maximum'}
                    </small>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      className="btn"
                      style={{ background: T.primary, color: '#fff' }}
                      onClick={handleSaveHomework}
                      disabled={saving || homeworkAttachment?.reading || !dateFilter || !homeworkBody.trim()}
                    >
                      <FiSave size={14} /> {saving ? 'Publication…' : 'Publier'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Student list */}
            <div className="ep-sec" style={{ alignSelf: 'start' }}>
              <SecHead>
                👥 Élèves de la classe
                <span style={{ fontWeight: 400, fontSize: 12, color: '#6B7280' }}>{classStudents.length} élève{classStudents.length !== 1 ? 's' : ''}</span>
              </SecHead>
              <div className="ep-sec-body">
                {classStudents.length === 0 ? (
                  <EmptyState icon="👥" text="Aucun élève inscrit" />
                ) : (
                  classStudents.map((s) => {
                    const name = s.studentName || `${s.firstName || ''} ${s.lastName || ''}`.trim();
                    return (
                      <div key={s.studentId || s.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 0', borderBottom: '1px solid var(--amc-border)' }}>
                        <Avatar name={name} size={26} />
                        <span style={{ fontSize: 13, fontWeight: 600, color: T.dark }}>{name}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* History section below */}
          <div style={{ marginTop: 14 }}>
            <div className="ep-sec" style={{ marginBottom: 14 }}>
              <SecHead
                action={
                  (hwDateFrom || hwDateTo || hwStatusFilter !== 'ALL' || hwAttachmentFilter !== 'ALL' || hwSearch) ? (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      style={{ fontSize: 11, padding: '2px 8px' }}
                      onClick={() => { setHwDateFrom(''); setHwDateTo(''); setHwStatusFilter('ALL'); setHwAttachmentFilter('ALL'); setHwSearch(''); }}
                    >
                      Réinitialiser
                    </button>
                  ) : null
                }
              >
                Filtres
              </SecHead>
              <div className="ep-sec-body">
                <div className="ep-3col">
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, display: 'block' }}>Du</label>
                    <input type="date" className="form-control" value={hwDateFrom} onChange={(e) => setHwDateFrom(e.target.value)} />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, display: 'block' }}>Au</label>
                    <input type="date" className="form-control" value={hwDateTo} onChange={(e) => setHwDateTo(e.target.value)} />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, display: 'block' }}>Statut de complétion</label>
                    <select className="form-control" value={hwStatusFilter} onChange={(e) => setHwStatusFilter(e.target.value)}>
                      <option value="ALL">Tous</option>
                      <option value="COMPLETE">Fait par tous les élèves</option>
                      <option value="PARTIAL">Fait partiellement</option>
                      <option value="NONE">Fait par personne</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, display: 'block' }}>Pièce jointe</label>
                    <select className="form-control" value={hwAttachmentFilter} onChange={(e) => setHwAttachmentFilter(e.target.value)}>
                      <option value="ALL">Toutes</option>
                      <option value="WITH">Avec pièce jointe</option>
                      <option value="WITHOUT">Sans pièce jointe</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, display: 'block' }}>Recherche</label>
                    <input type="text" className="form-control" placeholder="Rechercher dans les consignes…" value={hwSearch} onChange={(e) => setHwSearch(e.target.value)} />
                  </div>
                </div>
              </div>
            </div>

            <div className="ep-sec">
              <SecHead>
                📋 Historique des devoirs
                <span style={{ fontWeight: 400, fontSize: 12, color: '#6B7280', marginLeft: 8 }}>
                  {filteredHomeworkHistory.length}{filteredHomeworkHistory.length !== (homeworkHistory || []).length ? ` / ${(homeworkHistory || []).length}` : ''}
                </span>
              </SecHead>
              <div className="ep-sec-body">
                {(homeworkHistory || []).length === 0 ? (
                  <EmptyState icon="📚" text="Aucun devoir publié" />
                ) : filteredHomeworkHistory.length === 0 ? (
                  <EmptyState icon="🔍" text="Aucun devoir ne correspond à ces filtres" />
                ) : (
                  filteredHomeworkHistory.map((hw) => {
                    const editing = editHomework?.id === hw.id;
                    return (
                      <div key={hw.id} className="ep-hw-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
                          <strong style={{ fontSize: 12, color: T.primary }}>{fmtDate(hw.date, { day: '2-digit', month: 'long' })}</strong>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button className="btn btn-sm btn-outline" style={{ padding: '2px 8px' }} onClick={() => {
                              if (editing) { setEditHomework(null); }
                              else { setEditHomework(hw); setEditBody(hw.body || ''); }
                            }}>
                              <FiEdit2 size={12} />
                            </button>
                            <button className="btn btn-sm btn-danger" style={{ padding: '2px 8px' }} onClick={() => handleDeleteHomework(hw.id)}>
                              <FiTrash2 size={12} />
                            </button>
                          </div>
                        </div>
                        {editing ? (
                          <>
                            <textarea className="form-control" rows={3} value={editBody} onChange={(e) => setEditBody(e.target.value)} style={{ marginBottom: 8, fontSize: 12 }} />
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                              <button className="btn btn-outline btn-sm" onClick={() => setEditHomework(null)}>Annuler</button>
                              <button className="btn btn-sm" style={{ background: T.primary, color: '#fff' }} disabled={saving} onClick={async () => {
                                setSaving(true);
                                const result = await saveHomeworkMessage({ classId: selectedClassId, date: hw.date, message: editBody });
                                setSaving(false);
                                if (result.ok) { toast.success('Devoir mis à jour'); setEditHomework(null); fetchHomeworkHistory({ classId: selectedClassId }); }
                                else { toast.error(`Échec de la mise à jour : ${result.error}`); }
                              }}>
                                {saving ? '…' : 'Sauvegarder'}
                              </button>
                            </div>
                          </>
                        ) : (
                          <p style={{ margin: 0, fontSize: 12, color: 'var(--amc-text)', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', lineHeight: 1.5 }}>
                            {hw.body}
                          </p>
                        )}
                        {hw.hasAttachment && !editing && (
                          <a href="#" onClick={(e) => downloadHomeworkAttachment(e, `/homework/${hw.id}/attachment?classId=${selectedClassId}`, hw.attachmentFilename)} title={hw.attachmentFilename || undefined} style={{ fontSize: 11, color: T.primary, marginTop: 6, display: 'inline-block' }}>
                            📎 Pièce jointe
                          </a>
                        )}
                        {!editing && (
                          <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid var(--amc-border)' }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              style={{ fontSize: 11, padding: '2px 8px' }}
                              onClick={() => setExpandedHomeworkId((prev) => (prev === hw.id ? null : hw.id))}
                            >
                              <FiCheck size={12} style={{ marginRight: 4 }} />
                              {(hw.completions || []).length} / {hw.totalStudents ?? '—'} élève{(hw.completions || []).length > 1 ? 's' : ''} ont fait ce devoir
                            </button>
                            {expandedHomeworkId === hw.id && (
                              <div style={{ marginTop: 8 }}>
                                {(hw.completions || []).length === 0 ? (
                                  <div style={{ fontSize: 12, color: '#6B7280' }}>Aucun élève n'a encore marqué ce devoir comme fait.</div>
                                ) : (
                                  (hw.completions || []).map((c) => (
                                    <div key={c.studentId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, padding: '4px 0' }}>
                                      <span>✅ {c.studentName}</span>
                                      <span style={{ color: '#6B7280' }}>{fmtDate(c.completedAt, { day: '2-digit', month: 'short' })}</span>
                                    </div>
                                  ))
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════ NOTES ═════════════════════════════════ */}
      {tab === 'notes' && (
        <div>
          {/* Controls */}
          <div className="ep-sec" style={{ marginBottom: 14 }}>
            <SecHead>Filtres</SecHead>
            <div className="ep-sec-body">
              <div className="ep-2col">
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, display: 'block' }}>Période</label>
                  <select className="form-control" value={selectedPeriod} onChange={(e) => setSelectedPeriod(e.target.value)}>
                    <option value="">— Sélectionner —</option>
                    {periodOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                {stats?.averageGrade != null && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', background: gradeBg(stats.averageGrade), borderRadius: 'var(--amc-border-radius)', border: '1px solid var(--amc-border)', alignSelf: 'end' }}>
                    <span style={{ fontSize: 12, color: '#6B7280' }}>Moyenne de classe</span>
                    <span style={{ fontSize: 20, fontWeight: 800, color: gradeColor(stats.averageGrade) }}>{scaleGrade(stats.averageGrade, classMaxGrade).toFixed(1)}/{classMaxGrade}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="ep-2col">
            {/* Notes table — always show student grid */}
            <div className="ep-sec" style={{ overflowX: 'auto' }}>
              <SecHead>
                👥 Élèves — Notes
                <span style={{ fontWeight: 400, fontSize: 12, color: '#6B7280' }}>{classStudents.length} élève{classStudents.length !== 1 ? 's' : ''}</span>
              </SecHead>
              {classStudents.length === 0 ? (
                <EmptyState icon="👥" text="Aucun élève inscrit dans cette classe" />
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr>
                        <th style={{ padding: '8px 12px', background: T.primary, color: '#fff', fontWeight: 700, fontSize: 12, textAlign: 'left', whiteSpace: 'nowrap' }}>Élève</th>
                        {noteColumns.map((c) => (
                          <th key={c.accessorKey} style={{ padding: '8px 10px', background: T.primary, color: '#fff', fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap' }}>
                            {c.header} <span style={{ fontWeight: 400, opacity: 0.85 }}>/{c.maxGrade}</span>
                          </th>
                        ))}
                        {noteColumns.length > 0 && (
                          <th style={{ padding: '8px 10px', background: T.dark, color: '#fff', fontWeight: 700, fontSize: 12, whiteSpace: 'nowrap' }}>Moy. /{classMaxGrade}</th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {classStudents.map((student) => {
                        const sId = String(student.studentId || student.id);
                        const noteRow = noteRows.find((r) => String(r.id) === sId);
                        const grades = noteColumns.map((c) => noteRow?.[c.accessorKey]).filter((g) => g != null && g !== '');
                        const avg = grades.length > 0 ? (grades.reduce((s, g) => s + Number(g), 0) / grades.length).toFixed(1) : null;
                        const avgDisplay = avg != null ? scaleGrade(avg, classMaxGrade).toFixed(1) : null;
                        const name = student.studentName || `${student.firstName || ''} ${student.lastName || ''}`.trim();
                        return (
                          <tr key={sId}>
                            <td style={{ padding: '7px 12px', fontWeight: 600, fontSize: 13, borderBottom: '1px solid var(--amc-border)', whiteSpace: 'nowrap' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <Avatar name={name} size={24} />
                                {name}
                              </div>
                            </td>
                            {noteColumns.map((c) => {
                              const g = noteRow?.[c.accessorKey];
                              return (
                                <td key={c.accessorKey} style={{ padding: '7px 10px', textAlign: 'center', borderBottom: '1px solid var(--amc-border)', background: gradeBg(g) }}>
                                  <span style={{ fontWeight: 700, fontSize: 13, color: gradeColor(g) }}>{g != null && g !== '' ? scaleGrade(g, c.maxGrade) : '—'}</span>
                                </td>
                              );
                            })}
                            {noteColumns.length > 0 && (
                              <td style={{ padding: '7px 10px', textAlign: 'center', fontWeight: 800, fontSize: 13, borderBottom: '1px solid var(--amc-border)', background: gradeBg(avg), color: gradeColor(avg) }}>
                                {avgDisplay ?? '—'}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {noteColumns.length === 0 && (
                    <div style={{ padding: '10px 14px', fontSize: 12, color: '#6B7280', borderTop: '1px solid var(--amc-border)', background: '#FAFAFA' }}>
                      {selectedPeriod ? 'Aucune note enregistrée pour cette période.' : 'Sélectionnez une période pour afficher les notes.'}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Saisie des notes : toute la classe d'un coup */}
            <div className="ep-sec" style={{ alignSelf: 'start' }}>
              <SecHead>✏️ Saisir les notes</SecHead>
              <div className="ep-sec-body">
                <div className="form-group">
                  <label style={{ fontSize: 13, fontWeight: 700 }}>Évaluation</label>
                  <select className="form-control" value={noteEntryKey} onChange={(e) => selectNoteEntry(e.target.value)} disabled={!selectedPeriod}>
                    <option value="">➕ Nouvelle évaluation</option>
                    {noteColumns.map((c) => (
                      <option key={c.accessorKey} value={c.accessorKey}>Modifier : {c.header} (/{c.maxGrade})</option>
                    ))}
                  </select>
                </div>
                {!noteEntryKey && (
                  <>
                    {gradingConfig.subjects.length > 0 && (
                      <div className="form-group">
                        <label style={{ fontSize: 13, fontWeight: 700 }}>Matière</label>
                        <select className="form-control" value={newNoteSubject} onChange={(e) => setNewNoteSubject(e.target.value)}>
                          <option value="">— Sans matière (sur {classMaxGrade}) —</option>
                          {gradingConfig.subjects.map((s) => (
                            <option key={s.subject} value={s.subject}>{s.subject} (sur {s.maxGrade})</option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div className="form-group">
                      <label style={{ fontSize: 13, fontWeight: 700 }}>Intitulé de l'évaluation</label>
                      <input className="form-control" value={newNoteDiscipline} onChange={(e) => setNewNoteDiscipline(e.target.value)} placeholder="Ex : Contrôle n°1" />
                    </div>
                  </>
                )}
                <div style={{ marginBottom: 10, padding: '8px 12px', background: T.light, borderRadius: 'var(--amc-border-radius)', fontSize: 12, color: 'var(--amc-text)' }}>
                  Notes <strong>sur {noteEntryMax}</strong>. Laissez vide un élève non noté{noteEntryKey ? ' (vider une case efface la note)' : ''}.
                </div>
                {classStudents.length === 0 ? (
                  <EmptyState icon="👥" text="Aucun élève inscrit dans cette classe" />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                    {classStudents.map((student) => {
                      const sId = String(student.studentId || student.id);
                      const name = student.studentName || `${student.firstName || ''} ${student.lastName || ''}`.trim();
                      return (
                        <label key={sId} style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
                          <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            className="form-control"
                            style={{ width: 80, textAlign: 'center' }}
                            min={0}
                            max={noteEntryMax}
                            step="0.25"
                            value={noteEntryGrades[sId] ?? ''}
                            onChange={(e) => setNoteEntryGrades((prev) => ({ ...prev, [sId]: e.target.value }))}
                            disabled={!selectedPeriod}
                          />
                          <span style={{ fontSize: 12, color: '#6B7280', width: 28 }}>/{noteEntryMax}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    className="btn"
                    style={{ background: T.primary, color: '#fff' }}
                    onClick={handleSaveNotes}
                    disabled={saving || !selectedPeriod || classStudents.length === 0}
                  >
                    <FiCheck size={14} /> {saving ? 'Enregistrement…' : 'Enregistrer les notes'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════ BULLETIN ══════════════════════════════ */}
      {tab === 'bulletin' && isCoranClass && (
        <div>
          <div className="ep-sec" style={{ marginBottom: 14 }}>
            <SecHead>⚙️ Paramètres du bulletin</SecHead>
            <div className="ep-sec-body">
              <div className="ep-2col">
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, display: 'block' }}>Élève</label>
                  <select
                    className="form-control"
                    style={{ width: 'auto', minWidth: 180, maxWidth: '100%' }}
                    value={bulletinStudentId}
                    onChange={(e) => { setBulletinStudentId(e.target.value); setBulletinAppreciation(''); }}
                  >
                    <option value="">— Sélectionner —</option>
                    {classStudents.map((s) => <option key={s.studentId} value={s.studentId}>{s.studentName}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                  <button
                    className="btn ep-no-print web-only"
                    style={{ background: T.primary, color: '#fff' }}
                    disabled={!bulletinStudentId}
                    onClick={() => window.print()}
                  >
                    <FiPrinter size={14} /> Imprimer
                  </button>
                  <button
                    className="btn ep-no-print"
                    style={{ background: T.dark, color: '#fff' }}
                    disabled={!bulletinStudentId || saving}
                    onClick={async () => {
                      setSaving(true);
                      try {
                        const studentName = classStudents.find((s) => s.studentId === bulletinStudentId)?.studentName || bulletinStudentId;
                        const response = await api.post(
                          '/coran/bulletin/pdf',
                          {
                            studentId: bulletinStudentId,
                            studentName,
                            classLabel: `${selectedClass?.level?.name || ''} — ${selectedClass?.level?.pole?.name || ''}`,
                            appreciation: bulletinAppreciation,
                          },
                          { responseType: 'blob' },
                        );
                        await saveFile(new Blob([response.data]), `bulletin-coran-${studentName.replace(/\s+/g, '-')}.pdf`);
                      } catch (e) {
                        console.error('Erreur téléchargement bulletin Coran', e);
                        toast.error('Impossible de générer le bulletin PDF');
                      } finally {
                        setSaving(false);
                      }
                    }}
                  >
                    <FiDownload size={14} /> {saving ? 'Génération…' : 'Télécharger PDF'}
                  </button>
                  <button
                    className="btn ep-no-print"
                    style={{ background: '#0891B2', color: '#fff' }}
                    disabled={!bulletinStudentId || publishing}
                    onClick={async () => {
                      setPublishing(true);
                      try {
                        const studentName = classStudents.find((s) => s.studentId === bulletinStudentId)?.studentName || bulletinStudentId;
                        const response = await api.post(
                          '/coran/bulletin/pdf',
                          {
                            studentId: bulletinStudentId,
                            studentName,
                            classLabel: `${selectedClass?.level?.name || ''} — ${selectedClass?.level?.pole?.name || ''}`,
                            appreciation: bulletinAppreciation,
                          },
                          { responseType: 'blob' },
                        );
                        const fileBase64 = await blobToBase64(response.data);
                        await api.post('/bulletins/publish', {
                          studentId: bulletinStudentId,
                          classId: selectedClassId,
                          period: 'ANNUEL',
                          fileName: `bulletin-coran-${studentName.replace(/\s+/g, '-')}.pdf`,
                          fileBase64,
                        });
                        toast.success('Bulletin publié — visible dans l\'espace famille');
                      } catch (e) {
                        console.error('Erreur publication bulletin Coran', e);
                        toast.error(e.response?.data?.error || 'Impossible de publier le bulletin');
                      } finally {
                        setPublishing(false);
                      }
                    }}
                  >
                    📢 {publishing ? 'Publication…' : 'Publier'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {!bulletinStudentId ? (
            <EmptyState icon="📄" text="Sélectionnez un élève pour générer le bulletin" />
          ) : (
            <CoranBulletin
              studentId={bulletinStudentId}
              studentName={classStudents.find((s) => s.studentId === bulletinStudentId)?.studentName || ''}
              classLabel={`${selectedClass?.level?.name || ''} — ${selectedClass?.level?.pole?.name || ''}`}
              classId={selectedClassId}
              appreciation={bulletinAppreciation}
              onAppreciationChange={setBulletinAppreciation}
            />
          )}
        </div>
      )}

      {tab === 'bulletin' && !isCoranClass && (
        <div>
          {/* Controls */}
          <div className="ep-sec" style={{ marginBottom: 14 }}>
            <SecHead>⚙️ Paramètres du bulletin</SecHead>
            <div className="ep-sec-body">
              <div className="ep-3col">
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, display: 'block' }}>Période</label>
                  <select className="form-control" value={selectedPeriod} onChange={(e) => setSelectedPeriod(e.target.value)}>
                    <option value="">— Sélectionner —</option>
                    {periodOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 4, display: 'block' }}>Élève</label>
                  <select className="form-control" value={bulletinStudentId} onChange={(e) => { setBulletinStudentId(e.target.value); setBulletinAppreciation(''); }}>
                    <option value="">— Sélectionner —</option>
                    {noteRows.map((r) => <option key={r.id} value={String(r.id)}>{r.studentName}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                  <button
                    className="btn ep-no-print web-only"
                    style={{ background: T.primary, color: '#fff' }}
                    disabled={!bulletinStudentId}
                    onClick={() => window.print()}
                  >
                    <FiPrinter size={14} /> Imprimer
                  </button>
                  <button
                    className="btn ep-no-print"
                    style={{ background: T.dark, color: '#fff' }}
                    disabled={!bulletinStudentId || !selectedPeriod || saving}
                    onClick={async () => {
                      setSaving(true);
                      try {
                        const response = await api.post(
                          '/evaluations/bulletin/pdf',
                          { classId: selectedClassId, period: selectedPeriod, studentId: bulletinStudentId, appreciation: bulletinAppreciation },
                          { responseType: 'blob' },
                        );
                        const studentName = noteRows.find((r) => String(r.id) === bulletinStudentId)?.studentName || bulletinStudentId;
                        await saveFile(new Blob([response.data]), `bulletin-${studentName.replace(/\s+/g, '-')}-${selectedPeriod}.pdf`);
                      } catch (e) {
                        console.error('Erreur téléchargement bulletin', e);
                        toast.error('Impossible de générer le bulletin PDF');
                      } finally {
                        setSaving(false);
                      }
                    }}
                  >
                    <FiDownload size={14} /> Télécharger PDF
                  </button>
                  <button
                    className="btn ep-no-print"
                    style={{ background: '#0891B2', color: '#fff' }}
                    disabled={!bulletinStudentId || !selectedPeriod || publishing}
                    onClick={async () => {
                      setPublishing(true);
                      try {
                        const response = await api.post(
                          '/evaluations/bulletin/pdf',
                          { classId: selectedClassId, period: selectedPeriod, studentId: bulletinStudentId, appreciation: bulletinAppreciation },
                          { responseType: 'blob' },
                        );
                        const studentName = noteRows.find((r) => String(r.id) === bulletinStudentId)?.studentName || bulletinStudentId;
                        const fileBase64 = await blobToBase64(response.data);
                        await api.post('/bulletins/publish', {
                          studentId: bulletinStudentId,
                          classId: selectedClassId,
                          period: selectedPeriod,
                          fileName: `bulletin-${studentName.replace(/\s+/g, '-')}-${selectedPeriod}.pdf`,
                          fileBase64,
                        });
                        toast.success('Bulletin publié — visible dans l\'espace famille');
                      } catch (e) {
                        console.error('Erreur publication bulletin', e);
                        toast.error(e.response?.data?.error || 'Impossible de publier le bulletin');
                      } finally {
                        setPublishing(false);
                      }
                    }}
                  >
                    📢 {publishing ? 'Publication…' : 'Publier'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bulletin preview */}
          {!bulletinStudentId ? (
            <EmptyState icon="📄" text="Sélectionnez une période et un élève pour générer le bulletin" />
          ) : (
            <div className="ep-bulletin ep-print-zone">
              {/* Bulletin header */}
              <div className="ep-bulletin-header">
                <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: 1 }}>
                  Association PARTAGE et AMC
                </div>
                <h2 style={{ margin: '6px 0', color: T.primary, fontSize: 20 }}>Bulletin de {periodOptions.find((o) => o.value === selectedPeriod)?.label || 'période'}</h2>
                <div style={{ fontSize: 14, color: 'var(--amc-text)', fontWeight: 600 }}>
                  {selectedClass?.level?.name} — {selectedClass?.level?.pole?.name}
                </div>
              </div>

              {/* Student info */}
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 12, color: '#6B7280' }}>Élève</div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{bulletinRow?.studentName}</div>
                </div>
                {bulletinAvg != null && bulletinMention && (
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 12, color: '#6B7280' }}>Moyenne générale</div>
                    <div style={{ fontWeight: 800, fontSize: 22, color: gradeColor(Number(bulletinAvg)) }}>{scaleGrade(bulletinAvg, classMaxGrade).toFixed(2)}/{classMaxGrade}</div>
                    <span className="ep-mention" style={{ background: bulletinMention.bg, color: bulletinMention.color }}>
                      {bulletinMention.text}
                    </span>
                  </div>
                )}
              </div>

              {/* Grades table */}
              <table>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Évaluation</th>
                    <th style={{ textAlign: 'center' }}>Note</th>
                    <th style={{ textAlign: 'center' }}>Appréciation</th>
                  </tr>
                </thead>
                <tbody>
                  {bulletinGrades.length === 0 ? (
                    <tr><td colSpan={3} style={{ textAlign: 'center', color: '#6B7280', padding: 16 }}>Aucune évaluation pour cette période</td></tr>
                  ) : (
                    bulletinGrades.map((g, i) => {
                      const g2 = g.grade != null && g.grade !== '' ? Number(g.grade) : null;
                      return (
                        <tr key={i}>
                          <td style={{ fontWeight: 600 }}>{g.label}</td>
                          <td style={{ textAlign: 'center', fontWeight: 800, color: gradeColor(g2), background: gradeBg(g2) }}>
                            {g2 != null ? `${scaleGrade(g2, g.maxGrade)}/${g.maxGrade}` : '—'}
                          </td>
                          <td style={{ textAlign: 'center', color: '#6B7280', fontSize: 12 }}>—</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>

              {/* Progress bar */}
              {bulletinAvg != null && (
                <div className="ep-bulletin-avg">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 12 }}>
                    <span style={{ fontWeight: 700 }}>Progression globale</span>
                    <span style={{ fontWeight: 700, color: gradeColor(Number(bulletinAvg)) }}>{Math.round((Number(bulletinAvg) / 10) * 100)}%</span>
                  </div>
                  <div style={{ height: 8, background: 'var(--amc-border)', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{ width: `${Math.round((Number(bulletinAvg) / 10) * 100)}%`, height: '100%', background: gradeColor(Number(bulletinAvg)), borderRadius: 999, transition: 'width .4s' }} />
                  </div>
                </div>
              )}

              {/* Teacher appreciation */}
              <div style={{ marginTop: 16 }}>
                <label style={{ fontSize: 13, fontWeight: 700, marginBottom: 6, display: 'block', color: 'var(--amc-text)' }}>
                  Appréciation de l'enseignant
                </label>
                <textarea
                  className="form-control ep-no-print"
                  rows={3}
                  placeholder="Saisissez votre appréciation générale…"
                  value={bulletinAppreciation}
                  onChange={(e) => setBulletinAppreciation(e.target.value)}
                />
                {bulletinAppreciation && (
                  <div style={{ marginTop: 8, padding: '10px 14px', background: T.light, border: `1px solid ${T.border}`, borderRadius: 'var(--amc-border-radius)', fontStyle: 'italic', fontSize: 14, color: T.dark }}>
                    « {bulletinAppreciation} »
                  </div>
                )}
              </div>

              {/* Signature zone */}
              <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 32 }}>Cachet et signature de l'enseignant</div>
                  <div style={{ width: 160, borderTop: '1px solid #D1D5DB' }} />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════ SUIVI CORAN ══════════════════════ */}
      {tab === 'coran' && isCoranClass && (
        <CoranTeacherPanel classId={selectedClassId} />
      )}

      {/* ══════════════════════ APPRÉCIATIONS RÉGULIÈRES ══════════════════════ */}
      {tab === 'appreciations' && isSoutienScolaireClass && (
        <AppreciationsPanel classId={selectedClassId} />
      )}

      {/* ══════════════════════ NOTES SCOLAIRE ══════════════════════ */}
      {tab === 'notesScolaires' && isSoutienScolaireClass && (
        <NotesScolaireTeacherPanel classId={selectedClassId} periodOptions={periodOptions} />
      )}

      {/* ══════════════════════ CAHIER DE LIAISON ══════════════════════ */}
      {tab === 'liaison' && (
        <LiaisonTeacherPanel classId={selectedClassId} accent={{ primary: T.primary, light: T.light }} />
      )}

      {/* ── Absence history modal ── */}
      {absenceHistoryModalOpen && (
        <div className="modal-overlay">
          <div className="card modal-card" style={{ maxWidth: 720 }}>
            <div className="card-header">
              <h3 style={{ color: T.primary }}>📋 Historique des absences</h3>
              <button className="btn btn-outline btn-sm" onClick={() => setAbsenceHistoryModalOpen(false)}>Fermer</button>
            </div>
            <div style={{ padding: 16 }}>
              <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                <table>
                  <thead>
                    <tr><th>Date</th><th>Cours / séance</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {absenceHistoryRows.length === 0 ? (
                      <tr><td colSpan={3} style={{ textAlign: 'center', padding: 20, color: '#6B7280' }}>Aucune saisie enregistrée</td></tr>
                    ) : (
                      absenceHistoryRows.map((l) => (
                        <tr key={l.id}>
                          <td>{fmtDate(l.date, { day: '2-digit', month: 'long', year: 'numeric' })}</td>
                          <td>{l.title}</td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <button type="button" className="btn btn-sm btn-outline" style={{ marginRight: 6 }} onClick={() => openAttendanceForEdit(l.date)}>
                              <FiEdit2 size={12} /> Modifier
                            </button>
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => exportLessonPdf(l.id, l.title)}>PDF</button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
