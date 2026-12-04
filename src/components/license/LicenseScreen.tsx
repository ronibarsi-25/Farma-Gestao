import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  AlertTriangle, Check, Copy, FlaskConical, KeyRound, Loader2,
  Monitor, ShieldCheck, WifiOff,
} from 'lucide-react';

const LICENSE_API_URL =
  import.meta.env.VITE_LICENSE_API_URL || 'https://www.rdinformaticabh.online/api/validar';

export const LICENSE_KEY_STORAGE = 'app_license_key';
export const LICENSE_EXPIRES_STORAGE = 'app_license_expires';
const DEVICE_ID_STORAGE = 'device_id';

interface ElectronAPI {
  getMachineId?: () => string;
  getServerInfo?: () => { ip: string; port: number; url: string };
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

function getDeviceId(): string {
  if (window.electronAPI?.getMachineId) {
    try {
      const machineId = window.electronAPI.getMachineId();
      if (machineId) return machineId;
    } catch {
      // segue para o identificador local
    }
  }

  try {
    let id = localStorage.getItem(DEVICE_ID_STORAGE);
    if (!id) {
      const uuid =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      id = `WEB-${uuid.toUpperCase()}`;
      localStorage.setItem(DEVICE_ID_STORAGE, id);
    }
    return id;
  } catch {
    return 'WEB-DESCONHECIDO';
  }
}

function formatSerial(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
  return (clean.match(/.{1,4}/g) ?? []).join('-');
}

function parseExpiry(data: Record<string, unknown>): string {
  const raw =
    data.expira_em ?? data.expires_at ?? data.expiracao ?? data.validade ??
    data.data_expiracao ?? data.expiration;
  const parsed = raw ? new Date(String(raw)) : null;
  if (parsed && !Number.isNaN(parsed.getTime())) return parsed.toISOString();
  // Licença anual: fallback de 12 meses a partir da ativação
  return new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
}

interface LicenseScreenProps {
  onActivated: () => void;
}

export default function LicenseScreen({ onActivated }: LicenseScreenProps) {
  const [serial, setSerial] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const deviceId = useMemo(() => getDeviceId(), []);

  const expiredMessage = useMemo(() => {
    try {
      const raw = localStorage.getItem(LICENSE_EXPIRES_STORAGE);
      if (!raw) return null;
      const date = new Date(raw);
      if (Number.isNaN(date.getTime()) || date.getTime() > Date.now()) return null;
      return `Sua licença expirou em ${date.toLocaleDateString('pt-BR')}. Ative uma nova chave para continuar.`;
    } catch {
      return null;
    }
  }, []);

  const handleCopyDeviceId = async () => {
    try {
      await navigator.clipboard.writeText(deviceId);
      setCopied(true);
      toast.success('ID do dispositivo copiado!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Não foi possível copiar. Selecione o ID manualmente.');
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanSerial = serial.trim().toUpperCase();
    if (cleanSerial.replace(/-/g, '').length !== 16) {
      setError('Informe a chave serial completa no formato FARM-XXXX-XXXX-XXXX.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(LICENSE_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serial: cleanSerial, hwid: deviceId }),
      });

      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;

      if (!response.ok) {
        setError(
          String(data.mensagem ?? data.message ?? 'Não foi possível validar a licença. Tente novamente.'),
        );
        return;
      }

      if (data.valido !== true) {
        setError(
          String(
            data.mensagem ?? data.message ??
            'Chave serial inválida ou já vinculada a outro dispositivo.',
          ),
        );
        return;
      }

      const expires = parseExpiry(data);
      localStorage.setItem(LICENSE_KEY_STORAGE, cleanSerial);
      localStorage.setItem(LICENSE_EXPIRES_STORAGE, expires);
      toast.success('Licença ativada com sucesso!');
      onActivated();
    } catch (err) {
      setError(
        err instanceof TypeError
          ? 'Falha de conexão com o servidor de licenças. Verifique sua internet e tente novamente.'
          : err instanceof Error && err.message
            ? err.message
            : 'Erro inesperado ao validar a licença. Tente novamente.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-sidebar p-4">
      {/* Brilhos decorativos */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-secondary/20 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="overflow-hidden rounded-2xl border border-sidebar-border bg-card shadow-2xl">
          {/* Cabeçalho */}
          <div className="bg-gradient-primary px-6 py-7 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-foreground/15 ring-1 ring-primary-foreground/25 backdrop-blur">
              <FlaskConical className="h-7 w-7 text-primary-foreground" />
            </div>
            <h1 className="text-balance text-xl font-bold text-primary-foreground">
              Ativação do Sistema - FarmaGestão
            </h1>
            <p className="mt-1 text-pretty text-sm text-primary-foreground/80">
              Gestão farmacêutica completa com licença anual
            </p>
          </div>

          {/* Formulário */}
          <form onSubmit={handleActivate} className="space-y-5 px-6 py-6">
            {expiredMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="text-pretty">{expiredMessage}</span>
              </div>
            )}

            {/* ID do dispositivo */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                ID do dispositivo (HWID)
              </Label>
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2">
                <Monitor className="h-4 w-4 shrink-0 text-muted-foreground" />
                <code className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
                  {deviceId}
                </code>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={handleCopyDeviceId}
                  title="Copiar ID do dispositivo"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-success" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
              <p className="text-pretty text-xs text-muted-foreground">
                Envie este ID junto com a chave ao suporte para vincular a licença ao equipamento.
              </p>
            </div>

            {/* Chave serial */}
            <div className="space-y-1.5">
              <Label htmlFor="license-serial">Chave serial</Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="license-serial"
                  value={serial}
                  onChange={(e) => setSerial(formatSerial(e.target.value))}
                  placeholder="FARM-XXXX-XXXX-XXXX"
                  className="pl-9 font-mono uppercase tracking-wider"
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                  aria-invalid={!!error}
                />
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="text-pretty">{error}</span>
              </div>
            )}

            <Button type="submit" className="w-full gap-2" disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              {loading ? 'Validando licença...' : 'Ativar Licença'}
            </Button>

            <div className="flex items-start justify-center gap-1.5 text-xs text-muted-foreground">
              <WifiOff className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span className="text-pretty">
                Após ativada, a licença funciona offline até a data de expiração.
              </span>
            </div>
          </form>
        </div>

        <p className="mt-4 text-center text-xs text-sidebar-foreground/60">
          FarmaGestão © {new Date().getFullYear()} • Licenciamento anual
        </p>
      </div>
    </div>
  );
}
