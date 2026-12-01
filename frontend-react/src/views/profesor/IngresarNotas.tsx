import { useEffect, useState, useCallback } from 'react';
import { get, getAuth, post, put, del } from '../../api/client';
import type { Materia, Matricula, Nota, SugerenciaNota, Estudiante } from '../../api/types';

interface IngresarNotasProps {
  idProfesor: string;
}

export default function IngresarNotas({ idProfesor }: IngresarNotasProps) {
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [matriculas, setMatriculas] = useState<Matricula[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [estudiantes, setEstudiantes] = useState<Estudiante[]>([]);
  const [sugerencias, setSugerencias] = useState<Record<string, SugerenciaNota>>({});
  const [idMateria, setIdMateria] = useState('');
  const [valores, setValores] = useState<Record<string, { n1: string; n2: string; n3: string }>>({});
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [mats, matrics, ns, ests] = await Promise.all([
        get<Materia[]>('/materias/'),
        getAuth<Matricula[]>('/matriculas/'),
        getAuth<Nota[]>('/notas/'),
        get<Estudiante[]>('/estudiantes/'),
      ]);
      const mias = mats.filter((m) => m.id_profesor === idProfesor);
      setMaterias(mias);
      setMatriculas(matrics);
      setNotas(ns);
      setEstudiantes(ests);
      if (mias.length && !idMateria) setIdMateria(mias[0].id_materia);

      const mapa: Record<string, { n1: string; n2: string; n3: string }> = {};
      ns.forEach((n) => {
        if (!n.calculada) {
          mapa[n.id_matricula] = {
            n1: n.nota1 != null ? String(n.nota1) : '',
            n2: n.nota2 != null ? String(n.nota2) : '',
            n3: n.nota3 != null ? String(n.nota3) : '',
          };
        }
      });
      setValores(mapa);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las materias.');
    } finally {
      setCargando(false);
    }
  }, [idProfesor, idMateria]);

  useEffect(() => { cargar(); }, [cargar]);

  useEffect(() => {
    if (!idMateria) return;
    getAuth<SugerenciaNota[]>(`/notas/sugerencias/${encodeURIComponent(idMateria)}`)
      .then((lista) => {
        const mapa: Record<string, SugerenciaNota> = {};
        lista.forEach((s) => { mapa[s.cedula] = s; });
        setSugerencias(mapa);
      })
      .catch(() => setSugerencias({}));
  }, [idMateria]);

  const deLaMateria = matriculas.filter((m) => m.id_materia === idMateria);
  const nombreEstudiante = (ced: string) => {
    const e = estudiantes.find((x) => x.id_estudiante === ced);
    return e ? `${e.nombre} ${e.apellidos}` : ced;
  };

  const cambiarNota = (idMat: string, campo: 'n1' | 'n2' | 'n3', valor: string) => {
    setValores((prev) => ({
      ...prev,
      [idMat]: { ...(prev[idMat] || { n1: '', n2: '', n3: '' }), [campo]: valor },
    }));
  };

  const guardar = async (m: Matricula) => {
    setAviso('');
    setError('');
    const fila = valores[m.id_matricula] || { n1: '', n2: '', n3: '' };
    const n1 = parseFloat(fila.n1);
    const n2 = parseFloat(fila.n2);
    const n3 = parseFloat(fila.n3);
    if ([n1, n2, n3].some((n) => Number.isNaN(n) || n < 0 || n > 5)) {
      setError('Las tres notas deben estar entre 0.0 y 5.0.');
      return;
    }
    const existente = notas.find((n) => n.id_matricula === m.id_matricula && n.id_nota && !n.calculada);
    try {
      if (existente && existente.id_nota) {
        const res = await put<Nota>(`/notas/${encodeURIComponent(existente.id_nota)}`, {
          nota1: n1,
          nota2: n2,
          nota3: n3,
        });
        setAviso(`Nota actualizada (${m.cedula}): definitiva ${res.definitiva} · ${res.estado}`);
      } else {
        const res = await post<Nota>('/notas/', { id_matricula: m.id_matricula, nota1: n1, nota2: n2, nota3: n3 }, true);
        setAviso(`Nota guardada (${m.cedula}): definitiva ${res.definitiva} · ${res.estado}`);
      }
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la nota.');
    }
  };

  const borrarNota = async (m: Matricula) => {
    const notaActual = notas.find((n) => n.id_matricula === m.id_matricula);
    if (!notaActual || !notaActual.id_nota || notaActual.calculada) return;
    setAviso('');
    setError('');
    try {
      await del(`/notas/${encodeURIComponent(notaActual.id_nota)}`);
      setAviso(`Nota de ${m.cedula} eliminada; vuelve a mostrarse la calculada desde tareas.`);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo borrar la nota.');
    }
  };

  if (cargando) {
    return (
      <div className="stat-grid">
        {[...Array(2)].map((_, i) => <div key={i} className="stat-card skeleton" style={{ minHeight: 120 }} />)}
      </div>
    );
  }

  return (
    <>
      {error && <p className="login-error">{error}</p>}
      {aviso && (
        <p className="login-error" style={{ background: 'var(--teal-soft)', borderColor: 'var(--teal-border)', color: 'var(--teal)' }}>
          {aviso}
        </p>
      )}

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Materias asignadas</span>
          <span className="stat-value">{materias.length}</span>
          <span className="section-sub">Cursos bajo tu cargo</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Estudiantes en la materia</span>
          <span className="stat-value">{deLaMateria.length}</span>
          <span className="section-sub">Con matrícula registrada</span>
        </div>
      </div>

      <div className="filtros-row">
        <label className="registro-select">
          <span>Materia</span>
          <select
            value={idMateria}
            onChange={(e) => setIdMateria(e.target.value)}
            className="input-field"
            style={{ width: 260 }}
          >
            {materias.map((m) => (
              <option key={m.id_materia} value={m.id_materia}>
                {m.id_materia} · {m.nombre_curso}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Estudiante</th>
              <th>Periodo</th>
              <th>Nota 1</th>
              <th>Nota 2</th>
              <th>Nota 3</th>
              <th>Definitiva</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            {deLaMateria.map((m) => {
              const v = valores[m.id_matricula] || { n1: '', n2: '', n3: '' };
              const sug = sugerencias[m.cedula];
              const notaActual = notas.find((n) => n.id_matricula === m.id_matricula);
              return (
                <tr key={m.id_matricula}>
                  <td>
                    <span className="chip teal">{m.cedula}</span>
                    <span style={{ marginLeft: 8, fontWeight: 600 }}>{nombreEstudiante(m.cedula)}</span>
                  </td>
                  <td><span className="chip">{m.periodo}</span></td>
                  {(['n1', 'n2', 'n3'] as const).map((campo, idx) => {
                    const sugKey = (`nota${idx + 1}`) as 'nota1' | 'nota2' | 'nota3';
                    const sugVal = sug?.[sugKey];
                    return (
                      <td key={campo}>
                        <input
                          type="number"
                          min="0"
                          max="5"
                          step="0.1"
                          className="input-field"
                          style={{ width: 88, padding: '8px 10px' }}
                          value={v[campo]}
                          onChange={(e) => cambiarNota(m.id_matricula, campo, e.target.value)}
                          placeholder="0.0"
                        />
                        <div className="section-sub" style={{ fontSize: 11, marginTop: 4 }}>
                          Sug: {sugVal != null ? Number(sugVal).toFixed(2) : '—'}
                        </div>
                      </td>
                    );
                  })}
                  <td style={{ fontWeight: 700, color: (notaActual?.definitiva ?? 0) >= 3 ? 'var(--success)' : 'var(--text-2)' }}>
                    {notaActual?.definitiva != null ? Number(notaActual.definitiva).toFixed(2) : '—'}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <button className="btn-primary" style={{ padding: '8px 14px', fontSize: 12 }} onClick={() => guardar(m)}>
                        {notaActual && !notaActual.calculada ? 'Actualizar' : 'Guardar'}
                      </button>
                      {notaActual && !notaActual.calculada && notaActual.id_nota && (
                        <button
                          className="btn-quitar"
                          title="Borrar la nota manual"
                          aria-label={`Borrar nota de ${m.cedula}`}
                          onClick={() => borrarNota(m)}
                        >
                          ×
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {deLaMateria.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-3)' }}>
                  No hay estudiantes matriculados en esta materia.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
