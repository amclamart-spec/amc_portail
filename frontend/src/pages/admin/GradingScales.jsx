import { useEffect, useMemo, useState } from 'react';
import { FiEdit2, FiTrash2, FiPlus } from 'react-icons/fi';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const SCALE_OPTIONS = [10, 20];

const emptyForm = { id: null, poleId: '', levelId: '', classId: '', subject: '', maxGrade: 20 };

const DAY_LABEL = {
  LUNDI: 'Lundi', MARDI: 'Mardi', MERCREDI: 'Mercredi', JEUDI: 'Jeudi', VENDREDI: 'Vendredi', SAMEDI: 'Samedi', DIMANCHE: 'Dimanche',
};

function classLabel(cls) {
  if (!cls) return '';
  const day = DAY_LABEL[cls.dayOfWeek] || cls.dayOfWeek || '';
  const time = cls.startTime ? ` ${cls.startTime}${cls.endTime ? `–${cls.endTime}` : ''}` : '';
  const year = cls.schoolYear?.label ? ` (${cls.schoolYear.label})` : '';
  return `${cls.level?.name || 'Classe'} — ${day}${time}${year}`;
}

// Pôle effectif d'une classe : Class.poleId n'est pas toujours renseigné.
const classPoleId = (cls) => cls.poleId || cls.level?.poleId || cls.level?.pole?.id || '';

function scopeLabel(rule) {
  if (rule.class) return `Classe : ${classLabel(rule.class)}`;
  if (rule.level) return `Niveau : ${rule.level.name}`;
  return 'Tout le pôle';
}

export default function AdminGradingScales() {
  const [rules, setRules] = useState([]);
  const [poles, setPoles] = useState([]);
  const [levels, setLevels] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const loadRules = () => api.get('/admin/grading-scales').then(({ data }) => setRules(data.rules || []));

  useEffect(() => {
    (async () => {
      try {
        const [rulesRes, polesRes, levelsRes, yearsRes] = await Promise.all([
          api.get('/admin/grading-scales'),
          api.get('/admin/poles'),
          api.get('/admin/niveaux'),
          api.get('/admin/school-years'),
        ]);
        setRules(rulesRes.data.rules || []);
        setPoles(polesRes.data.poles || []);
        setLevels(levelsRes.data.levels || []);
        const years = yearsRes.data.schoolYears || [];
        const currentYear = years.find((y) => y.isCurrent) || years[0];
        const classesRes = await api.get('/admin/classes', { params: currentYear ? { schoolYearId: currentYear.id } : {} });
        setClasses(classesRes.data.classes || []);
      } catch (error) {
        toast.error(error.response?.data?.error || 'Impossible de charger le paramétrage des notes');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const poleLevels = useMemo(() => levels.filter((l) => l.poleId === form.poleId), [levels, form.poleId]);
  const poleClasses = useMemo(
    () => classes
      .filter((c) => classPoleId(c) === form.poleId && (!form.levelId || c.levelId === form.levelId))
      .sort((a, b) => classLabel(a).localeCompare(classLabel(b), 'fr')),
    [classes, form.poleId, form.levelId],
  );
  // Matières déjà utilisées dans le pôle, proposées à la saisie.
  const knownSubjects = useMemo(
    () => [...new Set(rules.filter((r) => r.poleId === form.poleId && r.subject).map((r) => r.subject))],
    [rules, form.poleId],
  );

  const rulesByPole = useMemo(() => poles.map((pole) => ({
    pole,
    rules: rules
      .filter((r) => r.poleId === pole.id)
      .sort((a, b) => (a.classId ? 2 : a.levelId ? 1 : 0) - (b.classId ? 2 : b.levelId ? 1 : 0)
        || String(a.subject || '').localeCompare(String(b.subject || ''), 'fr')),
  })), [poles, rules]);

  // Barème appliqué par défaut à tout le pôle (règle « Tout le pôle » sans matière).
  const poleDefault = (poleId) => rules.find((r) => r.poleId === poleId && !r.levelId && !r.classId && !r.subject)?.maxGrade || 10;

  const setField = (field, value) => setForm((prev) => {
    const next = { ...prev, [field]: value };
    if (field === 'poleId') { next.levelId = ''; next.classId = ''; }
    if (field === 'levelId') next.classId = '';
    return next;
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.poleId) { toast.error('Choisissez un pôle'); return; }
    setSaving(true);
    const payload = {
      poleId: form.poleId,
      levelId: form.levelId || null,
      classId: form.classId || null,
      subject: form.subject.trim() || null,
      maxGrade: Number(form.maxGrade),
    };
    try {
      if (form.id) await api.put(`/admin/grading-scales/${form.id}`, payload);
      else await api.post('/admin/grading-scales', payload);
      toast.success(form.id ? 'Règle mise à jour' : 'Règle ajoutée');
      setForm((prev) => ({ ...emptyForm, poleId: prev.poleId }));
      await loadRules();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Impossible d\'enregistrer la règle');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (rule) => {
    setForm({
      id: rule.id,
      poleId: rule.poleId,
      levelId: rule.levelId || '',
      classId: rule.classId || '',
      subject: rule.subject || '',
      maxGrade: rule.maxGrade,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (rule) => {
    if (!window.confirm(`Supprimer cette règle (${scopeLabel(rule)}${rule.subject ? `, ${rule.subject}` : ''}) ?`)) return;
    try {
      await api.delete(`/admin/grading-scales/${rule.id}`);
      toast.success('Règle supprimée');
      if (form.id === rule.id) setForm(emptyForm);
      await loadRules();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Impossible de supprimer la règle');
    }
  };

  if (loading) return <div style={{ padding: 20 }}>Chargement…</div>;

  return (
    <div>
      <h2 style={{ color: 'var(--amc-primary)', marginBottom: 6 }}>Paramétrage des notes</h2>
      <p style={{ color: '#6B7280', marginBottom: 16, fontSize: 14, maxWidth: 820 }}>
        Choisissez si les notes sont saisies <strong>sur 10</strong> ou <strong>sur 20</strong>, pour tout un pôle, un niveau,
        une classe, et éventuellement une matière. La règle la plus précise s'applique (classe, puis niveau, puis pôle ;
        une règle avec matière l'emporte sur la même sans matière). Sans règle, les notes sont sur 10.
        Les matières déclarées ici sont proposées aux professeurs lors de la saisie des notes.
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginBottom: 12 }}>{form.id ? 'Modifier la règle' : 'Ajouter une règle'}</h3>
        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10, alignItems: 'end' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Pôle *</label>
              <select className="form-control" value={form.poleId} onChange={(e) => setField('poleId', e.target.value)} required>
                <option value="">— Choisir —</option>
                {poles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Niveau</label>
              <select className="form-control" value={form.levelId} onChange={(e) => setField('levelId', e.target.value)} disabled={!form.poleId}>
                <option value="">Tous les niveaux</option>
                {poleLevels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Classe</label>
              <select className="form-control" value={form.classId} onChange={(e) => setField('classId', e.target.value)} disabled={!form.poleId}>
                <option value="">Toutes les classes</option>
                {poleClasses.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Matière (optionnel)</label>
              <input
                className="form-control"
                list="grading-subjects"
                value={form.subject}
                onChange={(e) => setField('subject', e.target.value)}
                placeholder="Ex : Mathématiques"
                maxLength={80}
              />
              <datalist id="grading-subjects">
                {knownSubjects.map((s) => <option key={s} value={s} />)}
              </datalist>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label>Barème</label>
              <div style={{ display: 'flex', gap: 6 }}>
                {SCALE_OPTIONS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`btn btn-sm ${Number(form.maxGrade) === value ? 'btn-primary' : 'btn-outline'}`}
                    style={{ flex: 1 }}
                    onClick={() => setField('maxGrade', value)}
                    aria-pressed={Number(form.maxGrade) === value}
                  >
                    Sur {value}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}>
            {form.id && (
              <button type="button" className="btn btn-outline" onClick={() => setForm(emptyForm)}>Annuler</button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {form.id ? <FiEdit2 size={14} /> : <FiPlus size={14} />} {saving ? 'Enregistrement…' : form.id ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>

      {rulesByPole.map(({ pole, rules: poleRules }) => (
        <div key={pole.id} className="card" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: poleRules.length ? 10 : 0 }}>
            <h3 style={{ margin: 0 }}>{pole.name}</h3>
            <span className="badge badge-info">Par défaut : sur {poleDefault(pole.id)}</span>
          </div>
          {poleRules.length === 0 ? (
            <p style={{ margin: 0, color: '#6B7280', fontSize: 13 }}>Aucune règle : toutes les notes de ce pôle sont sur 10.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr><th>Périmètre</th><th>Matière</th><th>Barème</th><th style={{ width: 110 }}>Actions</th></tr>
                </thead>
                <tbody>
                  {poleRules.map((rule) => (
                    <tr key={rule.id}>
                      <td>{scopeLabel(rule)}</td>
                      <td>{rule.subject || <span style={{ color: '#9CA3AF' }}>Toutes</span>}</td>
                      <td><strong>Sur {rule.maxGrade}</strong></td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <button type="button" className="btn btn-outline btn-sm" style={{ marginRight: 6 }} onClick={() => handleEdit(rule)} aria-label="Modifier">
                          <FiEdit2 size={13} />
                        </button>
                        <button type="button" className="btn btn-outline btn-sm" style={{ color: '#DC2626' }} onClick={() => handleDelete(rule)} aria-label="Supprimer">
                          <FiTrash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
