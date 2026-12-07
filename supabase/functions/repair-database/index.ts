import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.44.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    status,
  });

const ALLOWED_TABLES = ['clients', 'products', 'sales', 'pre_sales', 'cash_registers', 'stock', 'profiles'];

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) throw new Error('Não autorizado');

    const { data: profile } = await supabaseClient
      .from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin') throw new Error('Apenas administradores podem executar esta ação');

    const body = await req.json();
    const table: string = body?.table ?? '';
    if (!ALLOWED_TABLES.includes(table)) throw new Error('Tabela inválida para reparo');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { data, error } = await supabaseAdmin.rpc('repair_table', { p_table: table });
    if (error) throw error;

    return json(data);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Erro inesperado no reparo' }, 400);
  }
});
