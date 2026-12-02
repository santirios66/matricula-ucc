import { useEffect, useState, useCallback, type FormEvent } from 'react';
import { get, post, put, del, ApiError } from '../../api/client';
import type { Facultad, Programa, Profesor } from '../../api/types';
import BloqueHorario from '../../components/BloqueHorario';

export type ModuloKey = 'facultades' | 'programas' | 'materias' | 'profesores' | 'estudiantes' | 'periodos';

interface CampoDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'email' | 'select';
  catalogo?: 'facultades' | 'programas' | 'profesores';
  optional?: boolean;
}

const MODULOS: Record<ModuloKey, { title: string; singular: string; pk: string; fields: CampoDef[] }> = {
  facultades: {
    title: 'Facultades',
    singular: 'facultad',
    pk: 'id_facultad',
    fields: [
      { key: 'id_facultad', label: 'Código', type: 'text' },
      { key: 'nombre_facultad', label: 'Nombre', type: 'text' },
    ],
  },
  programas: {
    title: 'Programas',
    singular: 'programa',
    pk: 'id_programa',
    fields: [
      { key: 'id_programa', label: 'Código', type: 'text' },
      { key: 'nombre_programa', label: 'Programa', type: 'text' },
      { key: 'id_facultad', label: 'Facultad', type: 'select', catalogo: 'facultades' },
    ],
  },
  materias: {
    title: 'Materias',
    singular: 'materia',
    pk: 'id_materia',
    fields: [
      { key: 'id_materia', label: 'Código', type: 'text' },
      { key: 'nombre_curso', label: 'Curso', type: 'text' },
      { key: 'creditos', label: 'Créditos', type: 'number' },
      { key: 'cupos', label: 'Cupos', type: 'number' },
      { key: 'id_facultad', label: 'Facultad', type: 'select', catalogo: 'facultades' },
      { key: 'id_profesor', label: 'Profesor', type: 'select', catalogo: 'profesores' },
    ],
  },
  profesores: {
    title: 'Profesores',
    singular: 'profesor',
    pk: 'id_profesor',
    fields: [
      { key: 'id_profesor', label: 'ID Profesor', type: 'text' },
      { key: 'nombre', label: 'Nombres', type: 'text' },
      { key: 'apellidos', label: 'Apellidos', type: 'text' },
    ],
  },
  estudiantes: {
    title: 'Estudiantes',
    singular: 'estudiante',
    pk: 'id_estudiante',
    fields: [
      { key: 'id_estudiante', label: 'Cédula', type: 'text' },
      { key: 'nombre', label: 'Nombres', type: 'text' },
      { key: 'apellidos', label: 'Apellidos', type: 'text' },
      { key: 'correo', label: 'Correo', type: 'email' },
      { key: 'telefono', label: 'Teléfono', type: 'text', optional: true },
      { key: 'semestre', label: 'Semestre', type: 'number' },
      { key: 'id_programa', label: 'Programa', type: 'select', catalogo: 'programas' },
    ],
  },
  periodos: {
    title: 'Periodos',
    singular: 'periodo',
    pk: 'periodo',
    fields: [
      { key: 'periodo', label: 'Periodo (ej. 2026-2)', type: 'text' },
      { key: 'fecha_inicio', label: 'Fecha inicio', type: 'date' },
      { key: 'fecha_fin', label: 'Fecha fin', type: 'date' },
    ],
  },
};

// Catalogos relacionados que se muestran en la franja (como el portal original)
const RELACIONES: Record<ModuloKey, ModuloKey[]> = {
  facultades: ['programas', 'materias'],
  programas: ['facultades', 'materias'],
  materias: ['profesores', 'estudiantes'],
  profesores: ['materias', 'estudiantes'],
  estudiantes: ['programas', 'profesores'],
  periodos: ['materias', 'estudiantes'],
};

// Filas por pagina en los catalogos (paginacion en el cliente)
const POR_PAGINA = 20;

interface CatalogoAdminProps {
  modulo: ModuloKey;
  onAbrirPlan?: (idPrograma: string) => void;
}

export function CatalogoAdmin({ modulo, onAbrirPlan }: CatalogoAdminProps) {
  const cfg = MODULOS[modulo];
  const [filas, setFilas] = useState<Record<string, unknown>[]>([]);
  const [facultades, setFacultades] = useState<Facultad[]>([]);
  const [programas, setProgramas] = useState<Programa[]>([]);
  const [profesores, setProfesores] = useState<Profesor[]>([]);
  const [conteoRel, setConteoRel] = useState<Partial<Record<ModuloKey, number>>>({});
  const [busqueda, setBusqueda] = useState('');
  const [filtroFac, setFiltroFac] = useState('');
  const [abiertoForm, setAbiertoForm] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [pagina, setPagina] = useState(0);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [rows, facs, progs, profs, ...rels] = await Promise.all([
        get<Record<string, unknown>[]>(`/${modulo}/`),
        get<Facultad[]>('/facultades/'),
        get<Programa[]>('/programas/'),
        get<Profesor[]>('/profesores/'),
        ...RELACIONES[modulo].map((r) => get<unknown[]>(`/${r}/`).then(
          (lista) => lista.length,
          () => null,
        )),
      ]);
      setFilas(rows);
      setFacultades(facs);
      setProgramas(progs);
      setProfesores(profs);
      const conteo: Partial<Record<ModuloKey, number>> = {};
      RELACIONES[modulo].forEach((r, i) => {
        if (typeof rels[i] === 'number') conteo[r] = rels[i] as number;
      });
      setConteoRel(conteo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los registros.');
    } finally {
      setCargando(false);
    }
  }, [modulo]);

  useEffect(() => {
    setBusqueda('');
    setFiltroFac('');
    setAbiertoForm(false);
    setEditando(null);
    setForm({});
    setAviso('');
    cargar();
  }, [modulo, cargar]);

  const opcionesSelect = (cat?: 'facultades' | 'programas' | 'profesores') => {
    if (cat === 'facultades') return facultades.map((f) => ({ value: f.id_facultad, label: `${f.id_facultad} · ${f.nombre_facultad}` }));
    if (cat === 'programas') return programas.map((p) => ({ value: p.id_programa, label: `${p.id_programa} · ${p.nombre_programa}` }));
    if (cat === 'profesores') return profesores.map((p) => ({ value: p.id_profesor, label: `${p.id_profesor} · ${p.nombre} ${p.apellidos}` }));
    return [];
  };

  const abrirNuevo = () => {
    const inicial: Record<string, string> = {};
    cfg.fields.forEach((f) => {
      if (f.type === 'select' && f.catalogo) {
        inicial[f.key] = opcionesSelect(f.catalogo)[0]?.value || '';
      } else {
        inicial[f.key] = f.key === 'cupos' ? '20' : '';
      }
    });
    if (modulo === 'materias') {
      inicial.horario = '';
      inicial.dia = '';
      inicial.hora_inicio = '';
      inicial.hora_fin = '';
    }
    setForm(inicial);
    setEditando(null);
    setAbiertoForm(true);
  };

  const abrirEditar = (fila: Record<string, unknown>) => {
    const id = String(fila[cfg.pk] ?? '');
    const inicial: Record<string, string> = {};
    cfg.fields.forEach((f) => {
      inicial[f.key] = f.type === 'select' && !fila[f.key] ? opcionesSelect(f.catalogo)[0]?.value || '' : String(fila[f.key] ?? '');
    });
    if (modulo === 'materias') {
      inicial.horario = String(fila.horario ?? '');
      inicial.dia = String(fila.dia ?? '');
      inicial.hora_inicio = String(fila.hora_inicio ?? '').slice(0, 5);
      inicial.hora_fin = String(fila.hora_fin ?? '').slice(0, 5);
    }
    setForm(inicial);
    setEditando(id);
    setAbiertoForm(true);
    setAviso('');
    setError('');
  };

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setAviso('');
    const body: Record<string, unknown> = {};
    cfg.fields.forEach((f) => {
      const raw = (form[f.key] ?? '').trim();
      if (f.type === 'number') body[f.key] = Number(raw);
      else if (f.optional && !raw) body[f.key] = null;
      else body[f.key] = raw;
    });
    if (modulo === 'materias') {
      const dia = (form.dia ?? '').trim();
      const hi = (form.hora_inicio ?? '').trim();
      const hf = (form.hora_fin ?? '').trim();
      const algo = dia || hi || hf;
      if (algo && !(dia && hi && hf)) {
        setError('Completa el día, la hora de inicio y la de fin, o deja el horario vacío.');
        return;
      }
      if (dia && hi && hf && hf <= hi) {
        setError('La hora de fin debe ser mayor que la hora de inicio.');
        return;
      }
      body.horario = (form.horario ?? '').trim() || null;
      body.dia = dia || null;
      body.hora_inicio = hi || null;
      body.hora_fin = hf || null;
    }
    setGuardando(true);
    try {
      if (editando) {
        await put(`/${modulo}/${encodeURIComponent(editando)}`, body);
        setAviso(`${cfg.singular} ${editando} actualizado correctamente.`);
      } else {
        await post(`/${modulo}/`, body, true);
        setAviso(`${cfg.singular} registrado correctamente.`);
      }
      setAbiertoForm(false);
      setEditando(null);
      await cargar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo guardar el registro.');
    } finally {
      setGuardando(false);
    }
  };

  const eliminarMateria = async (id: string) => {
    setError('');
    setAviso('');
    try {
      await del(`/materias/${encodeURIComponent(id)}`);
      setAviso(`Materia ${id} eliminada.`);
      await cargar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo eliminar la materia.');
    }
  };

  // Exporta la seleccion VISIBLE (respeta busqueda y filtro) a CSV con BOM:
  // se abre directo en Excel con los acentos intactos
  const exportarCSV = () => {
    const columnas = cfg.fields.map((f) => f.label);
    if (modulo === 'materias') columnas.push('Horario');
    const filasCSV = [
      columnas,
      ...filtradas.map((r) => {
        const fila = cfg.fields.map((f) => String(r[f.key] ?? ''));
        if (modulo === 'materias') fila.push(textoHorario(r));
        return fila;
      }),
    ];
    const csv = '\uFEFF' + filasCSV
      .map((fila) => fila.map((c) => `"${c.replace(/"/g, '""')}"`).join(';'))
      .join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `catalogo-${modulo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setAviso(`Catálogo exportado: ${filtradas.length} registros (respetando la búsqueda y el filtro).`);
  };

  const conFacultad = modulo === 'programas' || modulo === 'materias';
  const q = busqueda.toLocaleLowerCase('es');
  const filtradas = filas.filter((r) => {
    const coincide = cfg.fields.some((f) => String(r[f.key] ?? '').toLocaleLowerCase('es').includes(q));
    const facOk = !conFacultad || !filtroFac || String(r.id_facultad || '') === filtroFac;
    return coincide && facOk;
  });

  // Paginacion en el cliente: la tabla no crece sin limite con muchos registros
  useEffect(() => { setPagina(0); }, [busqueda, filtroFac, modulo]);
  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginadas = filtradas.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA);

  const nombreFacultad = (id: string) => facultades.find((f) => f.id_facultad === id)?.nombre_facultad || id;
  const nombreProfesor = (id: string) => {
    const p = profesores.find((x) => x.id_profesor === id);
    return p ? `${p.nombre} ${p.apellidos}` : id;
  };

  const textoHorario = (r: Record<string, unknown>): string => {
    const dia = String(r.dia ?? '');
    const hi = String(r.hora_inicio ?? '').slice(0, 5);
    const hf = String(r.hora_fin ?? '').slice(0, 5);
    if (dia && hi && hf) return `${dia} ${hi}–${hf}`;
    if (r.horario) return String(r.horario);
    return '—';
  };

  if (cargando) {
    return <div className="stat-card skeleton" style={{ minHeight: 180 }} />;
  }

  return (
    <>
      {error && <p className="login-error">{error}</p>}
      {aviso && (
        <p className="login-error" style={{ background: 'var(--teal-soft)', borderColor: 'var(--teal-border)', color: 'var(--teal)' }}>
          {aviso}
        </p>
      )}

      <div className="franja-indicadores">
        <span className="indicador-chip">{cfg.title} <b>{filas.length}</b></span>
        {RELACIONES[modulo].map((r) => (
          <span key={r} className="indicador-chip">
            {MODULOS[r].title} <b>{conteoRel[r] ?? '—'}</b>
          </span>
        ))}
      </div>

      <div className="registro-header">
        <div>
          <h2 className="section-title">Directorio de {cfg.title.toLowerCase()}</h2>
          <p className="section-sub">{filtradas.length} de {filas.length} registros</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn-ghost" onClick={exportarCSV} title="Exporta la selección visible">
            ⇩ Exportar CSV
          </button>
          <button
            className="btn-primary"
            onClick={() => {
              if (abiertoForm) {
                setAbiertoForm(false);
                setEditando(null);
              } else {
                abrirNuevo();
              }
            }}
          >
            {abiertoForm && editando ? 'Cancelar edición' : abiertoForm ? 'Cancelar' : `+ Registrar ${cfg.singular}`}
          </button>
        </div>
      </div>

      {abiertoForm && (
        <form className="stat-card" onSubmit={guardar} style={{ gap: 14 }}>
          <h3 className="section-title" style={{ fontSize: 16 }}>
            {editando ? `Editar ${cfg.singular} ${editando}` : `Nuevo ${cfg.singular}`}
          </h3>
          <div className="form-grid">
            {cfg.fields.map((f) => (
              <div key={f.key} className="input-group">
                <label className="input-label">{f.label}{f.optional ? '' : ' *'}</label>
                {f.type === 'select' ? (
                  <select
                    className="input-field"
                    value={form[f.key] ?? ''}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    required={!f.optional}
                  >
                    {opcionesSelect(f.catalogo).map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={f.type}
                    className="input-field"
                    value={form[f.key] ?? ''}
                    onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                    required={!f.optional}
                    readOnly={!!editando && f.key === cfg.pk}
                  />
                )}
              </div>
            ))}
          </div>

          {modulo === 'materias' && (
            <>
              <div className="input-group">
                <label className="input-label">Horario en texto (opcional)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Ej. Martes y jueves 10:00-12:00"
                  value={form.horario ?? ''}
                  onChange={(e) => setForm({ ...form, horario: e.target.value })}
                />
              </div>
              <BloqueHorario
                valor={{
                  dia: form.dia ?? '',
                  hora_inicio: form.hora_inicio ?? '',
                  hora_fin: form.hora_fin ?? '',
                }}
                onChange={(nuevo) => setForm({
                  ...form,
                  dia: nuevo.dia,
                  hora_inicio: nuevo.hora_inicio,
                  hora_fin: nuevo.hora_fin,
                })}
              />
            </>
          )}

          <div>
            <button type="submit" className="btn-primary" disabled={guardando}>
              {guardando ? 'Guardando…' : editando ? 'Guardar cambios' : `Guardar ${cfg.singular}`}
            </button>
          </div>
        </form>
      )}

      <div className="filtros-row">
        <input
          type="search"
          className="input-field"
          style={{ maxWidth: 320 }}
          placeholder={`Buscar en ${cfg.title.toLowerCase()}…`}
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
        />
        {conFacultad && (
          <label className="registro-select">
            <span>Facultad</span>
            <select value={filtroFac} onChange={(e) => setFiltroFac(e.target.value)} className="input-field" style={{ width: 220 }}>
              <option value="">Todas</option>
              {facultades.map((f) => <option key={f.id_facultad} value={f.id_facultad}>{f.id_facultad} · {f.nombre_facultad}</option>)}
            </select>
          </label>
        )}
      </div>

      {modulo === 'programas' ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Programa</th>
                <th style={{ width: 150 }}>Plan de estudios</th>
              </tr>
            </thead>
            {[...new Set(paginadas.map((r) => String(r.id_facultad || '')))].map((fac) => {
              const grupo = paginadas.filter((r) => String(r.id_facultad || '') === fac);
              return (
                <tbody key={fac || 'sin-facultad'}>
                  <tr className="grupo-fila">
                    <th colSpan={3}>
                      {fac ? `${nombreFacultad(fac)} · ${fac}` : 'Sin facultad'}
                      <span className="chip" style={{ marginLeft: 10 }}>{grupo.length}</span>
                    </th>
                  </tr>
                  {grupo.map((r) => (
                    <tr key={String(r.id_programa)}>
                      <td><span className="chip teal">{String(r.id_programa)}</span></td>
                      <td>{String(r.nombre_programa)}</td>
                      <td>
                        <button className="btn-ghost" onClick={() => onAbrirPlan?.(String(r.id_programa))}>
                          Ver plan
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              );
            })}
            {filtradas.length === 0 && (
              <tbody>
                <tr>
                  <td colSpan={3} style={{ textAlign: 'center', padding: 32, color: 'var(--text-3)' }}>
                    Sin registros en esta selección.
                  </td>
                </tr>
              </tbody>
            )}
          </table>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {cfg.fields.map((f) => <th key={f.key}>{f.label}</th>)}
                {modulo === 'materias' && <th>Horario</th>}
                {modulo === 'materias' && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {paginadas.map((r) => {
                const id = String(r[cfg.pk] ?? '');
                return (
                  <tr key={id}>
                    {cfg.fields.map((f, idx) => (
                      <td key={f.key}>
                        {idx === 0
                          ? <span className="chip teal">{String(r[f.key] ?? '')}</span>
                          : f.key === 'id_facultad'
                            ? `${String(r[f.key] ?? '')} · ${nombreFacultad(String(r[f.key] ?? ''))}`
                            : f.key === 'id_profesor'
                              ? `${String(r[f.key] ?? '')} · ${nombreProfesor(String(r[f.key] ?? ''))}`
                              : String(r[f.key] ?? '—')}
                      </td>
                    ))}
                    {modulo === 'materias' && <td><span className="chip">{textoHorario(r)}</span></td>}
                    {modulo === 'materias' && (
                      <td>
                        <button className="btn-ghost" style={{ marginRight: 8 }} onClick={() => abrirEditar(r)}>Editar</button>
                        <button className="btn-quitar" title="Eliminar materia" onClick={() => eliminarMateria(id)}>×</button>
                      </td>
                    )}
                  </tr>
                );
              })}
              {filtradas.length === 0 && (
                <tr>
                  <td colSpan={cfg.fields.length + (modulo === 'materias' ? 2 : 0)} style={{ textAlign: 'center', padding: 32, color: 'var(--text-3)' }}>
                    Sin registros en esta selección.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {filtradas.length > POR_PAGINA && (
        <div className="paginacion">
          <button className="btn-ghost" disabled={pagina === 0} onClick={() => setPagina((p) => Math.max(0, p - 1))}>
            ‹ Anterior
          </button>
          <span className="section-sub">Página {pagina + 1} de {totalPaginas} · {filtradas.length} registros</span>
          <button
            className="btn-ghost"
            disabled={pagina + 1 >= totalPaginas}
            onClick={() => setPagina((p) => Math.min(totalPaginas - 1, p + 1))}
          >
            Siguiente ›
          </button>
        </div>
      )}
    </>
  );
}
