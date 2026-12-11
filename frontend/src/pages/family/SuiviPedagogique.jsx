import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { openAbsenceDocument } from '../../utils/absenceDocument';
import { downloadHomeworkAttachment } from '../../utils/homeworkAttachment';
import toast from 'react-hot-toast';
import CoranFamilyPanel from '../../components/coran/CoranFamilyPanel';
import FamilyAppreciationsPanel from '../../components/appreciations/FamilyAppreciationsPanel';
import NotesScolaireFamilyPanel from '../../components/notesScolaires/NotesScolaireFamilyPanel';
import FamilyBulletinsPanel from '../../components/bulletins/FamilyBulletinsPanel';
import LiaisonFamilyPanel from '../../components/liaison/LiaisonFamilyPanel';

/* ─── styles ────────────────────────────────────────────────────────────────── */
const STYLES = `
  .sp-header    { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; margin-bottom:14px; }
  .sp-pills     { display:flex; gap:8px; flex-wrap:wrap; }
  .sp-tabs      { display:grid; grid-template-columns:repeat(4,1fr); border-radius:var(--amc-border-radius-lg); overflow:hidden; border:1px solid var(--amc-border); background:var(--amc-light-bg-2); margin-bottom:18px; box-shadow:var(--amc-shadow); }
  .sp-tab       { display:flex; flex-direction:column; align-items:center; gap:3px; padding:10px 6px; border:none; cursor:pointer; background:transparent; color:#6B7280; font-family:var(--amc-font-family); font-size:11px; font-weight:500; transition:background .15s,color .15s; line-height:1.2; text-align:center; }
  .sp-tab.active{ background:var(--amc-primary); color:#fff; font-weight:700; }
  .sp-tab-icon  { font-size:16px; line-height:1; }
  .sp-tab + .sp-tab { border-left:1px solid var(--amc-border); }
  .sp-tab.active + .sp-tab { border-left-color:var(--amc-primary); }
  .sp-sec       { background:#fff; border-radius:var(--amc-border-radius-lg); border:1px solid var(--amc-border); box-shadow:var(--amc-shadow); overflow:hidden; margin-bottom:12px; }
  .sp-sec-head  { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:10px 14px; background:var(--amc-light-bg-2); border-bottom:1px solid var(--amc-border); font-weight:700; font-size:13px; color:var(--amc-text); }
  .sp-sec-body  { padding:12px 14px; }
  .sp-note-row  { display:flex; align-items:flex-start; gap:10px; padding:8px 10px; border-radius:var(--amc-border-radius); margin-bottom:6px; }
  .sp-note-row:last-child { margin-bottom:0; }
  .sp-hw-card   { padding:9px 10px; background:var(--amc-light-bg-2); border-radius:var(--amc-border-radius); border:1px solid var(--amc-border); margin-bottom:8px; }
  .sp-hw-card:last-child { margin-bottom:0; }
  .sp-link-btn  { font-size:12px; color:var(--amc-primary); background:none; border:none; cursor:pointer; font-weight:700; font-family:var(--amc-font-family); padding:0; }
  .sp-link-btn:hover { text-decoration:underline; }
  .sp-pill-btn  { display:inline-flex; align-items:center; gap:7px; padding:5px 12px 5px 5px; border-radius:999px; border:none; cursor:pointer; font-family:var(--amc-font-family); font-weight:600; font-size:13px; transition:all .15s; white-space:nowrap; }
  .sp-avg-badge { display:inline-flex; align-items:center; gap:8px; padding:4px 12px; border-radius:var(--amc-border-radius); border:1px solid var(--amc-border); }
  .sp-empty     { background:#fff; border-radius:var(--amc-border-radius-lg); border:1px solid var(--amc-border); box-shadow:var(--amc-shadow); padding:32px 16px; text-align:center; }
  .sp-course-chip { display:inline-block; background:#DBEAFE; color:#1E40AF; padding:3px 10px; border-radius:999px; font-size:12px; font-weight:600; border:1px solid #BFDBFE; margin:3px; }
  .sp-dash-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(270px,1fr)); gap:14px; }
  .sp-notes-grid{ display:grid; grid-template-columns:repeat(auto-fit,minmax(250px,1fr)); gap:12px; }
  .sp-ab-card   { border-radius:var(--amc-border-radius-lg); border:1px solid var(--amc-border); box-shadow:var(--amc-shadow); overflow:hidden; margin-bottom:10px; background:#fff; }
  .sp-ab-head   { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; padding:10px 14px; }
  .sp-ab-meta   { font-size:12px; color:#6B7280; margin-top:2px; }
  .sp-ab-justif { padding:10px 14px; background:#F8FAFC; border-top:1px solid var(--amc-border); }
  .sp-justify-form { padding:10px 14px; border-top:1px solid var(--amc-border); }
  .sp-hw-full   { padding:0; border-radius:var(--amc-border-radius-lg); border:1px solid var(--amc-border); box-shadow:var(--amc-shadow); background:#fff; margin-bottom:12px; overflow:hidden; }
  .sp-hw-header { display:flex; justify-content:space-between; align-items:center; gap:8px; padding:9px 14px; background:var(--amc-light-bg-2); border-bottom:1px solid var(--amc-border); }
  .sp-hw-body   { padding:12px 14px; }
  .sp-hw-done-toggle { display:flex; align-items:center; gap:8px; margin-top:10px; padding-top:10px; border-top:1px solid var(--amc-border); font-size:13px; font-weight:600; color:var(--amc-text); cursor:pointer; user-select:none; }
  .sp-hw-done-toggle input { width:16px; height:16px; cursor:pointer; accent-color:var(--amc-success); flex-shrink:0; }
  .sp-devoirs-content, .sp-absences-content { max-width:760px; }
  .sp-pole-group      { margin-bottom:22px; }
  .sp-pole-group:last-child { margin-bottom:0; }
  .sp-pole-group-head { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:6px 2px; margin-bottom:10px; }
  .sp-pole-group-title{ display:flex; align-items:center; gap:8px; font-weight:800; font-size:14px; color:var(--amc-text); }
  .sp-pole-icon        { width:26px; height:26px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:13px; flex-shrink:0; }
  .badge-teal   { background:#CCFBF1; color:#134E4A; }

  @media(max-width:600px){
    .sp-tab-label { font-size:9px; }
    .sp-dash-grid { grid-template-columns:1fr; }
  }
  @media(max-width:480px){
    .sp-notes-grid { grid-template-columns:1fr; }
    .sp-header     { flex-direction:column; align-items:flex-start; }
  }
`;

/* ─── helpers ───────────────────────────────────────────────────────────────── */
function getPeriodOptions(period) {
  if (period === 'TRIMESTRIEL') return [
    { label: 'Trimestre 1', value: 'TRIMESTRE_1' },
    { label: 'Trimestre 2', value: 'TRIMESTRE_2' },
    { label: 'Trimestre 3', value: 'TRIMESTRE_3' },
  ];
  if (period === 'SEMESTRIEL') return [
    { label: 'Semestre 1', value: 'SEMESTRE_1' },
    { label: 'Semestre 2', value: 'SEMESTRE_2' },
  ];
  return [{ label: 'Année complète', value: 'ANNUEL' }];
}

function gradeColor(g, max = 10) {
  if (g == null) return '#6B7280';
  const pct = (g / max) * 100;
  return pct >= 80 ? '#16A34A' : pct >= 60 ? '#D97706' : '#DC2626';
}
function gradeBg(g, max = 10) {
  if (g == null) return 'var(--amc-light-bg-2)';
  const pct = (g / max) * 100;
  return pct >= 80 ? '#F0FDF4' : pct >= 60 ? '#FFFBEB' : '#FEF2F2';
}
function fmtDate(d, opts) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('fr-FR', opts || { day: '2-digit', month: 'short', year: 'numeric' });
}

/* ─── regroupement des devoirs par pôle ──────────────────────────────────────── */
/* Couleurs alignées sur les jetons déjà utilisés dans le portail (.badge-*, .stat-icon.*) : */
const POLE_ORDER = ['Arabe', 'Coran', 'Soutien scolaire'];
const POLE_META = {
  'Arabe':           { icon: '🗣️', color: 'var(--amc-primary)', bg: '#DBEAFE', badgeClass: 'badge-info' },
  'Coran':           { icon: '📖', color: '#134E4A',            bg: '#CCFBF1', badgeClass: 'badge-teal' },
  'Soutien scolaire':{ icon: '📝', color: '#92400E',            bg: '#FEF3C7', badgeClass: 'badge-warning' },
};
const DEFAULT_POLE_META = { icon: '📚', color: '#4B5563', bg: '#F3F4F6', badgeClass: 'badge-gray' };

function groupHomeworksByPole(list) {
  const groups = new Map();
  list.forEach((hw) => {
    const key = hw.poleName || 'Autre';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(hw);
  });
  const others = [...groups.keys()]
    .filter((k) => !POLE_ORDER.includes(k) && k !== 'Autre')
    .sort((a, b) => a.localeCompare(b));
  const orderedKeys = [...POLE_ORDER.filter((k) => groups.has(k)), ...others, ...(groups.has('Autre') ? ['Autre'] : [])];
  return orderedKeys.map((key) => ({
    poleName: key,
    meta: POLE_META[key] || DEFAULT_POLE_META,
    items: [...groups.get(key)].sort((a, b) => new Date(b.date) - new Date(a.date)),
  }));
}

/* ─── sub-components ────────────────────────────────────────────────────────── */
function Avatar({ name, size = 28 }) {
  const initial = String(name || '?')[0].toUpperCase();
  const palette = ['#213B88', '#0088CC', '#0891B2', '#059669', '#7C3AED', '#D97706'];
  const bg = palette[initial.charCodeAt(0) % palette.length];
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: bg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: Math.round(size * 0.42), fontWeight: 800, flexShrink: 0, userSelect: 'none' }}>
      {initial}
    </div>
  );
}

// Les notes arrivent stockées sur 10 ; `max` est le barème d'affichage (10 ou 20,
// paramétré par l'administration). Les couleurs restent calculées sur 10.
function scaleGrade(grade, max = 10) {
  return Math.round(((Number(grade) * max) / 10) * 100) / 100;
}

function NoteCircle({ grade, max = 10, size = 42 }) {
  const color = gradeColor(grade);
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', border: `2.5px solid ${color}`, background: gradeBg(grade), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <span style={{ fontSize: Math.round(size * 0.29), fontWeight: 800, color, lineHeight: 1 }}>{grade != null ? scaleGrade(grade, max) : '—'}</span>
      <span style={{ fontSize: 8, color: '#6B7280', lineHeight: 1 }}>/{max}</span>
    </div>
  );
}

function JustifBadge({ status }) {
  const map = {
    NONE:      { label: 'Non justifiée',    cls: 'badge-danger' },
    PENDING:   { label: 'En attente',        cls: 'badge-warning' },
    VALIDATED: { label: '✓ Justifiée',       cls: 'badge-success' },
    REJECTED:  { label: '✗ Refusée',         cls: 'badge-danger' },
  };
  const { label, cls } = map[status] || map.NONE;
  return <span className={`badge ${cls}`}>{label}</span>;
}

const TABS = [
  { id: 'dashboard', label: 'Tableau de bord', icon: '📊' },
  { id: 'absences',  label: 'Absences',         icon: '📅' },
  { id: 'notes',     label: 'Notes',             icon: '⭐' },
  { id: 'devoirs',   label: 'Devoirs',           icon: '📚' },
  { id: 'bulletins', label: 'Bulletins',         icon: '📄' },
];

const MAX_JUSTIFICATION_DOCUMENTS = 5;
// Même limite que le serveur (familyPedagogyService) ; l'envoi groupé reste sous la
// limite de taille des requêtes de l'API (20 Mo, base64 compris).
const MAX_JUSTIFICATION_DOCUMENT_BYTES = 10 * 1024 * 1024;
const MAX_JUSTIFICATION_TOTAL_BYTES = 14 * 1024 * 1024;
const JUSTIFICATION_ACCEPT = 'application/pdf,image/*,.pdf,.jpg,.jpeg,.png,.heic,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
// Une photo de téléphone (3 à 8 Mo) est réduite avant l'envoi : lisible et bien plus légère.
const PHOTO_MAX_SIDE = 1800;
const PHOTO_COMPRESS_ABOVE_BYTES = 1.5 * 1024 * 1024;

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Photo JPEG/PNG/WebP réduite via un canvas ; null si le navigateur ne sait pas la
// décoder, le fichier d'origine est alors envoyé tel quel.
function compressPhoto(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      resolve(dataUrl.startsWith('data:image/jpeg') ? dataUrl : null);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

function dataUrlBytes(dataUrl) {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return Math.floor((base64.length * 3) / 4);
}

// Prépare un justificatif choisi par la famille : { fileName, base64, size }, ou une erreur lisible.
async function readJustificationFile(file) {
  let base64 = null;
  let fileName = file.name || 'justificatif';
  if (/^image\/(jpeg|png|webp)$/i.test(file.type) && file.size > PHOTO_COMPRESS_ABOVE_BYTES) {
    base64 = await compressPhoto(file);
    if (base64) fileName = `${fileName.replace(/\.[^.]+$/, '')}.jpg`;
  }
  if (!base64) {
    if (file.size > MAX_JUSTIFICATION_DOCUMENT_BYTES) {
      throw new Error(`« ${file.name} » dépasse 10 Mo (${(file.size / 1024 / 1024).toFixed(1)} Mo)`);
    }
    base64 = await fileToBase64(file);
  }
  return { fileName, base64, size: dataUrlBytes(base64) };
}

// Lit les fichiers sélectionnés en respectant le nombre et la taille totale autorisés.
async function readJustificationFiles(selected, pendingFiles, existingCount) {
  if (existingCount + pendingFiles.length + selected.length > MAX_JUSTIFICATION_DOCUMENTS) {
    throw new Error(`Vous ne pouvez pas joindre plus de ${MAX_JUSTIFICATION_DOCUMENTS} documents`);
  }
  const added = [];
  for (const file of selected) {
    added.push(await readJustificationFile(file));
  }
  const total = [...pendingFiles, ...added].reduce((sum, f) => sum + (f.size || 0), 0);
  if (total > MAX_JUSTIFICATION_TOTAL_BYTES) {
    throw new Error('Documents trop volumineux au total (14 Mo maximum) : retirez-en un ou envoyez-les en plusieurs fois');
  }
  return added;
}

function formatFileSize(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} Mo` : `${Math.max(1, Math.round(bytes / 1024))} Ko`;
}

function toJustificationPayload(pendingFiles) {
  return pendingFiles.map(({ fileName, base64 }) => ({ fileName, base64 }));
}

/* ─── AbsenceCard ───────────────────────────────────────────────────────────── */
const REASON_OPTIONS = [
  { value: 'MALADE', label: 'Malade' },
  { value: 'VOYAGE',  label: 'Voyage' },
  { value: 'AUTRE',   label: 'Autre' },
];
// Pôle où un document devient obligatoire pour les motifs Malade/Voyage, avec
// justification automatique dès qu'un document est joint (voir aussi le backend,
// familyPedagogyService.js, qui applique la même règle côté serveur).
const AUTO_VALIDATE_POLE = 'coran';
const AUTO_VALIDATE_REASONS = ['MALADE', 'VOYAGE'];

function AbsenceCard({ absence, onJustified }) {
  const [open, setOpen]       = useState(false);
  const [comment, setComment] = useState('');
  const [reason, setReason]   = useState('');
  const [saving, setSaving]   = useState(false);
  const [pendingFiles, setPendingFiles] = useState([]); // [{ fileName, base64, size }]
  const [readingFiles, setReadingFiles] = useState(false);
  const [deletingDocId, setDeletingDocId] = useState(null);

  const documents = absence.justificationDocuments || [];
  const canJustify = absence.justificationStatus === 'NONE' || absence.justificationStatus === 'REJECTED';
  const isCoran = (absence.poleName || '').trim().toLowerCase() === AUTO_VALIDATE_POLE;
  const documentRequired = isCoran && AUTO_VALIDATE_REASONS.includes(reason);
  const hasDocument = documents.length + pendingFiles.length > 0;
  const borderColor = absence.justificationStatus === 'VALIDATED'
    ? '#16A34A'
    : absence.justificationStatus === 'PENDING'
      ? '#D97706'
      : '#DC2626';

  const handleFilesSelected = async (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (selected.length === 0) return;
    setReadingFiles(true);
    try {
      const added = await readJustificationFiles(selected, pendingFiles, documents.length);
      setPendingFiles((prev) => [...prev, ...added]);
    } catch (error) {
      toast.error(error?.message || 'Impossible de lire un des fichiers sélectionnés');
    } finally {
      setReadingFiles(false);
    }
  };

  const removePendingFile = (index) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDeleteDocument = async (documentId) => {
    setDeletingDocId(documentId);
    try {
      await api.delete(`/family/pedagogy/absences/${absence.id}/documents/${documentId}`);
      toast.success('Document supprimé');
      if (typeof onJustified === 'function') onJustified();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Impossible de supprimer ce document');
    } finally {
      setDeletingDocId(null);
    }
  };

  const handleSubmit = async () => {
    if (!comment.trim()) { toast.error('Veuillez saisir un commentaire'); return; }
    if (!reason) { toast.error('Veuillez sélectionner un motif d\'absence'); return; }
    if (documentRequired && !hasDocument) { toast.error('Un document justificatif est requis pour ce motif'); return; }
    setSaving(true);
    try {
      const { data } = await api.post(`/family/pedagogy/absences/${absence.id}/justify`, { comment, reason, documents: toJustificationPayload(pendingFiles) });
      toast.success(data?.justificationStatus === 'VALIDATED'
        ? 'Absence justifiée automatiquement ✓'
        : 'Justificatif envoyé — en attente de validation');
      setOpen(false);
      setComment('');
      setReason('');
      setPendingFiles([]);
      if (typeof onJustified === 'function') onJustified();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Impossible d\'envoyer le justificatif');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sp-ab-card" style={{ borderLeft: `4px solid ${borderColor}` }}>
      {/* En-tête */}
      <div className="sp-ab-head">
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {absence.status === 'late' ? '⏰ ' : ''}{absence.lessonTitle || 'Leçon'}
          </div>
          <div className="sp-ab-meta">{absence.classLabel} · {fmtDate(absence.date, { day: '2-digit', month: 'long', year: 'numeric' })}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <span className={`badge ${absence.status === 'late' ? 'badge-warning' : 'badge-danger'}`}>
            {absence.status === 'late' ? 'Retard' : 'Absence'}
          </span>
          <JustifBadge status={absence.justificationStatus} />
          {canJustify && (
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen((v) => !v)}>
              {open ? 'Annuler' : '✏️ Justifier'}
            </button>
          )}
        </div>
      </div>

      {/* Justificatif famille déjà soumis */}
      {absence.familyJustification && (
        <div className="sp-ab-justif">
          <div style={{ fontSize: 12, fontWeight: 700, color: '#6B7280', marginBottom: 4 }}>
            Votre justificatif
            {absence.absenceReason && (
              <span style={{ fontWeight: 400 }}> — {REASON_OPTIONS.find((o) => o.value === absence.absenceReason)?.label || absence.absenceReason}</span>
            )}
          </div>
          <div style={{ fontSize: 13, color: 'var(--amc-text)', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
            {absence.familyJustification}
          </div>
          {documents.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {documents.map((doc) => (
                <div key={doc.id} style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#fff', border: '1px solid var(--amc-border)', borderRadius: 8, padding: '4px 8px' }}>
                  <a href={doc.fileUrl} onClick={(e) => openAbsenceDocument(e, doc)} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: 'var(--amc-primary)', textDecoration: 'none', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    📎 {doc.fileName}
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDeleteDocument(doc.id)}
                    disabled={deletingDocId === doc.id}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#DC2626', fontSize: 13, padding: 0, lineHeight: 1 }}
                    aria-label={`Supprimer ${doc.fileName}`}
                  >
                    {deletingDocId === doc.id ? '…' : '✕'}
                  </button>
                </div>
              ))}
            </div>
          )}
          {absence.justificationStatus === 'REJECTED' && (
            <div style={{ marginTop: 6, fontSize: 12, color: '#DC2626', fontStyle: 'italic' }}>
              Ce justificatif a été refusé. Vous pouvez en soumettre un nouveau.
            </div>
          )}
          {absence.justificationStatus === 'REJECTED' && absence.rejectionComment && (
            <div style={{ marginTop: 8, padding: '8px 10px', background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#991B1B', marginBottom: 2 }}>Motif du refus</div>
              <div style={{ fontSize: 13, color: '#7F1D1D', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{absence.rejectionComment}</div>
            </div>
          )}
        </div>
      )}

      {/* Note professeur */}
      {absence.justification && (
        <div className="sp-ab-justif" style={{ background: '#F0FDF4' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#6B7280', marginBottom: 4 }}>Note du professeur</div>
          <div style={{ fontSize: 13, color: '#166534', fontStyle: 'italic' }}>{absence.justification}</div>
        </div>
      )}

      {/* Formulaire */}
      {open && (
        <div className="sp-justify-form">
          <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>
            Motif d'absence
          </label>
          <select
            className="form-control"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            style={{ marginBottom: 8, fontSize: 13 }}
          >
            <option value="">Sélectionner un motif…</option>
            {REASON_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>
            Commentaire
          </label>
          <textarea
            className="form-control"
            rows={3}
            placeholder="Expliquez le motif de l'absence (maladie, rendez-vous médical…)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            style={{ marginBottom: 8, fontSize: 13 }}
          />

          <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>
            Documents {documentRequired ? '(obligatoire pour ce motif)' : '(optionnel)'}
          </label>
          <input
            type="file"
            multiple
            accept={JUSTIFICATION_ACCEPT}
            onChange={handleFilesSelected}
            disabled={readingFiles || saving}
            style={{ marginBottom: 8, fontSize: 13 }}
          />
          <div style={{ marginBottom: 8, fontSize: 12, color: '#6B7280' }}>
            {readingFiles ? 'Préparation des documents…' : `PDF, photo ou Word : ${MAX_JUSTIFICATION_DOCUMENTS} documents maximum, 10 Mo chacun`}
          </div>
          {documentRequired && !hasDocument && (
            <div style={{ marginBottom: 8, fontSize: 12, color: '#DC2626' }}>
              {absence.justificationStatus === 'REJECTED'
                ? 'Un document justificatif est requis pour ce motif — il sera examiné par le responsable des absences.'
                : 'Un document justificatif est requis pour ce motif — l\'absence sera automatiquement justifiée dès son ajout.'}
            </div>
          )}
          {pendingFiles.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              {pendingFiles.map((file, index) => (
                <div key={`${file.fileName}-${index}`} style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#F8FAFC', border: '1px solid var(--amc-border)', borderRadius: 8, padding: '4px 8px' }}>
                  <span style={{ fontSize: 12, color: 'var(--amc-text)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    📎 {file.fileName} ({formatFileSize(file.size)})
                  </span>
                  <button
                    type="button"
                    onClick={() => removePendingFile(index)}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#DC2626', fontSize: 13, padding: 0, lineHeight: 1 }}
                    aria-label={`Retirer ${file.fileName}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(false)}>Annuler</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSubmit} disabled={saving || readingFiles || !comment.trim() || !reason || (documentRequired && !hasDocument)}>
              {saving ? 'Envoi…' : 'Envoyer'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── DeclareAbsenceForm : déclaration d'une absence à venir, avant le cours ──── */
function DeclareAbsenceForm({ student, onDeclared }) {
  const [open, setOpen]           = useState(false);
  const [classId, setClassId]     = useState('');
  const [date, setDate]           = useState('');
  const [reason, setReason]       = useState('');
  const [comment, setComment]     = useState('');
  const [pendingFiles, setPendingFiles] = useState([]);
  const [readingFiles, setReadingFiles] = useState(false);
  const [saving, setSaving]       = useState(false);

  const enrollments = student?.enrollments || [];
  const todayStr = new Date().toISOString().slice(0, 10);
  // Pôle Coran + motif Malade/Voyage : document obligatoire (même règle que « Justifier »).
  const selectedEnrollment = enrollments.find((e) => e.classId === classId);
  const isCoran = (selectedEnrollment?.poleName || '').trim().toLowerCase() === AUTO_VALIDATE_POLE;
  const documentRequired = isCoran && AUTO_VALIDATE_REASONS.includes(reason);
  const missingDocument = documentRequired && pendingFiles.length === 0;

  const handleFilesSelected = async (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (selected.length === 0) return;
    setReadingFiles(true);
    try {
      const added = await readJustificationFiles(selected, pendingFiles, 0);
      setPendingFiles((prev) => [...prev, ...added]);
    } catch (error) {
      toast.error(error?.message || 'Impossible de lire un des fichiers sélectionnés');
    } finally {
      setReadingFiles(false);
    }
  };

  const removePendingFile = (index) => {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setClassId('');
    setDate('');
    setReason('');
    setComment('');
    setPendingFiles([]);
  };

  const handleSubmit = async () => {
    if (!classId) { toast.error('Veuillez sélectionner un cours'); return; }
    if (!date) { toast.error('Veuillez sélectionner une date'); return; }
    if (!comment.trim()) { toast.error('Veuillez saisir un commentaire'); return; }
    if (!reason) { toast.error('Veuillez sélectionner un motif d\'absence'); return; }
    if (missingDocument) { toast.error('Un document justificatif est requis pour ce motif'); return; }
    setSaving(true);
    try {
      await api.post('/family/pedagogy/absences/declare', {
        studentId: student.id,
        classId,
        date,
        reason,
        comment,
        documents: toJustificationPayload(pendingFiles),
      });
      toast.success('Absence déclarée — le professeur en sera informé');
      resetForm();
      setOpen(false);
      if (typeof onDeclared === 'function') onDeclared();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Impossible de déclarer cette absence');
    } finally {
      setSaving(false);
    }
  };

  if (enrollments.length === 0) return null;

  return (
    <div className="sp-ab-card">
      <div className="sp-ab-head">
        <div style={{ fontWeight: 700, fontSize: 14 }}>📅 Déclarer une absence à venir</div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen((v) => !v)}>
          {open ? 'Annuler' : '+ Déclarer'}
        </button>
      </div>
      {open && (
        <div className="sp-justify-form">
          <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>Cours</label>
          <select className="form-control" value={classId} onChange={(e) => setClassId(e.target.value)} style={{ marginBottom: 8, fontSize: 13 }}>
            <option value="">Sélectionner un cours…</option>
            {enrollments.map((e) => (
              <option key={e.classId} value={e.classId}>{e.classLabel}</option>
            ))}
          </select>

          <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>Date de l'absence</label>
          <input type="date" className="form-control" min={todayStr} value={date} onChange={(e) => setDate(e.target.value)} style={{ marginBottom: 8, fontSize: 13 }} />

          <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>Motif d'absence</label>
          <select className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} style={{ marginBottom: 8, fontSize: 13 }}>
            <option value="">Sélectionner un motif…</option>
            {REASON_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

          <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>Commentaire</label>
          <textarea
            className="form-control"
            rows={3}
            placeholder="Expliquez le motif de l'absence à venir…"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            style={{ marginBottom: 8, fontSize: 13 }}
          />

          <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>
            Documents {documentRequired ? '(obligatoire pour ce motif)' : '(optionnel)'}
          </label>
          <input
            type="file"
            multiple
            accept={JUSTIFICATION_ACCEPT}
            onChange={handleFilesSelected}
            disabled={readingFiles || saving}
            style={{ marginBottom: 8, fontSize: 13 }}
          />
          <div style={{ marginBottom: 8, fontSize: 12, color: '#6B7280' }}>
            {readingFiles ? 'Préparation des documents…' : `PDF, photo ou Word : ${MAX_JUSTIFICATION_DOCUMENTS} documents maximum, 10 Mo chacun`}
          </div>
          {missingDocument && (
            <div style={{ marginBottom: 8, fontSize: 12, color: '#DC2626' }}>
              Pour le pôle Coran, un document justificatif (certificat médical, justificatif de voyage…) est obligatoire pour le motif « {reason === 'MALADE' ? 'Malade' : 'Voyage'} ».
            </div>
          )}
          {pendingFiles.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
              {pendingFiles.map((file, index) => (
                <div key={`${file.fileName}-${index}`} style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#F8FAFC', border: '1px solid var(--amc-border)', borderRadius: 8, padding: '4px 8px' }}>
                  <span style={{ fontSize: 12, color: 'var(--amc-text)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    📎 {file.fileName} ({formatFileSize(file.size)})
                  </span>
                  <button
                    type="button"
                    onClick={() => removePendingFile(index)}
                    style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#DC2626', fontSize: 13, padding: 0, lineHeight: 1 }}
                    aria-label={`Retirer ${file.fileName}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => { setOpen(false); resetForm(); }}>Annuler</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSubmit} disabled={saving || readingFiles || !classId || !date || !comment.trim() || !reason || missingDocument}>
              {saving ? 'Envoi…' : 'Déclarer l\'absence'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── main ──────────────────────────────────────────────────────────────────── */
export default function FamilyPedagogy() {
  const [students,          setStudents]          = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [tab,               setTab]               = useState('dashboard');
  const [loading,           setLoading]           = useState(true);
  const [dataLoading,       setDataLoading]       = useState(false);
  const [error,             setError]             = useState('');
  const [absences,          setAbsences]          = useState([]);
  const [homeworks,         setHomeworks]         = useState([]);
  const [notes,             setNotes]             = useState([]);
  const [liaisonThreads,    setLiaisonThreads]    = useState([]);
  const [liaisonContacts,   setLiaisonContacts]   = useState([]);
  const [liaisonLoading,    setLiaisonLoading]    = useState(false);

  useEffect(() => {
    api.get('/family/pedagogy/students')
      .then(({ data }) => {
        const s = data.students || [];
        setStudents(s);
        if (s.length > 0) setSelectedStudentId(s[0].id);
      })
      .catch(() => setError('Impossible de charger vos élèves.'))
      .finally(() => setLoading(false));
  }, []);

  const loadData = (studentId) => {
    if (!studentId) return;
    setDataLoading(true);
    setError('');
    Promise.all([
      api.get('/family/pedagogy/absences', { params: { studentId } }),
      api.get('/family/pedagogy/homework',  { params: { studentId } }),
      api.get('/family/pedagogy/notes',     { params: { studentId } }),
    ])
      .then(([absRes, hwRes, notesRes]) => {
        setAbsences(absRes.data.absences  || []);
        setHomeworks(hwRes.data.homeworks || []);
        setNotes(notesRes.data.notes      || []);
      })
      .catch((e) => setError(e.response?.data?.error || 'Erreur lors du chargement.'))
      .finally(() => setDataLoading(false));
  };

  useEffect(() => { loadData(selectedStudentId); }, [selectedStudentId]);

  // Cahier de liaison chargé à part : une erreur ici ne doit pas masquer le reste du
  // suivi, et le nombre de non lus s'affiche sur l'onglet avant même de l'ouvrir.
  const loadLiaison = (studentId) => {
    if (!studentId) return Promise.resolve();
    return api.get('/family/pedagogy/liaison', { params: { studentId } })
      .then(({ data }) => {
        setLiaisonThreads(data.threads || []);
        setLiaisonContacts(data.contacts || []);
      })
      .catch((e) => toast.error(e.response?.data?.error || 'Impossible de charger le cahier de liaison'));
  };

  useEffect(() => {
    setLiaisonThreads([]);
    setLiaisonContacts([]);
    if (!selectedStudentId) return;
    setLiaisonLoading(true);
    loadLiaison(selectedStudentId).finally(() => setLiaisonLoading(false));
  }, [selectedStudentId]);

  const reloadAbsences = () => {
    api.get('/family/pedagogy/absences', { params: { studentId: selectedStudentId } })
      .then(({ data }) => setAbsences(data.absences || []));
  };

  const handleToggleHomeworkDone = (homework) => {
    const nextDone = !homework.done;
    setHomeworks((prev) => prev.map((h) => (h.id === homework.id ? { ...h, done: nextDone } : h)));
    api.put(`/family/pedagogy/homework/${homework.id}/completion`, { studentId: selectedStudentId, done: nextDone })
      .catch((e) => {
        setHomeworks((prev) => prev.map((h) => (h.id === homework.id ? { ...h, done: homework.done } : h)));
        toast.error(e.response?.data?.error || 'Impossible de mettre à jour le devoir');
      });
  };

  /* ── derived ── */
  const selectedStudent  = students.find((s) => s.id === selectedStudentId);
  const validGrades      = notes.filter((n) => n.grade != null);
  const avgGrade         = validGrades.length > 0
    ? (validGrades.reduce((s, n) => s + Number(n.grade), 0) / validGrades.length).toFixed(1)
    : null;
  // Moyenne générale affichée dans le barème commun des classes, sur 10 s'ils diffèrent.
  const avgScale = new Set(validGrades.map((n) => n.classMaxGrade || 10)).size === 1 ? (validGrades[0].classMaxGrade || 10) : 10;
  const recentNotes      = [...notes].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 4);
  const recentHomeworks  = [...homeworks].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3);
  const notesByMatiere   = notes.reduce((acc, n) => {
    const k = n.classLabel || 'Autre';
    if (!acc[k]) acc[k] = [];
    acc[k].push(n);
    return acc;
  }, {});
  const courseAverages = Object.entries(notesByMatiere)
    .map(([course, courseNotes]) => {
      const valid = courseNotes.filter((n) => n.grade != null);
      const avg = valid.length > 0 ? valid.reduce((s, n) => s + Number(n.grade), 0) / valid.length : null;
      return { course, avg, max: courseNotes[0]?.classMaxGrade || 10 };
    })
    .filter((c) => c.avg != null);
  const pendingCount = absences.filter((a) => a.justificationStatus === 'PENDING').length;
  const missingCount = absences.filter((a) => a.status !== 'late').length;
  const lateCount    = absences.filter((a) => a.status === 'late').length;
  const liaisonUnread = liaisonThreads.reduce((n, t) => n + t.unreadCount, 0);
  const hasCoranEnrollment = (selectedStudent?.enrollments || []).some((e) => (e.classLabel || '').toLowerCase().includes('coran'));
  const soutienScolaireEnrollment = (selectedStudent?.enrollments || []).find((e) => (e.classLabel || '').toLowerCase().includes('soutien'));
  const hasSoutienScolaireEnrollment = !!soutienScolaireEnrollment;
  const soutienScolairePeriodOptions = getPeriodOptions(soutienScolaireEnrollment?.period);
  // Cahier de liaison en 2e position, juste après le tableau de bord.
  const visibleTabs = [
    TABS[0],
    { id: 'liaison', label: 'Cahier de liaison', icon: '📒' },
    ...TABS.slice(1),
    ...(hasCoranEnrollment ? [{ id: 'coran', label: 'Suivi Coran', icon: '📖' }] : []),
    ...(hasSoutienScolaireEnrollment ? [
      { id: 'appreciations', label: 'Appréciations régulières', icon: '⭐' },
      { id: 'notesScolaires', label: 'Notes Scolaire', icon: '📓' },
    ] : []),
  ];

  if (loading) return <p style={{ padding: 32, color: '#6B7280', textAlign: 'center' }}>Chargement…</p>;

  if (students.length === 0) {
    return (
      <div className="sp-empty">
        <div style={{ fontSize: 40, marginBottom: 12 }}>👨‍👩‍👧‍👦</div>
        <p style={{ color: '#6B7280' }}>
          Aucun enfant associé à votre compte.<br />
          Ajoutez un enfant dans <strong>Mes enfants</strong> pour accéder au suivi pédagogique.
        </p>
      </div>
    );
  }

  return (
    <>
      <style>{STYLES}</style>

      {/* ── header ── */}
      <div className="sp-header">
        <h2 style={{ margin: 0, color: 'var(--amc-primary)', fontSize: 20, fontWeight: 800 }}>Suivi pédagogique</h2>
        <div className="sp-pills">
          {students.map((s) => {
            const active = s.id === selectedStudentId;
            return (
              <button key={s.id} className="sp-pill-btn"
                onClick={() => { setSelectedStudentId(s.id); setTab('dashboard'); }}
                style={{ background: active ? 'var(--amc-primary)' : '#fff', color: active ? '#fff' : 'var(--amc-text)', boxShadow: active ? '0 2px 8px rgba(33,59,136,.3)' : 'var(--amc-shadow)', outline: `1.5px solid ${active ? 'var(--amc-primary)' : 'var(--amc-border)'}` }}
              >
                <Avatar name={s.firstName} size={26} />
                {s.firstName || 'Élève'}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── tabs ── */}
      <div className="sp-tabs" style={{ gridTemplateColumns: `repeat(${visibleTabs.length},1fr)` }}>
        {visibleTabs.map((t) => (
          <button key={t.id} className={`sp-tab${tab === t.id ? ' active' : ''}`} onClick={() => setTab(t.id)}>
            <span className="sp-tab-icon">{t.icon}</span>
            <span className="sp-tab-label">
              {t.label}
              {t.id === 'absences' && pendingCount > 0 && (
                <span style={{ marginLeft: 4, background: '#DC2626', color: '#fff', borderRadius: 999, padding: '0 5px', fontSize: 10 }}>{pendingCount}</span>
              )}
              {t.id === 'liaison' && liaisonUnread > 0 && (
                <span style={{ marginLeft: 4, background: '#DC2626', color: '#fff', borderRadius: 999, padding: '0 5px', fontSize: 10 }}>{liaisonUnread}</span>
              )}
            </span>
          </button>
        ))}
      </div>

      {error && (
        <div style={{ display: 'block', padding: '8px 12px', borderRadius: 'var(--amc-border-radius)', marginBottom: 12, fontSize: 13, background: '#FEF3C7', color: '#92400E' }}>
          ⚠️ {error}
        </div>
      )}

      {dataLoading ? (
        <p style={{ textAlign: 'center', padding: 40, color: '#6B7280' }}>Chargement des données…</p>
      ) : (
        <>
          {/* ════════ DASHBOARD ════════ */}
          {tab === 'dashboard' && (
            <div>
              {liaisonUnread > 0 && (
                <button type="button" className="sp-hw-card" onClick={() => setTab('liaison')}
                  style={{ display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', gap: 8, cursor: 'pointer', background: '#EFF6FF', borderColor: '#BFDBFE', marginBottom: 14, fontFamily: 'var(--amc-font-family)' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--amc-primary)' }}>
                    📒 {liaisonUnread} nouveau{liaisonUnread > 1 ? 'x' : ''} message{liaisonUnread > 1 ? 's' : ''} dans le cahier de liaison
                  </span>
                  <span className="sp-link-btn">Lire →</span>
                </button>
              )}
              {selectedStudent?.enrollments?.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#6B7280' }}>
                    Classe{selectedStudent.enrollments.length > 1 ? 's' : ''} de {selectedStudent.firstName} :
                  </span>
                  {selectedStudent.enrollments.map((e) => (
                    <span key={e.id} className="sp-course-chip">{e.classLabel || 'Cours'}</span>
                  ))}
                </div>
              )}
              <div className="stats-grid" style={{ marginBottom: 16 }}>
                <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => setTab('absences')}>
                  <div className={`stat-icon ${absences.length > 0 ? 'danger' : 'success'}`}>📅</div>
                  <div className="stat-info">
                    <h4 style={{ color: absences.length > 0 ? 'var(--amc-danger)' : 'var(--amc-success)' }}>{absences.length}</h4>
                    <p>Absence{absences.length !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                {courseAverages.length > 0 ? (
                  courseAverages.map((c) => (
                    <div key={c.course} className="stat-card" style={{ cursor: 'pointer' }} onClick={() => setTab('notes')}>
                      <div className="stat-icon warning">⭐</div>
                      <div className="stat-info">
                        <h4 style={{ color: gradeColor(c.avg) }}>{scaleGrade(c.avg, c.max).toFixed(1)}/{c.max}</h4>
                        <p>{c.course}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="stat-card">
                    <div className="stat-icon warning">⭐</div>
                    <div className="stat-info">
                      <h4 style={{ color: '#6B7280' }}>—</h4>
                      <p>Moyenne générale</p>
                    </div>
                  </div>
                )}
                <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => setTab('devoirs')}>
                  <div className="stat-icon primary">📚</div>
                  <div className="stat-info">
                    <h4>{homeworks.length}</h4>
                    <p>Devoir{homeworks.length !== 1 ? 's' : ''}</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon primary">📖</div>
                  <div className="stat-info">
                    <h4>{selectedStudent?.enrollments?.length ?? 0}</h4>
                    <p>Cours inscrits</p>
                  </div>
                </div>
              </div>

              <div className="sp-dash-grid">
                <div style={{ display: 'grid', gap: 14, alignContent: 'start' }}>
                  <div className="sp-sec">
                    <div className="sp-sec-head">
                      ⭐ Dernières notes
                      {recentNotes.length > 0 && <button className="sp-link-btn" onClick={() => setTab('notes')}>Voir tout →</button>}
                    </div>
                    {recentNotes.length > 0 ? (
                      <div className="sp-sec-body">
                        {recentNotes.map((n) => (
                          <div key={n.id} className="sp-note-row" style={{ background: gradeBg(n.grade) }}>
                            <NoteCircle grade={n.grade} max={n.maxGrade} size={40} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontWeight: 700, fontSize: 13 }}>{n.lessonTitle || 'Évaluation'}</div>
                              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 1 }}>{n.classLabel} · {fmtDate(n.date)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ padding: '16px 12px', textAlign: 'center', color: '#6B7280', fontSize: 13 }}>Aucune note pour le moment.</div>
                    )}
                  </div>
                  {/* Absences récentes dans le dashboard */}
                  <div className="sp-sec">
                    <div className="sp-sec-head">
                      📅 Absences récentes
                      {absences.length > 0 && <button className="sp-link-btn" onClick={() => setTab('absences')}>Voir tout →</button>}
                    </div>
                    {absences.length > 0 ? (
                      <div className="sp-sec-body">
                        {[...absences].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3).map((a) => (
                          <div key={a.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '7px 0', borderBottom: '1px solid var(--amc-border)' }}>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{fmtDate(a.date, { day: '2-digit', month: 'short' })}<span style={{ fontWeight: 400, color: '#6B7280', marginLeft: 6 }}>{a.classLabel}</span></div>
                            <JustifBadge status={a.justificationStatus} />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ padding: '16px 12px', textAlign: 'center', color: '#16A34A', fontSize: 13, fontWeight: 600 }}>✅ Aucune absence enregistrée.</div>
                    )}
                  </div>
                </div>
                <div className="sp-sec" style={{ alignSelf: 'start' }}>
                  <div className="sp-sec-head">
                    📚 Derniers devoirs
                    {recentHomeworks.length > 0 && <button className="sp-link-btn" onClick={() => setTab('devoirs')}>Voir tout →</button>}
                  </div>
                  {recentHomeworks.length > 0 ? (
                    <div className="sp-sec-body">
                      {recentHomeworks.map((hw) => (
                        <div key={hw.id} className="sp-hw-card">
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, gap: 8 }}>
                            <strong style={{ fontSize: 12, color: 'var(--amc-primary)' }}>{hw.classLabel || 'Classe'}</strong>
                            <span style={{ fontSize: 11, color: '#6B7280', flexShrink: 0 }}>{fmtDate(hw.date, { day: '2-digit', month: 'short' })}</span>
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--amc-text)', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', lineHeight: 1.5 }}>
                            {hw.body}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ padding: '16px 12px', textAlign: 'center', color: '#6B7280', fontSize: 13 }}>Aucun devoir pour le moment.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ════════ ABSENCES ════════ */}
          {tab === 'absences' && (
            <div className="sp-absences-content">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                <h3 style={{ margin: 0, color: 'var(--amc-primary)', fontSize: 16 }}>
                  Absences — {selectedStudent?.firstName}
                </h3>
                {absences.length > 0 && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {missingCount > 0 && <span className="badge badge-danger">{missingCount} absence{missingCount > 1 ? 's' : ''}</span>}
                    {lateCount > 0 && <span className="badge badge-warning">{lateCount} retard{lateCount > 1 ? 's' : ''}</span>}
                    {pendingCount > 0 && <span className="badge badge-warning">{pendingCount} en attente</span>}
                  </div>
                )}
              </div>

              <div style={{ marginBottom: 14 }}>
                <DeclareAbsenceForm student={selectedStudent} onDeclared={reloadAbsences} />
              </div>

              {absences.length === 0 ? (
                <div className="sp-empty">
                  <div style={{ fontSize: 36, marginBottom: 10 }}>✅</div>
                  <p style={{ color: '#16A34A', fontWeight: 700 }}>Aucune absence enregistrée — excellent !</p>
                </div>
              ) : (
                <div>
                  <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 12 }}>
                    Cliquez sur <strong>Justifier</strong> pour soumettre un motif d'absence. Le justificatif sera examiné par l'administrateur.
                  </p>
                  {[...absences].sort((a, b) => new Date(b.date) - new Date(a.date)).map((absence) => (
                    <AbsenceCard key={absence.id} absence={absence} onJustified={reloadAbsences} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ════════ NOTES ════════ */}
          {tab === 'notes' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                <h3 style={{ margin: 0, color: 'var(--amc-primary)', fontSize: 16 }}>Notes — {selectedStudent?.firstName}</h3>
                {avgGrade != null && (
                  <div className="sp-avg-badge" style={{ background: gradeBg(Number(avgGrade)) }}>
                    <span style={{ fontSize: 12, color: '#6B7280' }}>Moyenne générale</span>
                    <span style={{ fontWeight: 800, fontSize: 17, color: gradeColor(Number(avgGrade)) }}>
                      {scaleGrade(avgGrade, avgScale).toFixed(1)}<span style={{ fontSize: 11, fontWeight: 400, color: '#6B7280' }}>/{avgScale}</span>
                    </span>
                  </div>
                )}
              </div>
              {notes.length === 0 ? (
                <div className="sp-empty">
                  <div style={{ fontSize: 32, marginBottom: 10 }}>📝</div>
                  <p style={{ color: '#6B7280', fontSize: 14 }}>Aucune note disponible pour le moment.</p>
                </div>
              ) : (
                <div className="sp-notes-grid">
                  {Object.entries(notesByMatiere).map(([matiere, matiereNotes]) => {
                    const valid = matiereNotes.filter((n) => n.grade != null);
                    const mAvg  = valid.length > 0 ? valid.reduce((s, n) => s + Number(n.grade), 0) / valid.length : null;
                    const pct   = mAvg != null ? (mAvg / 10) * 100 : 0;
                    const mMax  = matiereNotes[0]?.classMaxGrade || 10;
                    return (
                      <div key={matiere} className="sp-sec" style={{ marginBottom: 0 }}>
                        <div className="sp-sec-head">
                          {matiere}
                          {mAvg != null && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <div style={{ width: 52, height: 5, background: 'var(--amc-border)', borderRadius: 999, overflow: 'hidden' }}>
                                <div style={{ width: `${pct}%`, height: '100%', background: gradeColor(mAvg), borderRadius: 999 }} />
                              </div>
                              <span style={{ fontSize: 12, fontWeight: 700, color: gradeColor(mAvg) }}>{scaleGrade(mAvg, mMax).toFixed(1)}/{mMax}</span>
                            </div>
                          )}
                        </div>
                        <div className="sp-sec-body">
                          {[...matiereNotes].sort((a, b) => new Date(b.date) - new Date(a.date)).map((n) => (
                            <div key={n.id} className="sp-note-row" style={{ background: gradeBg(n.grade) }}>
                              <NoteCircle grade={n.grade} max={n.maxGrade} size={42} />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontWeight: 700, fontSize: 13 }}>{n.lessonTitle || 'Évaluation'}</div>
                                <div style={{ fontSize: 11, color: '#6B7280', marginTop: 1 }}>{fmtDate(n.date)}</div>
                                {n.appreciation && (
                                  <div style={{ marginTop: 5, fontSize: 12, fontStyle: 'italic', color: 'var(--amc-text)', borderLeft: `3px solid ${gradeColor(n.grade)}`, paddingLeft: 8, lineHeight: 1.4 }}>
                                    « {n.appreciation} »
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ════════ DEVOIRS ════════ */}
          {tab === 'devoirs' && (
            <div className="sp-devoirs-content">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
                <h3 style={{ margin: 0, color: 'var(--amc-primary)', fontSize: 16 }}>Devoirs — {selectedStudent?.firstName}</h3>
                {homeworks.length > 0 && <span className="badge badge-info">{homeworks.length} message{homeworks.length > 1 ? 's' : ''}</span>}
              </div>
              {homeworks.length === 0 ? (
                <div className="sp-empty">
                  <div style={{ fontSize: 32, marginBottom: 10 }}>📚</div>
                  <p style={{ color: '#6B7280', fontSize: 14 }}>Aucun devoir disponible pour le moment.</p>
                </div>
              ) : (
                groupHomeworksByPole(homeworks).map((group) => (
                  <div key={group.poleName} className="sp-pole-group">
                    <div className="sp-pole-group-head">
                      <span className="sp-pole-group-title">
                        <span className="sp-pole-icon" style={{ background: group.meta.bg, color: group.meta.color }}>{group.meta.icon}</span>
                        {group.poleName}
                      </span>
                      <span className={`badge ${group.meta.badgeClass}`}>{group.items.length} devoir{group.items.length > 1 ? 's' : ''}</span>
                    </div>
                    {group.items.map((hw) => (
                      <div key={hw.id} className="sp-hw-full" style={{ borderLeft: `3px solid ${group.meta.color}` }}>
                        <div className="sp-hw-header">
                          <div>
                            <strong style={{ color: 'var(--amc-primary)', fontSize: 13 }}>{hw.classLabel || 'Classe'}</strong>
                            <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>{fmtDate(hw.date, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                            {hw.done && <span className="badge badge-success">✓ Fait</span>}
                            {hw.hasAttachment && (
                              <a
                                href="#"
                                onClick={(e) => downloadHomeworkAttachment(e, `/family/pedagogy/homework/${hw.id}/attachment`, hw.attachmentFilename)}
                                title={hw.attachmentFilename || undefined}
                                className="btn btn-outline btn-sm"
                              >
                                📥 Pièce jointe
                              </a>
                            )}
                          </div>
                        </div>
                        <div className="sp-hw-body">
                          <p style={{ whiteSpace: 'pre-wrap', margin: 0, fontSize: 14, color: 'var(--amc-text)', lineHeight: 1.7 }}>
                            {hw.body}
                          </p>
                          <label className="sp-hw-done-toggle">
                            <input type="checkbox" checked={!!hw.done} onChange={() => handleToggleHomeworkDone(hw)} />
                            <span>{hw.done ? `Fait le ${fmtDate(hw.completedAt, { day: '2-digit', month: 'short', year: 'numeric' })}` : 'Marquer ce devoir comme fait'}</span>
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          )}

          {/* ════════ BULLETINS ════════ */}
          {tab === 'bulletins' && (
            <div>
              <h3 style={{ margin: '0 0 14px', color: 'var(--amc-primary)', fontSize: 16 }}>
                Bulletins — {selectedStudent?.firstName}
              </h3>
              <FamilyBulletinsPanel studentId={selectedStudentId} />
            </div>
          )}

          {/* ════════ SUIVI CORAN ════════ */}
          {tab === 'coran' && hasCoranEnrollment && (
            <div>
              <h3 style={{ margin: '0 0 14px', color: 'var(--amc-primary)', fontSize: 16 }}>
                Suivi Coran — {selectedStudent?.firstName}
              </h3>
              <CoranFamilyPanel studentId={selectedStudentId} />
            </div>
          )}

          {/* ════════ APPRÉCIATIONS RÉGULIÈRES ════════ */}
          {tab === 'appreciations' && hasSoutienScolaireEnrollment && (
            <div>
              <h3 style={{ margin: '0 0 14px', color: 'var(--amc-primary)', fontSize: 16 }}>
                Appréciations régulières — {selectedStudent?.firstName}
              </h3>
              <FamilyAppreciationsPanel studentId={selectedStudentId} />
            </div>
          )}

          {/* ════════ NOTES SCOLAIRE ════════ */}
          {tab === 'notesScolaires' && hasSoutienScolaireEnrollment && (
            <div>
              <h3 style={{ margin: '0 0 14px', color: 'var(--amc-primary)', fontSize: 16 }}>
                Notes Scolaire — {selectedStudent?.firstName}
              </h3>
              <NotesScolaireFamilyPanel studentId={selectedStudentId} periodOptions={soutienScolairePeriodOptions} />
            </div>
          )}

          {/* ════════ CAHIER DE LIAISON ════════ */}
          {tab === 'liaison' && selectedStudent && (
            <LiaisonFamilyPanel
              student={selectedStudent}
              threads={liaisonThreads}
              contacts={liaisonContacts}
              loading={liaisonLoading}
              onReload={() => loadLiaison(selectedStudentId)}
              onThreadsChange={setLiaisonThreads}
            />
          )}
        </>
      )}
    </>
  );
}
