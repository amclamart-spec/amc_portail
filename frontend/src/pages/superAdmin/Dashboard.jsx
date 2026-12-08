import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { FiPlus, FiCheck, FiX, FiShield, FiKey, FiCopy, FiUserX, FiUserCheck, FiTrash2, FiGitMerge } from 'react-icons/fi';
import { ROLE_LABEL as SHARED_ROLE_LABEL } from '../../utils/roles';

// Dans l'espace Super Admin, on affiche les rôles sans le préfixe "Espace" (qui n'a de sens
// que dans le menu de la personne elle-même) — Famille/Professeur/Bénévole/Salarié plutôt
// qu'Espace Famille/Professeur/Bénévole/Salarié.
const ROLE_LABEL = Object.fromEntries(
  Object.entries(SHARED_ROLE_LABEL).map(([role, label]) => [role, label.replace(/^Espace /, '')])
);

const ALL_ROLES = [
  'SUPER_ADMIN', 'ADMIN', 'TRESORIER', 'PROFESSEUR', 'FAMILLE',
  'RESPONSABLE_POLE_CORAN', 'RESPONSABLE_POLE_ARABE', 'RESPONSABLE_POLE_SOUTIEN_SCO', 'RESPONSABLE_POLE_SCIENCE_IS',
  'RESPONSABLE_POLE_SOCIAL', 'OPERATEUR_SOCIAL',
  'RESPONSABLE_POLE_BENEVOLES', 'BENEVOLE',
  'RESPONSABLE_RH', 'SALARIE',
];

const STATUS_LABEL = { PENDING: 'En attente', APPROVED: 'Validé', REJECTED: 'Refusé' };
const STATUS_BADGE = { PENDING: 'badge-warning', APPROVED: 'badge-success', REJECTED: 'badge-danger' };

const EMPTY_NEW = { firstName: '', lastName: '', email: '', phone: '', role: 'FAMILLE' };

function fmtDate(d) { return d ? new Date(d).toLocaleDateString('fr-FR') : '—'; }

function GeneratedPasswordModal({ user, onClose }) {
  const [generatedPassword, setGeneratedPassword] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const { data } = await api.post(`/super-admin/users/${user.id}/reset-password`);
      setGeneratedPassword(data.password);
      toast.success('Mot de passe généré et sauvegardé');
    } catch { toast.error('Erreur lors de la génération du mot de passe'); }
    finally { setLoading(false); }
  };

  const handleCopy = () => { navigator.clipboard.writeText(generatedPassword); toast.success('Mot de passe copié'); };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="card modal-card" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div className="card-header"><h3>Mot de passe — {user.firstName} {user.lastName}</h3><button className="btn btn-outline btn-sm" onClick={onClose}>Fermer</button></div>
        <div style={{ padding: 16 }}>
          {!generatedPassword ? (
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleGenerate} disabled={loading}>
              {loading ? 'Génération…' : 'Générer un nouveau mot de passe'}
            </button>
          ) : (
            <div>
              <p style={{ marginBottom: 8, fontWeight: 600 }}>Nouveau mot de passe :</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <code style={{ flex: 1, padding: '8px 12px', background: '#F3F4F6', borderRadius: 6, fontSize: 15, letterSpacing: 1, border: '1px solid #E5E7EB' }}>{generatedPassword}</code>
                <button className="btn btn-outline btn-sm" onClick={handleCopy} title="Copier"><FiCopy /></button>
              </div>
              <p style={{ color: '#EF4444', fontSize: 13 }}>Notez ce mot de passe — il ne sera plus affiché après fermeture.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Confirmation de suppression définitive : aperçu de tout ce qui sera effacé, puis
// ressaisie de l'email du compte avant d'activer le bouton.
function DeleteUserModal({ user, onClose, onDeleted }) {
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.get(`/super-admin/users/${user.id}/deletion-impact`)
      .then(({ data }) => setImpact(data))
      .catch((err) => { toast.error(err.response?.data?.error || 'Impossible de préparer la suppression'); onClose(); })
      .finally(() => setLoading(false));
  }, [user.id]);

  const emailMatches = confirmEmail.trim().toLowerCase() === user.email.toLowerCase();

  const handleDelete = async () => {
    if (!emailMatches) return;
    setDeleting(true);
    try {
      await api.delete(`/super-admin/users/${user.id}`, { data: { confirmEmail } });
      toast.success(`Compte de ${user.firstName} ${user.lastName} supprimé définitivement`);
      onDeleted();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur lors de la suppression');
      setDeleting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="card modal-card" style={{ maxWidth: 520 }}>
        <div className="card-header">
          <h3 style={{ color: 'var(--amc-danger)' }}>Supprimer le compte — {user.firstName} {user.lastName}</h3>
          <button className="btn btn-outline btn-sm" onClick={onClose} disabled={deleting}>Fermer</button>
        </div>
        <div style={{ padding: 16 }}>
          {loading ? <p style={{ textAlign: 'center', color: '#6B7280' }}>Analyse des données liées…</p> : impact && (
            impact.canDelete ? (
              <>
                <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', borderRadius: 8, padding: '10px 12px', fontSize: 13, marginBottom: 12 }}>
                  ⚠️ <strong>Action définitive et irréversible.</strong> Le compte <strong>{user.email}</strong> et toutes les données ci-dessous seront supprimés.
                  Pour conserver l'historique, utilisez plutôt « Désactiver ».
                </div>
                {impact.items.length > 0 ? (
                  <ul style={{ margin: '0 0 12px', paddingLeft: 18, fontSize: 13, lineHeight: 1.7 }}>
                    {impact.items.map((item) => (
                      <li key={item.label}><strong>{item.count}</strong> — {item.label}</li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ fontSize: 13, color: '#6B7280' }}>Aucune donnée liée en dehors du compte lui-même.</p>
                )}
                <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>
                  Pour confirmer, saisissez l'email du compte : <span style={{ fontFamily: 'monospace' }}>{user.email}</span>
                </label>
                <input className="form-control" value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} autoComplete="off" placeholder={user.email} />
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
                  <button type="button" className="btn btn-outline" onClick={onClose} disabled={deleting}>Annuler</button>
                  <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={!emailMatches || deleting}>
                    <FiTrash2 size={12} /> {deleting ? 'Suppression…' : 'Supprimer définitivement'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', color: '#92400E', borderRadius: 8, padding: '10px 12px', fontSize: 13 }}>
                  {impact.refusal || (
                    <>
                      Ce compte ne peut pas être supprimé : il est l'auteur d'enregistrements de l'association qu'il faut conserver
                      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                        {impact.blockers.map((b) => <li key={b.label}><strong>{b.count}</strong> {b.label}</li>)}
                      </ul>
                      <div style={{ marginTop: 6 }}>Utilisez « Désactiver » pour bloquer l'accès à ce compte.</div>
                    </>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                  <button type="button" className="btn btn-outline" onClick={onClose}>Fermer</button>
                </div>
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}

function MergeAccountSummary({ title, account, tone }) {
  const colors = tone === 'keep'
    ? { background: '#F0FDF4', border: '#BBF7D0', color: '#166534' }
    : { background: '#FFF7ED', border: '#FED7AA', color: '#9A3412' };
  return (
    <div style={{ background: colors.background, border: `1px solid ${colors.border}`, borderRadius: 8, padding: '10px 12px', fontSize: 13, minWidth: 0 }}>
      <div style={{ fontWeight: 700, color: colors.color, marginBottom: 4 }}>{title}</div>
      <div style={{ fontWeight: 600, wordBreak: 'break-all' }}>{account.email}</div>
      <div style={{ color: '#6B7280' }}>{account.familyName ? `Famille ${account.familyName}` : 'Pas de fiche famille'}</div>
      <div style={{ marginTop: 6 }}><strong>Parents :</strong> {account.parents.join(', ') || '—'}</div>
      <div><strong>Enfants :</strong> {account.students.join(', ') || '—'}</div>
      <div><strong>Inscriptions :</strong> {account.enrollments} · <strong>Paiements :</strong> {account.payments} · <strong>Documents :</strong> {account.documents}</div>
    </div>
  );
}

// Fusion de deux comptes Famille : choix du second compte, de l'email principal, aperçu,
// puis ressaisie de l'email du compte absorbé avant d'activer le bouton.
function MergeAccountsModal({ user, onClose, onMerged }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [other, setOther] = useState(null);
  const [primaryId, setPrimaryId] = useState(user.id);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [merging, setMerging] = useState(false);

  const secondaryId = other && (primaryId === user.id ? other.id : user.id);
  const absorbedEmail = other && (primaryId === user.id ? other.email : user.email);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const { data } = await api.get('/super-admin/users', { params: { name: query.trim(), role: 'FAMILLE', limit: 8 } });
      setResults((data.users || []).filter((u) => u.id !== user.id));
    } catch { toast.error('Recherche impossible'); }
    finally { setSearching(false); }
  };

  useEffect(() => {
    if (!other) { setPreview(null); return; }
    setPreviewLoading(true);
    setConfirmEmail('');
    api.get('/super-admin/users/merge-preview', { params: { primaryUserId: primaryId, secondaryUserId: secondaryId } })
      .then(({ data }) => setPreview(data))
      .catch((err) => { toast.error(err.response?.data?.error || 'Impossible de préparer la fusion'); setPreview(null); })
      .finally(() => setPreviewLoading(false));
  }, [other?.id, primaryId]);

  const emailMatches = absorbedEmail && confirmEmail.trim().toLowerCase() === absorbedEmail.toLowerCase();

  const handleMerge = async () => {
    if (!emailMatches) return;
    setMerging(true);
    try {
      await api.post('/super-admin/users/merge', { primaryUserId: primaryId, secondaryUserId: secondaryId, confirmEmail });
      toast.success('Comptes fusionnés');
      onMerged();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur lors de la fusion');
      setMerging(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="card modal-card" style={{ maxWidth: 640 }}>
        <div className="card-header">
          <h3>Fusionner des comptes — {user.firstName} {user.lastName}</h3>
          <button className="btn btn-outline btn-sm" onClick={onClose} disabled={merging}>Fermer</button>
        </div>
        <div style={{ padding: 16, display: 'grid', gap: 14 }}>
          <p style={{ margin: 0, fontSize: 13, color: '#6B7280' }}>
            Les parents, enfants (avec inscriptions, présences, notes), paiements et documents des deux comptes sont réunis dans un seul compte.
            L'autre adresse devient l'email secondaire de la famille et garde son mot de passe.
          </p>

          <div>
            <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>1. Compte à fusionner avec {user.email}</label>
            {other ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-gray" style={{ fontSize: 13 }}>{other.lastName} {other.firstName} — {other.email}</span>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => { setOther(null); setPrimaryId(user.id); }} disabled={merging}>Changer</button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="form-control"
                    placeholder="Nom, prénom ou email du second compte Famille"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  />
                  <button type="button" className="btn btn-secondary" onClick={handleSearch} disabled={searching}>{searching ? '…' : 'Chercher'}</button>
                </div>
                {results && (
                  <div style={{ marginTop: 8, display: 'grid', gap: 4 }}>
                    {results.length === 0 ? <span style={{ fontSize: 13, color: '#6B7280' }}>Aucun compte Famille trouvé.</span> : results.map((u) => (
                      <button key={u.id} type="button" className="btn btn-outline btn-sm" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => setOther(u)}>
                        {u.lastName} {u.firstName} — {u.email}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {other && (
            <div>
              <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>2. Choisissez l'email principal (cliquez sur une adresse)</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
                {[user, other].map((u) => {
                  const selected = primaryId === u.id;
                  return (
                    <label
                      key={u.id}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: '10px 12px', borderRadius: 8, cursor: merging ? 'default' : 'pointer', wordBreak: 'break-all',
                        border: `2px solid ${selected ? 'var(--amc-primary)' : 'var(--amc-border, #E5E7EB)'}`,
                        background: selected ? '#EEF2FF' : 'transparent',
                      }}
                    >
                      <input type="radio" name="merge-primary" checked={selected} onChange={() => setPrimaryId(u.id)} disabled={merging} />
                      <span style={{ flex: 1 }}>
                        <strong>{u.email}</strong>
                        <span style={{ display: 'block', fontSize: 12, color: selected ? 'var(--amc-primary)' : '#6B7280' }}>
                          {selected ? '★ Email principal' : 'Deviendra email secondaire'}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {other && (previewLoading ? <p style={{ textAlign: 'center', color: '#6B7280', margin: 0 }}>Analyse des comptes…</p> : preview && (
            preview.canMerge ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
                  <MergeAccountSummary title="Conservé — email principal" account={preview.primary} tone="keep" />
                  <MergeAccountSummary title="Absorbé — devient email secondaire" account={preview.secondary} tone="absorb" />
                </div>
                <div style={{ background: '#EEF2FF', border: '1px solid #C7D2FE', color: '#1E3A8A', borderRadius: 8, padding: '10px 12px', fontSize: 13, lineHeight: 1.6 }}>
                  <strong>Après fusion :</strong> toutes les inscriptions ({preview.result.enrollments}) et les {preview.result.students} enfant(s)
                  sont regroupés sous <strong style={{ wordBreak: 'break-all' }}>{preview.result.email}</strong>.
                  {preview.duplicateStudents.length > 0 && (
                    <div>Enfant(s) présent(s) dans les deux comptes, réunis en une seule fiche avec toutes leurs inscriptions : <strong>{preview.duplicateStudents.join(', ')}</strong>.</div>
                  )}
                  {preview.duplicateParents.length > 0 && (
                    <div>Parent(s) en double, gardé(s) une seule fois : <strong>{preview.duplicateParents.join(', ')}</strong>.</div>
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ justifySelf: 'start' }}
                  onClick={() => setPrimaryId(secondaryId)}
                  disabled={merging}
                >
                  ⇄ Inverser : mettre {preview.secondary.email} en email principal
                </button>
                {preview.warnings.length > 0 && (
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#92400E', lineHeight: 1.6 }}>
                    {preview.warnings.map((w) => <li key={w}>{w}</li>)}
                  </ul>
                )}
                <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', color: '#991B1B', borderRadius: 8, padding: '10px 12px', fontSize: 13 }}>
                  ⚠️ <strong>Action irréversible.</strong> Le compte <strong>{preview.secondary.email}</strong> est supprimé après le transfert de ses membres et données.
                </div>
                <div>
                  <label style={{ fontSize: 13, fontWeight: 700, display: 'block', marginBottom: 6 }}>
                    3. Pour confirmer, saisissez l'email du compte absorbé : <span style={{ fontFamily: 'monospace' }}>{preview.secondary.email}</span>
                  </label>
                  <input className="form-control" value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} autoComplete="off" placeholder={preview.secondary.email} />
                </div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-outline" onClick={onClose} disabled={merging}>Annuler</button>
                  <button type="button" className="btn btn-danger" onClick={handleMerge} disabled={!emailMatches || merging}>
                    <FiGitMerge size={12} /> {merging ? 'Fusion…' : 'Fusionner les comptes'}
                  </button>
                </div>
              </>
            ) : (
              <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', color: '#92400E', borderRadius: 8, padding: '10px 12px', fontSize: 13 }}>
                {preview.refusal}
                <div style={{ marginTop: 8 }}>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setPrimaryId(secondaryId)}>
                    ⇄ Essayer avec l'autre adresse en email principal
                  </button>
                </div>
              </div>
            )
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SuperAdminDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'pending'

  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);

  const [pending, setPending] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(false);

  const [createModal, setCreateModal] = useState(false);
  const [newUser, setNewUser] = useState(EMPTY_NEW);
  const [saving, setSaving] = useState(false);

  const [rolesModal, setRolesModal] = useState(null); // user being edited
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [rolesSaving, setRolesSaving] = useState(false);

  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [passwordModalUser, setPasswordModalUser] = useState(null);
  const [deleteModalUser, setDeleteModalUser] = useState(null);
  const [mergeModalUser, setMergeModalUser] = useState(null);

  const loadUsers = async (p = page) => {
    setLoading(true);
    try {
      const params = { page: p, limit: 20 };
      if (search) params.name = search;
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/super-admin/users', { params });
      setUsers(data.users || []);
      setTotal(data.total || 0);
    } catch { toast.error('Impossible de charger les utilisateurs'); }
    finally { setLoading(false); }
  };

  const loadPending = async () => {
    setPendingLoading(true);
    try {
      const { data } = await api.get('/super-admin/users/pending');
      setPending(data.users || []);
    } catch { toast.error('Impossible de charger les demandes en attente'); }
    finally { setPendingLoading(false); }
  };

  useEffect(() => { loadUsers(1); loadPending(); }, []);

  const handleSearch = () => { setPage(1); loadUsers(1); };
  const handlePageChange = (p) => { setPage(p); loadUsers(p); };
  const totalPages = Math.max(1, Math.ceil(total / 20));

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newUser.firstName || !newUser.lastName || !newUser.email || !newUser.role) {
      toast.error('Prénom, nom, email et rôle sont requis');
      return;
    }
    setSaving(true);
    try {
      await api.post('/super-admin/users', newUser);
      toast.success('Utilisateur créé — un email d\'invitation lui a été envoyé');
      setCreateModal(false);
      setNewUser(EMPTY_NEW);
      loadUsers(1);
      setPage(1);
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
    finally { setSaving(false); }
  };

  const openRolesModal = (u) => { setRolesModal(u); setSelectedRoles(u.roles || [u.role]); };
  const toggleRole = (role) => {
    setSelectedRoles((prev) => (prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]));
  };

  const handleSaveRoles = async () => {
    if (selectedRoles.length === 0) { toast.error('Au moins un rôle est requis'); return; }
    setRolesSaving(true);
    try {
      await api.put(`/super-admin/users/${rolesModal.id}/roles`, { roles: selectedRoles });
      toast.success('Rôles mis à jour');
      setRolesModal(null);
      loadUsers(page);
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
    finally { setRolesSaving(false); }
  };

  const handleApprove = async (id) => {
    try {
      await api.put(`/super-admin/users/${id}/approve`);
      toast.success('Compte validé');
      loadPending();
      loadUsers(page);
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
  };

  const openReject = (u) => { setRejectModal(u); setRejectReason(''); };
  const handleReject = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/super-admin/users/${rejectModal.id}/reject`, { reason: rejectReason });
      toast.success('Demande refusée');
      setRejectModal(null);
      loadPending();
      loadUsers(page);
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
  };

  const handleToggleActive = async (u) => {
    const nextActive = !(u.isActive !== false);
    if (!nextActive && !confirm(`Désactiver le compte de ${u.firstName} ${u.lastName} ? La connexion sera bloquée, les données seront conservées.`)) return;
    try {
      await api.put(`/super-admin/users/${u.id}/active`, { isActive: nextActive });
      toast.success(nextActive ? 'Compte réactivé' : 'Compte désactivé');
      loadUsers(page);
    } catch (err) { toast.error(err.response?.data?.error || 'Erreur'); }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ color: 'var(--amc-primary)', margin: 0 }}>Super Admin — Utilisateurs</h2>
        <button className="btn btn-primary" onClick={() => setCreateModal(true)}><FiPlus size={14} /> Créer un utilisateur</button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button className={`btn btn-sm ${activeTab === 'all' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('all')}>
          Tous les utilisateurs ({total})
        </button>
        <button className={`btn btn-sm ${activeTab === 'pending' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setActiveTab('pending')}>
          En attente de validation ({pending.length})
        </button>
      </div>

      {activeTab === 'all' && (
        <div className="card">
          <div style={{ padding: 12, borderBottom: '1px solid var(--amc-border)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              className="form-control"
              placeholder="Rechercher (nom, prénom, email)…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              style={{ flex: 1, minWidth: 200 }}
            />
            <select className="form-control" style={{ width: 220 }} value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
              <option value="">Tous rôles</option>
              {ALL_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r] || r}</option>)}
            </select>
            <select className="form-control" style={{ width: 160 }} value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="">Tous statuts</option>
              <option value="PENDING">En attente</option>
              <option value="APPROVED">Validés</option>
              <option value="REJECTED">Refusés</option>
            </select>
            <button className="btn btn-secondary" onClick={handleSearch}>Chercher</button>
            <button className="btn btn-outline" onClick={() => { setSearch(''); setRoleFilter(''); setStatusFilter(''); setPage(1); loadUsers(1); }}>Effacer</button>
          </div>
          {loading ? <p style={{ padding: 24, textAlign: 'center', color: '#6B7280' }}>Chargement…</p> : (
            <div className="table-container">
              <table>
                <thead><tr><th>Nom</th><th>Email</th><th>Rôles</th><th>Statut</th><th>Compte</th><th>Membre depuis</th><th>Actions</th></tr></thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr><td colSpan="7" style={{ textAlign: 'center', padding: 24, color: '#6B7280' }}>Aucun utilisateur trouvé</td></tr>
                  ) : users.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.lastName} {u.firstName}</td>
                      <td>{u.email}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {(u.roles || [u.role]).map((r) => (
                            <span key={r} className="badge badge-gray" style={{ fontSize: 11 }}>{ROLE_LABEL[r] || r}</span>
                          ))}
                        </div>
                      </td>
                      <td><span className={`badge ${STATUS_BADGE[u.validationStatus]}`}>{STATUS_LABEL[u.validationStatus] || u.validationStatus}</span></td>
                      <td><span className={`badge ${u.isActive === false ? 'badge-danger' : 'badge-success'}`}>{u.isActive === false ? 'Désactivé' : 'Actif'}</span></td>
                      <td>{fmtDate(u.createdAt)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button className="btn btn-sm btn-outline" onClick={() => openRolesModal(u)}><FiShield size={12} /> Rôles</button>
                          <button className="btn btn-sm btn-outline" onClick={() => setPasswordModalUser(u)}><FiKey size={12} /> MDP</button>
                          <button className="btn btn-sm btn-outline" onClick={() => handleToggleActive(u)}>
                            {u.isActive === false ? <><FiUserCheck size={12} /> Réactiver</> : <><FiUserX size={12} /> Désactiver</>}
                          </button>
                          {(u.roles || [u.role]).includes('FAMILLE') && (
                            <button className="btn btn-sm btn-outline" onClick={() => setMergeModalUser(u)}><FiGitMerge size={12} /> Fusionner</button>
                          )}
                          {u.id !== user?.id && (
                            <button className="btn btn-sm btn-danger" onClick={() => setDeleteModalUser(u)}><FiTrash2 size={12} /> Supprimer</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: 12 }}>
              <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => handlePageChange(page - 1)}>Précédent</button>
              <span style={{ padding: '4px 12px', color: '#6B7280' }}>Page {page} / {totalPages}</span>
              <button className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => handlePageChange(page + 1)}>Suivant</button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'pending' && (
        <div className="card">
          <div className="card-header"><h3>Demandes en attente de validation</h3></div>
          <p style={{ padding: '0 16px', color: '#6B7280', fontSize: 13 }}>
            Les comptes Famille sont validés automatiquement à l'inscription et n'apparaissent jamais ici.
          </p>
          {pendingLoading ? <p style={{ padding: 24, textAlign: 'center', color: '#6B7280' }}>Chargement…</p> : (
            <div className="table-container">
              <table>
                <thead><tr><th>Nom</th><th>Email</th><th>Téléphone</th><th>Rôle demandé</th><th>Date de la demande</th><th>Actions</th></tr></thead>
                <tbody>
                  {pending.length === 0 ? (
                    <tr><td colSpan="6" style={{ textAlign: 'center', padding: 24, color: '#6B7280' }}>Aucune demande en attente</td></tr>
                  ) : pending.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.lastName} {u.firstName}</td>
                      <td>{u.email}</td>
                      <td>{u.phone || '—'}</td>
                      <td><span className="badge badge-gray">{ROLE_LABEL[u.role] || u.role}</span></td>
                      <td>{fmtDate(u.createdAt)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-sm btn-primary" onClick={() => handleApprove(u.id)}><FiCheck size={12} /> Valider</button>
                          <button className="btn btn-sm btn-danger" onClick={() => openReject(u)}><FiX size={12} /> Refuser</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal création utilisateur */}
      {createModal && (
        <div className="modal-overlay">
          <div className="card modal-card" style={{ maxWidth: 440 }}>
            <div className="card-header"><h3>Créer un utilisateur</h3><button className="btn btn-outline btn-sm" onClick={() => setCreateModal(false)}>Fermer</button></div>
            <form onSubmit={handleCreate} style={{ padding: 16, display: 'grid', gap: 12 }}>
              <p style={{ color: '#6B7280', fontSize: 13, margin: 0 }}>
                Le compte est créé et validé immédiatement. La personne reçoit un email pour définir son mot de passe.
              </p>
              <div className="form-group" style={{ margin: 0 }}>
                <label>Prénom *</label>
                <input className="form-control" value={newUser.firstName} onChange={(e) => setNewUser((p) => ({ ...p, firstName: e.target.value }))} required />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label>Nom *</label>
                <input className="form-control" value={newUser.lastName} onChange={(e) => setNewUser((p) => ({ ...p, lastName: e.target.value }))} required />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label>Email *</label>
                <input className="form-control" type="email" value={newUser.email} onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))} required />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label>Téléphone</label>
                <input className="form-control" value={newUser.phone} onChange={(e) => setNewUser((p) => ({ ...p, phone: e.target.value }))} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label>Rôle *</label>
                <select className="form-control" value={newUser.role} onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))} required>
                  {ALL_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r] || r}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setCreateModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? '…' : 'Créer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal gestion des rôles */}
      {rolesModal && (
        <div className="modal-overlay">
          <div className="card modal-card" style={{ maxWidth: 460 }}>
            <div className="card-header">
              <h3>Rôles — {rolesModal.firstName} {rolesModal.lastName}</h3>
              <button className="btn btn-outline btn-sm" onClick={() => setRolesModal(null)}>Fermer</button>
            </div>
            <div style={{ padding: 16 }}>
              <p style={{ color: '#6B7280', fontSize: 13, marginTop: 0 }}>
                Cochez les rôles à accorder à cet utilisateur. Au moins un rôle est requis.
                {rolesModal.id === user?.id && <> Vous ne pouvez pas retirer votre propre rôle Super Admin.</>}
              </p>
              <div style={{ display: 'grid', gap: 4, maxHeight: 320, overflowY: 'auto' }}>
                {ALL_ROLES.map((r) => (
                  <label key={r} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedRoles.includes(r)}
                      disabled={rolesModal.id === user?.id && r === 'SUPER_ADMIN' && rolesModal.role === 'SUPER_ADMIN'}
                      onChange={() => toggleRole(r)}
                    />
                    {ROLE_LABEL[r] || r}
                  </label>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
                <button type="button" className="btn btn-outline" onClick={() => setRolesModal(null)}>Annuler</button>
                <button type="button" className="btn btn-primary" onClick={handleSaveRoles} disabled={rolesSaving}>{rolesSaving ? '…' : 'Enregistrer'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal refus */}
      {rejectModal && (
        <div className="modal-overlay">
          <div className="card modal-card" style={{ maxWidth: 420 }}>
            <div className="card-header"><h3>Refuser la demande de {rejectModal.firstName} {rejectModal.lastName}</h3><button className="btn btn-outline btn-sm" onClick={() => setRejectModal(null)}>Fermer</button></div>
            <form onSubmit={handleReject} style={{ padding: 16, display: 'grid', gap: 12 }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label>Motif (optionnel, envoyé par email)</label>
                <textarea className="form-control" rows={3} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline" onClick={() => setRejectModal(null)}>Annuler</button>
                <button type="submit" className="btn btn-danger">Confirmer le refus</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {passwordModalUser && (
        <GeneratedPasswordModal user={passwordModalUser} onClose={() => setPasswordModalUser(null)} />
      )}

      {mergeModalUser && (
        <MergeAccountsModal
          user={mergeModalUser}
          onClose={() => setMergeModalUser(null)}
          onMerged={() => { setMergeModalUser(null); loadUsers(page); }}
        />
      )}

      {deleteModalUser && (
        <DeleteUserModal
          user={deleteModalUser}
          onClose={() => setDeleteModalUser(null)}
          onDeleted={() => { setDeleteModalUser(null); loadUsers(page); }}
        />
      )}
    </div>
  );
}
