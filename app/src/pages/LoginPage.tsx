import { useEffect, useState, type FormEvent } from 'react';
import {
  mensagemErroLogin,
  registrarFalhaLogin,
  segundosRestantesBloqueio,
  type EstadoTentativasLogin,
} from '../services/segurancaLogic';
import { Lock, ArrowRight } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';

interface LoginPageProps {
  onEnterDemo: () => void;
  onAuthSuccess: () => void;
}

export function LoginPage({ onEnterDemo, onAuthSuccess }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // §83: trava progressiva local (complementa rate limit do Supabase).
  const [tentativas, setTentativas] = useState<EstadoTentativasLogin>(() => {
    try {
      const bruto = localStorage.getItem('login-tentativas');
      if (bruto) return JSON.parse(bruto) as EstadoTentativasLogin;
    } catch { /* ignora */ }
    return { falhas: 0, bloqueadoAte: 0 };
  });
  const [agora, setAgora] = useState(Date.now());
  const esperaSeg = segundosRestantesBloqueio(tentativas, agora);
  useEffect(() => {
    if (esperaSeg <= 0) return;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [esperaSeg > 0]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || !supabase) return;
    if (esperaSeg > 0) {
      setError(`Muitas tentativas. Aguarde ${esperaSeg}s para tentar de novo.`);
      return;
    }

    setError(null);
    if (!email.trim() || !password) {
      setError('Informe o e-mail e a senha da conta da RT.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        const novo = registrarFalhaLogin(tentativas, Date.now());
        setTentativas(novo);
        try { localStorage.setItem('login-tentativas', JSON.stringify(novo)); } catch { /* ignora */ }
        setAgora(Date.now());
        setError(mensagemErroLogin(authError.message));
        return;
      }
      try { localStorage.removeItem('login-tentativas'); } catch { /* ignora */ }

      onAuthSuccess();
    } catch (err) {
      setError(mensagemErroLogin(err instanceof Error ? err.message : ''));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F1] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md bg-[#FAF7F1] border border-[#CDA08C] rounded-lg shadow-sm overflow-hidden">
        {/* Top Verde Floresta hairline accent band */}
        <div className="h-1.5 bg-[#1B3A2E]" />

        <div className="p-7 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <img
              src="/lockup.png"
              alt="Marcielly Borba Gazola — Médica Veterinária"
              className="w-44 h-auto object-contain"
            />
            <h1 className="mt-5 text-2xl font-semibold text-[#1B3A2E]">
              Por Trás do Alimento
            </h1>
            <p className="mt-1 text-sm text-[#8C7B6E]">
              Gestão de consultoria de alimentos e Responsabilidade Técnica
            </p>
          </div>

          <div className="my-6 border-t border-[#E8D5CC]" />

          {isSupabaseConfigured ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-md bg-[#F7E8E6] border border-[#D8B4B0] text-xs leading-relaxed text-[#8F2D2D]"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  E-mail da RT
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu-email@exemplo.com"
                  className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]/70"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-[#1B3A2E] mb-1"
                >
                  Senha
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2 text-sm rounded-md bg-[#FAF7F1] border border-[#CDA08C] text-[#1A1A18]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || esperaSeg > 0}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1B3A2E] text-[#FAF7F1] hover:bg-[#2F5240] transition-colors disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                <span>{submitting ? 'Entrando...' : esperaSeg > 0 ? `Aguarde ${esperaSeg}s` : 'Entrar no sistema'}</span>
              </button>

              <p className="text-xs text-center text-[#8C7B6E]">
                Acesso exclusivo da Responsável Técnica. Cadastro público desativado.
              </p>
            </form>
          ) : (
            <div className="p-4 rounded-md bg-[#EFE4D6]/60 border border-[#CDA08C] text-sm text-[#4A433D] space-y-2">
              <p className="font-medium text-[#1B3A2E]">
                Variáveis do Supabase não configuradas
              </p>
              <p className="text-xs leading-relaxed text-[#6E5E52]">
                Defina <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> para
                conectar ao banco de dados, ou utilize o modo demonstração abaixo para explorar o
                sistema.
              </p>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-[#E8D5CC] text-center">
            <button
              type="button"
              onClick={onEnterDemo}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm rounded-md border border-[#B07A63] text-[#1B3A2E] hover:bg-[#EFE4D6] transition-colors"
            >
              <span>Abrir em modo demonstração</span>
              <ArrowRight className="w-4 h-4 text-[#B07A63]" />
            </button>
            <p className="mt-2 text-xs text-[#8C7B6E]">
              Permite testar clientes, 9 pastas de anexos, leitor de PDF, vencimentos e backup sem
              alterar o banco real.
            </p>
          </div>
        </div>
      </div>

      <p className="mt-6 text-xs text-[#8C7B6E] text-center">
        Marcielly Borba Gazola · CRMV-RS 25.629 · Frederico Westphalen/RS
      </p>
    </div>
  );
}
