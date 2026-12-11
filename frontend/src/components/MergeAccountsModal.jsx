import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiGitMerge } from 'react-icons/fi';
import api from '../api/axios';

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
export default function MergeAccountsModal({ user, apiBase = '/super-admin', onClose, onMerged }) {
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
      const { data } = await api.get(`${apiBase}/users`, { params: { name: query.trim(), role: 'FAMILLE', limit: 8 } });
      setResults((data.users || []).filter((u) => u.id !== user.id));
    } catch { toast.error('Recherche impossible'); }
    finally { setSearching(false); }
  };

  useEffect(() => {
    if (!other) { setPreview(null); return; }
    setPreviewLoading(true);
    setConfirmEmail('');
    api.get(`${apiBase}/users/merge-preview`, { params: { primaryUserId: primaryId, secondaryUserId: secondaryId } })
      .then(({ data }) => setPreview(data))
      .catch((err) => { toast.error(err.response?.data?.error || 'Impossible de préparer la fusion'); setPreview(null); })
      .finally(() => setPreviewLoading(false));
  }, [other?.id, primaryId]);

  const emailMatches = absorbedEmail && confirmEmail.trim().toLowerCase() === absorbedEmail.toLowerCase();

  const handleMerge = async () => {
    if (!emailMatches) return;
    setMerging(true);
    try {
      await api.post(`${apiBase}/users/merge`, { primaryUserId: primaryId, secondaryUserId: secondaryId, confirmEmail });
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
