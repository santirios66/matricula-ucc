import { useState, type FormEvent } from 'react';
import { post } from '../../api/client';

interface CuentasAdminProps {
  usuarioAdmin: string;
  claveAdmin: string;
}

export default function CuentasAdmin({ usuarioAdmin, claveAdmin }: CuentasAdminProps) {
  const [cedula, setCedula] = useState('');
  const [idProf, setIdProf] = useState('');
  const [objetivo, setObjetivo] = useState('');
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');

  const crearEstudiante = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setAviso('');
    try {
      const res = await post<{ usuario: string; clave_temporal: string }>(
        '/auth/crear-cuenta-estudiante',
        { id_estudiante: cedula.trim() },
        true,
      );
      setAviso(`Cuenta estudiante ${res.usuario} creada · clave temporal: ${res.clave_temporal}`);
      setCedula('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
    }
  };

  const crearProfesor = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setAviso('');
    try {
      const res = await post<{ usuario: string; clave_temporal: string }>(
        '/auth/crear-cuenta-profesor',
        { id_profesor: idProf.trim() },
        true,
      );
      setAviso(`Cuenta profesor ${res.usuario} creada · clave temporal: ${res.clave_temporal}`);
      setIdProf('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
    }
  };

  const restablecer = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setAviso('');
    try {
      const res = await post<{ usuario: string; clave_temporal: string }>('/auth/restablecer-clave', {
        usuario_admin: usuarioAdmin,
        clave_admin: claveAdmin,
        usuario_objetivo: objetivo.trim(),
      });
      setAviso(`Clave temporal de ${res.usuario}: ${res.clave_temporal}`);
      setObjetivo('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo restablecer la clave.');
    }
  };

  return (
    <>
      {error && <p className="login-error">{error}</p>}
      {aviso && (
        <p className="login-error" style={{ background: 'var(--teal-soft)', borderColor: 'var(--teal-border)', color: 'var(--teal)' }}>
          {aviso}
        </p>
      )}
      <div>
        <h2 className="section-title">Cuentas de usuario</h2>
        <p className="section-sub">Crea cuentas con clave temporal de un solo uso y restablece claves existentes.</p>
      </div>
      <div className="stat-grid">
        <form className="stat-card" onSubmit={crearEstudiante} style={{ gap: 12 }}>
          <span className="stat-label">Cuenta de estudiante</span>
          <input
            className="input-field"
            placeholder="Cédula registrada (ej. 1002)"
            value={cedula}
            onChange={(e) => setCedula(e.target.value)}
            required
          />
          <button type="submit" className="btn-primary">Crear cuenta estudiante</button>
        </form>
        <form className="stat-card" onSubmit={crearProfesor} style={{ gap: 12 }}>
          <span className="stat-label">Cuenta de profesor</span>
          <input
            className="input-field"
            placeholder="ID del profesor (ej. PR04)"
            value={idProf}
            onChange={(e) => setIdProf(e.target.value)}
            required
          />
          <button type="submit" className="btn-primary">Crear cuenta profesor</button>
        </form>
        <form className="stat-card" onSubmit={restablecer} style={{ gap: 12 }}>
          <span className="stat-label">Restablecer clave</span>
          <input
            className="input-field"
            placeholder="Usuario (ej. 1001 o PR01)"
            value={objetivo}
            onChange={(e) => setObjetivo(e.target.value)}
            required
          />
          <button type="submit" className="btn-ghost">Generar clave temporal</button>
        </form>
      </div>
    </>
  );
}
