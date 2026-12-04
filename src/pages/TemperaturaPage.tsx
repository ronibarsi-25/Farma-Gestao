import { useEffect, useState } from 'react';
import MainLayout from '@/components/layouts/MainLayout';
import { supabase } from '@/db/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Plus, Thermometer, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { TemperatureReading } from '@/types';

export default function TemperaturaPage() {
  const { profile } = useAuth();
  const [readings, setReadings] = useState<TemperatureReading[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ location: '', temperature: '', min_temp: '2', max_temp: '8' });

  const load = async () => {
    const { data } = await supabase.from('temperature_readings').select('*').order('recorded_at', { ascending: false }).limit(100);
    setReadings(data || []);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.location || !form.temperature) { toast.error('Preencha todos os campos'); return; }
    setLoading(true);
    const temp = Number(form.temperature);
    const isAlert = temp < Number(form.min_temp) || temp > Number(form.max_temp);
    const { error } = await supabase.from('temperature_readings').insert({
      location: form.location, temperature: temp, min_temp: Number(form.min_temp), max_temp: Number(form.max_temp),
      is_alert: isAlert, recorded_by: profile?.id, branch_id: profile?.branch_id || null, recorded_at: new Date().toISOString()
    });
    if (error) { toast.error(error.message); } else {
      if (isAlert) toast.warning(`Alerta! Temperatura fora da faixa: ${temp}°C`); else toast.success('Leitura registrada');
      setOpen(false); setForm({ location: '', temperature: '', min_temp: '2', max_temp: '8' }); load();
    }
    setLoading(false);
  };

  const chartData = [...readings].reverse().slice(-20).map(r => ({ time: new Date(r.recorded_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), temp: r.temperature }));

  return (
    <MainLayout>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="text-xl font-bold flex items-center gap-2"><Thermometer className="w-5 h-5 text-primary" />Controle de Temperatura</h1>
          <Button onClick={() => setOpen(true)} className="gap-2"><Plus className="w-4 h-4" />Registrar Leitura</Button>
        </div>
        {readings.filter(r => r.is_alert).length > 0 && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
            <span className="text-sm text-destructive font-medium">{readings.filter(r => r.is_alert).length} alerta(s) de temperatura registrado(s)</span>
          </div>
        )}
        {chartData.length > 0 && (
          <Card><CardHeader className="pb-2"><CardTitle className="text-sm">Histórico de Leituras</CardTitle></CardHeader>
            <CardContent><div className="w-full min-w-0 overflow-hidden h-48"><ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}><CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" /><XAxis dataKey="time" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${v}°C`} /><Tooltip formatter={(v: number) => [`${v}°C`, 'Temperatura']} /><Line type="monotone" dataKey="temp" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div></CardContent>
          </Card>
        )}
        <Card><CardContent className="p-0"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-muted-foreground text-xs"><th className="px-4 py-2 text-left whitespace-nowrap">Local</th><th className="px-4 py-2 text-right whitespace-nowrap">Temp.</th><th className="px-4 py-2 text-center whitespace-nowrap">Faixa</th><th className="px-4 py-2 text-left whitespace-nowrap">Data/Hora</th><th className="px-4 py-2 text-center whitespace-nowrap">Status</th></tr></thead>
          <tbody>{readings.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Nenhuma leitura</td></tr>}
            {readings.map(r => <tr key={r.id} className={`border-t ${r.is_alert ? 'bg-destructive/5' : 'hover:bg-muted/50'}`}><td className="px-4 py-2 font-medium">{r.location}</td><td className="px-4 py-2 text-right font-bold">{r.temperature}°C</td><td className="px-4 py-2 text-center text-xs text-muted-foreground">{r.min_temp}°C – {r.max_temp}°C</td><td className="px-4 py-2 text-xs text-muted-foreground">{new Date(r.recorded_at).toLocaleString('pt-BR')}</td><td className="px-4 py-2 text-center">{r.is_alert ? <Badge variant="destructive" className="gap-1"><AlertTriangle className="w-3 h-3" />Alerta</Badge> : <Badge className="badge-active">OK</Badge>}</td></tr>)}
          </tbody></table></div></CardContent></Card>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-sm">
          <DialogHeader><DialogTitle>Registrar Leitura de Temperatura</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label>Local *</Label><Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Ex: Câmara fria..." /></div>
            <div className="space-y-1"><Label>Temperatura (°C) *</Label><Input type="number" step="0.1" value={form.temperature} onChange={e => setForm(f => ({ ...f, temperature: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Mínimo (°C)</Label><Input type="number" value={form.min_temp} onChange={e => setForm(f => ({ ...f, min_temp: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Máximo (°C)</Label><Input type="number" value={form.max_temp} onChange={e => setForm(f => ({ ...f, max_temp: e.target.value }))} /></div>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button><Button onClick={save} disabled={loading}>{loading ? 'Salvando...' : 'Registrar'}</Button></div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
