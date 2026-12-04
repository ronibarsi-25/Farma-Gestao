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

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    // Verificar autenticação do chamador
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) throw new Error('Não autorizado');

    const { data: profile } = await supabaseClient
      .from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'admin')
      throw new Error('Apenas administradores podem executar esta ação');

    // Cliente admin (service_role)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const body = await req.json();
    const action: string = body.action ?? 'updatePassword';

    // --- Redefinir senha ---
    if (action === 'updatePassword') {
      const { userId, newPassword } = body;
      if (!userId || !newPassword || newPassword.length < 6)
        throw new Error('Usuário e nova senha (mín. 6 caracteres) são obrigatórios');

      const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { password: newPassword });
      if (error) throw error;
      return json({ success: true });
    }

    // --- Criar novo funcionário ---
    if (action === 'inviteUser') {
      const { email, fullName, role } = body;
      if (!email || !fullName || !role)
        throw new Error('E-mail, nome completo e cargo são obrigatórios');

      // Senha temporária aleatória
      const tempPassword = Math.random().toString(36).slice(2, 10) + 'Aa1!';

      const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: tempPassword,
        email_confirm: true,
      });
      if (createError) throw createError;

      const { error: profileError } = await supabaseAdmin.from('profiles').upsert({
        id: newUser.user.id,
        email,
        full_name: fullName,
        role,
        is_active: true,
      });
      if (profileError) throw profileError;

      return json({ success: true, tempPassword, userId: newUser.user.id });
    }

    throw new Error('Ação não reconhecida');
  } catch (error) {
    return json({ error: error.message }, 400);
  }
});
