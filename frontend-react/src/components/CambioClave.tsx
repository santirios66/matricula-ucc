import { useState, type FormEvent } from 'react';
import { post, ApiError } from '../api/client';

interface CambioClaveProps {
  usuario: string;
  claveActual: string;
  onCompletar: (claveNueva: string) => Promise<void>;
  onCancelar: () => void;
}

export default function CambioClave({ usuario, claveActual, onCompletar, onCancelar }: CambioClaveProps) {
  const [nueva, setNueva] = useState('');
  const [confirma, setConfirma] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (nueva.length < 8) {
      setError('La clave nueva debe tener al menos 8 caracteres.');
      return;
    }
    if (nueva !== confirma) {
      setError('Las dos claves no coinciden.');
      return;
    }
    if (nueva === claveActual) {
      setError('La clave nueva debe ser distinta de la actual.');
      return;
    }
    setGuardando(true);
    try {
      await post<{ mensaje: string }>('/auth/cambiar-clave', {
        usuario,
        clave_actual: claveActual,
        clave_nueva: nueva,
      });
      await onCompletar(nueva);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cambiar la clave.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo">U</div>
          <div>
            <div className="login-title">Campus UCC</div>
            <div className="login-sub">Cambio de clave obligatorio</div>
          </div>
        </div>

        <p className="section-sub">
          La cuenta <b style={{ color: 'var(--text)' }}>{usuario}</b> usa una clave temporal.
          Elige una clave nueva para continuar; la sesión se inicia sola al guardarla.
        </p>

        <form className="login-form" onSubmit={submit}>
          <div className="input-group">
            <label className="input-label" htmlFor="clave-nueva">Clave nueva (mínimo 8 caracteres)</label>
            <input
              id="clave-nueva"
              className="input-field"
              type={verClave ? 'text' : 'password'}
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              minLength={8}
              required
              autoComplete="new-password"
            />
          </div>

          <div className="input-group">
            <label className="input-label" htmlFor="clave-confirma">Confirmar clave nueva</label>
            <input
              id="clave-confirma"
              className="input-field"
              type={verClave ? 'text' : 'password'}
              value={confirma}
              onChange={(e) => setConfirma(e.target.value)}
              required
              autoComplete="new-password"
              style={{ paddingRight: 56 }}
            />
            <button
              type="button"
              className="btn-ver-clave"
              onClick={() => setVerClave((v) => !v)}
              aria-pressed={verClave}
              aria-label={verClave ? 'Ocultar clave' : 'Ver clave'}
              title={verClave ? 'Ocultar clave' : 'Ver clave'}
            >
              {verClave ? '🙈' : '👁'}
            </button>
          </div>

          {error && <p className="login-error">{error}</p>}

          <button type="submit" className="btn-primary" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar y entrar'}
          </button>
        </form>

        <button className="btn-ghost" onClick={onCancelar}>Volver al login</button>
      </div>
    </div>
  );
}
