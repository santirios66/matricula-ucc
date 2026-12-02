import { useEffect, useState } from 'react';
import { get, getAuth, downloadArchivo } from '../../api/client';
import type { Matricula, Estudiante } from '../../api/types';

interface ReportesProfesorProps {
  idProfesor: string;
}

export default function ReportesProfesor({ idProfesor }: ReportesProfesorProps) {
  const [matriculas, setMatriculas] = useState<Matricula[]>([]);
  const [estudiantes, setEstudiantes] = useState<Estudiante[]>([]);
  const [cedula, setCedula] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getAuth<Matricula[]>('/matriculas/'), get<Estudiante[]>('/estudiantes/')])
      .then(([mats, ests]) => {
        setMatriculas(mats);
        setEstudiantes(ests);
        const unicas = [...new Set(mats.map((m) => m.cedula))];
        if (unicas.length) setCedula(unicas[0]);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Error cargando estudiantes.'));
  }, [idProfesor]);

  const cedulasUnicas = [...new Set(matriculas.map((m) => m.cedula))];
  const nombreDe = (c: string) => {
    const e = estudiantes.find((x) => x.id_estudiante === c);
    return e ? `${e.nombre} ${e.apellidos}` : c;
  };

  const descargar = async (tipo: 'matricula' | 'notas') => {
    if (!cedula) return;
    setError('');
    try {
      const ruta = tipo === 'matricula' ? `/pdf/matricula/${cedula}` : `/pdf/notas/${cedula}`;
      const archivo = tipo === 'matricula' ? `Recibo_Matricula_${cedula}.pdf` : `Reporte_Notas_${cedula}.pdf`;
      await downloadArchivo(ruta, archivo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo descargar el PDF.');
    }
  };

  return (
    <>
      {error && <p className="login-error">{error}</p>}
      <div>
        <h2 className="section-title">Reportes de tus estudiantes</h2>
        <p className="section-sub">Descarga el boletín de notas o el recibo de matrícula de los estudiantes inscritos en tus materias.</p>
      </div>
      <div className="stat-card" style={{ gap: 16, maxWidth: 520 }}>
        <div className="input-group">
          <label className="input-label">Estudiante</label>
          <select className="input-field" value={cedula} onChange={(e) => setCedula(e.target.value)}>
            {cedulasUnicas.map((c) => <option key={c} value={c}>{c} · {nombreDe(c)}</option>)}
            {cedulasUnicas.length === 0 && <option value="">Sin estudiantes matriculados</option>}
          </select>
        </div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn-primary" disabled={!cedula} onClick={() => descargar('notas')}>
            ⇩ Boletín de notas (PDF)
          </button>
          <button className="btn-ghost" disabled={!cedula} onClick={() => descargar('matricula')}>
            ⇩ Recibo de matrícula (PDF)
          </button>
        </div>
      </div>
    </>
  );
}
