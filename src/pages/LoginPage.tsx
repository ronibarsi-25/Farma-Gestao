import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
  FlaskConical, Lock, User, KeyRound, ShieldCheck, ArrowLeft,
  CheckCircle2, Eye, EyeOff, AlertTriangle, RefreshCw,
} from 'lucide-react';

type RecoveryStep = 'identify' | 'verify' | 'reset' | 'done';

export default function LoginPage() {
  const { signInWithUsername, signUpWithUsername } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [agreed, setAgreed] = useState(false);

  // Login form state
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');

  // Register form state
  const [regUser, setRegUser] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regPass2, setRegPass2] = useState('');

  // ── Recuperação de senha ──
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [step, setStep] = useState<RecoveryStep>('identify');
  const [recLoading, setRecLoading] = useState(false);
  const [recUsername, setRecUsername] = useState('');
  const [recFullName, setRecFullName] = useState('');
  const [recPhone, setRecPhone] = useState('');
  const [recPassword, setRecPassword] = useState('');
  const [recPassword2, setRecPassword2] = useState('');
  const [recToken, setRecToken] = useState('');
  const [recHint, setRecHint] = useState<string | null>(null);
  const [recNeedsPhone, setRecNeedsPhone] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const resetRecovery = () => {
    setStep('identify');
    setRecUsername('');
    setRecFullName('');
    setRecPhone('');
    setRecPassword('');
    setRecPassword2('');
    setRecToken('');
    setRecHint(null);
    setRecNeedsPhone(false);
    setShowPass(false);
  };

  const openRecovery = () => {
    resetRecovery();
    setRecoveryOpen(true);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginUser || !loginPass) { toast.error('Preencha todos os campos'); return; }
    setLoading(true);
    const { error } = await signInWithUsername(loginUser, loginPass);
    setLoading(false);
    if (error) { toast.error('Usuário ou senha inválidos'); return; }
    toast.success('Login realizado com sucesso!');
    navigate('/dashboard');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUser || !regPass || !regPass2) { toast.error('Preencha todos os campos'); return; }
    if (!/^[a-zA-Z0-9_]+$/.test(regUser)) { toast.error('Usuário: apenas letras, números e _'); return; }
    if (regPass !== regPass2) { toast.error('As senhas não coincidem'); return; }
    if (regPass.length < 6) { toast.error('Senha deve ter no mínimo 6 caracteres'); return; }
    if (!agreed) { toast.error('Aceite os Termos de Uso para continuar'); return; }
    setLoading(true);
    const { error } = await signUpWithUsername(regUser, regPass);
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Conta criada! Faça login para continuar.');
  };

  // ── Etapa 1: identificar a conta ──
  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recUsername.trim()) { toast.error('Informe o nome de usuário'); return; }
    setRecLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('recover-password', {
        body: { action: 'lookup', username: recUsername.trim() },
      });
      if (error || data?.error) {
        toast.error(data?.error || 'Não foi possível localizar a conta');
        return;
      }
      setRecHint(data.phone_hint ?? null);
      setRecNeedsPhone(!!data.has_phone);
      setStep('verify');
    } catch {
      toast.error('Falha de conexão com o servidor. Tente novamente.');
    } finally {
      setRecLoading(false);
    }
  };

  // ── Etapa 2: confirmar identidade ──
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recFullName.trim()) { toast.error('Informe o nome completo cadastrado'); return; }
    if (recNeedsPhone && !recPhone.trim()) { toast.error('Informe o telefone cadastrado'); return; }
    setRecLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('recover-password', {
        body: {
          action: 'verify',
          username: recUsername.trim(),
          full_name: recFullName.trim(),
          phone: recPhone.trim(),
        },
      });
      if (error || data?.error) {
        toast.error(data?.error || 'Dados não conferem com o cadastro');
        return;
      }
      setRecToken(data.token);
      setStep('reset');
    } catch {
      toast.error('Falha de conexão com o servidor. Tente novamente.');
    } finally {
      setRecLoading(false);
    }
  };

  // ── Etapa 3: definir nova senha ──
  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (recPassword.length < 6) { toast.error('A senha deve ter no mínimo 6 caracteres'); return; }
    if (recPassword !== recPassword2) { toast.error('As senhas não coincidem'); return; }
    setRecLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('recover-password', {
        body: { action: 'reset', token: recToken, newPassword: recPassword },
      });
      if (error || data?.error) {
        toast.error(data?.error || 'Não foi possível redefinir a senha');
        return;
      }
      setStep('done');
      setLoginUser(recUsername.trim());
      setLoginPass('');
    } catch {
      toast.error('Falha de conexão com o servidor. Tente novamente.');
    } finally {
      setRecLoading(false);
    }
  };

  const stepIndex = { identify: 1, verify: 2, reset: 3, done: 4 }[step];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mb-4 shadow-md">
            <FlaskConical className="w-9 h-9 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">FarmaGestão</h1>
          <p className="text-muted-foreground text-sm mt-1">Sistema de Gestão de Farmácia</p>
        </div>

        <Card className="shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="text-center text-lg">Acesso ao Sistema</CardTitle>
            <CardDescription className="text-center text-sm">
              Entre com suas credenciais ou crie uma conta
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">Entrar</TabsTrigger>
                <TabsTrigger value="register">Cadastrar</TabsTrigger>
              </TabsList>

              {/* LOGIN */}
              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-user">Usuário</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="login-user"
                        placeholder="seu_usuario"
                        className="pl-9"
                        value={loginUser}
                        onChange={e => setLoginUser(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="login-pass">Senha</Label>
                      <Button variant="link" className="h-auto p-0 text-xs text-primary" type="button" onClick={openRecovery}>
                        Esqueci a senha
                      </Button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="login-pass"
                        type="password"
                        placeholder="••••••••"
                        className="pl-9"
                        value={loginPass}
                        onChange={e => setLoginPass(e.target.value)}
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? 'Entrando...' : 'Entrar'}
                  </Button>
                </form>
              </TabsContent>

              {/* REGISTER */}
              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-user">Usuário</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="reg-user"
                        placeholder="seu_usuario"
                        className="pl-9"
                        value={regUser}
                        onChange={e => setRegUser(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-pass">Senha</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="reg-pass"
                        type="password"
                        placeholder="••••••••"
                        className="pl-9"
                        value={regPass}
                        onChange={e => setRegPass(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-pass2">Confirmar Senha</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="reg-pass2"
                        type="password"
                        placeholder="••••••••"
                        className="pl-9"
                        value={regPass2}
                        onChange={e => setRegPass2(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Checkbox
                      id="agreed"
                      checked={agreed}
                      onCheckedChange={v => setAgreed(!!v)}
                      className="mt-0.5"
                    />
                    <Label htmlFor="agreed" className="text-sm font-normal leading-snug cursor-pointer">
                      Concordo com os{' '}
                      <span className="text-primary underline">Termos de Uso</span>
                      {' '}e a{' '}
                      <span className="text-primary underline">Política de Privacidade</span>
                      . Este sistema armazena dados de saúde conforme a LGPD.
                    </Label>
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? 'Cadastrando...' : 'Criar Conta'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-6">
          © 2026 FarmaGestão · Todos os direitos reservados
        </p>
      </div>

      {/* ── Recuperação de senha ── */}
      <Dialog open={recoveryOpen} onOpenChange={o => { setRecoveryOpen(o); if (!o) resetRecovery(); }}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-primary" />
              Recuperar Senha
            </DialogTitle>
            <DialogDescription>
              {step === 'identify' && 'Informe seu usuário para localizar a conta.'}
              {step === 'verify' && 'Confirme seus dados cadastrais para continuar.'}
              {step === 'reset' && 'Defina uma nova senha de acesso.'}
              {step === 'done' && 'Senha redefinida com sucesso.'}
            </DialogDescription>
          </DialogHeader>

          {/* Indicador de etapas */}
          {step !== 'done' && (
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map(n => (
                <div
                  key={n}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    n <= stepIndex ? 'bg-primary' : 'bg-muted'
                  }`}
                />
              ))}
            </div>
          )}

          {/* ETAPA 1 — usuário */}
          {step === 'identify' && (
            <form onSubmit={handleLookup} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="rec-user">Usuário</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="rec-user"
                    placeholder="seu_usuario"
                    className="pl-9"
                    value={recUsername}
                    onChange={e => setRecUsername(e.target.value)}
                    autoFocus
                  />
                </div>
              </div>
              <Button type="submit" className="w-full gap-1.5" disabled={recLoading}>
                {recLoading ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Verificando...</> : 'Continuar'}
              </Button>
              <p className="text-xs text-muted-foreground text-center leading-relaxed">
                Não lembra o usuário? Solicite ao administrador do sistema.
              </p>
            </form>
          )}

          {/* ETAPA 2 — confirmação de identidade */}
          {step === 'verify' && (
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="flex items-start gap-2 rounded-md border bg-muted/40 p-3">
                <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Conta localizada: <strong className="text-foreground">{recUsername}</strong>.
                  {recHint && <> Telefone cadastrado: <strong className="text-foreground">{recHint}</strong>.</>}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rec-name">Nome completo cadastrado</Label>
                <Input
                  id="rec-name"
                  placeholder="Como está no cadastro"
                  value={recFullName}
                  onChange={e => setRecFullName(e.target.value)}
                  autoFocus
                />
              </div>

              {recNeedsPhone && (
                <div className="space-y-1.5">
                  <Label htmlFor="rec-phone">Telefone cadastrado</Label>
                  <Input
                    id="rec-phone"
                    placeholder="(00) 00000-0000"
                    value={recPhone}
                    onChange={e => setRecPhone(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Você pode informar apenas os 4 últimos dígitos.
                  </p>
                </div>
              )}

              <div className="flex gap-2">
                <Button type="button" variant="outline" className="gap-1.5" onClick={() => setStep('identify')} disabled={recLoading}>
                  <ArrowLeft className="w-3.5 h-3.5" /> Voltar
                </Button>
                <Button type="submit" className="flex-1 gap-1.5" disabled={recLoading}>
                  {recLoading ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Verificando...</> : 'Confirmar Identidade'}
                </Button>
              </div>
            </form>
          )}

          {/* ETAPA 3 — nova senha */}
          {step === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="rec-pass">Nova senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="rec-pass"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Mínimo 6 caracteres"
                    className="pl-9 pr-9"
                    value={recPassword}
                    onChange={e => setRecPassword(e.target.value)}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rec-pass2">Confirmar nova senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="rec-pass2"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Repita a senha"
                    className="pl-9"
                    value={recPassword2}
                    onChange={e => setRecPassword2(e.target.value)}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full gap-1.5" disabled={recLoading}>
                {recLoading ? <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Salvando...</> : 'Redefinir Senha'}
              </Button>
            </form>
          )}

          {/* ETAPA 4 — concluído */}
          {step === 'done' && (
            <div className="space-y-4">
              <div className="flex flex-col items-center text-center gap-2 py-2">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-primary" />
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Sua senha foi redefinida. Use a nova senha para entrar no sistema.
                </p>
              </div>
              <Button className="w-full" onClick={() => { setRecoveryOpen(false); resetRecovery(); }}>
                Ir para o Login
              </Button>
            </div>
          )}

          {/* Aviso de fallback */}
          {step !== 'done' && (
            <div className="flex items-start gap-2 rounded-md border border-dashed p-2.5">
              <AlertTriangle className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
              <p className="text-xs text-muted-foreground leading-relaxed">
                Não consegue confirmar seus dados? O administrador pode redefinir sua senha em{' '}
                <strong className="text-foreground">Funcionários</strong>.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
