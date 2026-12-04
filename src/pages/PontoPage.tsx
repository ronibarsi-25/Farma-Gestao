import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Clock, LogIn, LogOut } from 'lucide-react';
import { format, differenceInMinutes } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface TimeClock {
  id: string;
  employee_id: string;
  check_in: string;
  check_out?: string | null;
  worked_hours?: number | null;
  branch_id?: string;
  created_at: string;
  employee?: { full_name: string };
}

export default function PontoPage() {
  const { profile } = useAuth();
  const [records, setRecords] = useState<TimeClock[]>([]);
  const [open, setOpen] = useState<TimeClock | null>(null);
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);

  const load = async () => {
    const today = new Date().toISOString().slice(0, 10);
    const { data } = await supabase
      .from('time_clocks')
      .select('*, employee:profiles(full_name)')
      .gte('check_in', today + 'T00:00:00')
      .order('check_in', { ascending: false })
      .limit(100);
    setRecords((data || []) as TimeClock[]);
    const myOpen = (data || []).find((r: any) => r.employee_id === profile?.id && !r.check_out);
    setOpen(myOpen || null);
  };

  useEffect(() => { load(); }, [profile]);

  const checkIn = async () => {
    if (open) { toast.warning('Você já possui um registro aberto'); return; }
    setLoading(true);
    const { error } = await supabase.from('time_clocks').insert({
      employee_id: profile?.id,
      check_in: new Date().toISOString(),
      branch_id: profile?.branch_id || null,
    });
    if (error) { toast.error(error.message); } else { toast.success('Entrada registrada!'); load(); }
    setLoading(false);
  };

  const checkOut = async () => {
    if (!open) { toast.warning('Nenhum registro aberto'); return; }
    setLoading(true);
    const checkOutTime = new Date().toISOString();
    const workedMins = differenceInMinutes(new Date(), new Date(open.check_in));
    const workedHours = Math.round(workedMins / 60 * 100) / 100;
    const { error } = await supabase.from('time_clocks').update({
      check_out: checkOutTime,
      worked_hours: workedHours,
    }).eq('id', open.id);
    if (error) { toast.error(error.message); } else { toast.success(`Saída registrada! ${workedHours}h trabalhadas.`); load(); }
    setLoading(false);
  };

  const myRecords = records.filter(r => r.employee_id === profile?.id);

  return (
    <MainLayout>
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          <h1 className="text-xl font-bold">Controle de Ponto</h1>
        </div>

        {/* Clock card */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="md:col-span-1 h-full">
            <CardContent className="pt-6 flex flex-col items-center gap-4">
              <div className="text-5xl font-mono font-bold text-primary tabular-nums">
                {format(now, 'HH:mm:ss')}
              </div>
              <p className="text-sm text-muted-foreground capitalize">{format(now, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}</p>
              <div className="flex gap-3 w-full">
                <Button className="flex-1 gap-2" onClick={checkIn} disabled={loading || !!open}>
                  <LogIn className="w-4 h-4" />Entrada
                </Button>
                <Button variant="outline" className="flex-1 gap-2" onClick={checkOut} disabled={loading || !open}>
                  <LogOut className="w-4 h-4" />Saída
                </Button>
              </div>
              {open && (
                <p className="text-sm text-success">
                  Entrada: {format(new Date(open.check_in), 'HH:mm')} —{' '}
                  {differenceInMinutes(now, new Date(open.check_in))} min
                </p>
              )}
            </CardContent>
          </Card>

          {/* Today's records */}
          <Card className="md:col-span-2 h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Registros de Hoje</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-muted text-muted-foreground text-xs">
                      <th className="px-4 py-2 text-left whitespace-nowrap">Funcionário</th>
                      <th className="px-4 py-2 text-center whitespace-nowrap">Entrada</th>
                      <th className="px-4 py-2 text-center whitespace-nowrap">Saída</th>
                      <th className="px-4 py-2 text-right whitespace-nowrap">Horas</th>
                      <th className="px-4 py-2 text-center whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.length === 0 && (
                      <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Nenhum registro hoje</td></tr>
                    )}
                    {records.map(r => (
                      <tr key={r.id} className="border-t hover:bg-muted/50">
                        <td className="px-4 py-2 font-medium">{(r.employee as any)?.full_name || 'Desconhecido'}</td>
                        <td className="px-4 py-2 text-center tabular-nums">{format(new Date(r.check_in), 'HH:mm')}</td>
                        <td className="px-4 py-2 text-center tabular-nums">{r.check_out ? format(new Date(r.check_out), 'HH:mm') : '—'}</td>
                        <td className="px-4 py-2 text-right tabular-nums">{r.worked_hours != null ? `${r.worked_hours}h` : '—'}</td>
                        <td className="px-4 py-2 text-center">
                          {r.check_out ? <Badge className="badge-active">Saída</Badge> : <Badge className="badge-pending">Ativo</Badge>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* My history */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Meu Histórico (Hoje)</CardTitle>
          </CardHeader>
          <CardContent>
            {myRecords.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum registro seu hoje.</p>
            ) : (
              <div className="space-y-2">
                {myRecords.map(r => (
                  <div key={r.id} className="flex items-center justify-between rounded-lg border px-4 py-2 text-sm">
                    <span className="text-muted-foreground">Entrada: <span className="text-foreground font-medium tabular-nums">{format(new Date(r.check_in), 'HH:mm:ss')}</span></span>
                    <span className="text-muted-foreground">Saída: <span className="text-foreground font-medium tabular-nums">{r.check_out ? format(new Date(r.check_out), 'HH:mm:ss') : 'Em andamento'}</span></span>
                    <span className="text-muted-foreground">Total: <span className="text-foreground font-medium">{r.worked_hours != null ? `${r.worked_hours}h` : '—'}</span></span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
