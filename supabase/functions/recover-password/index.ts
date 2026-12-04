import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.44.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    status,
  });

const normalizeUsername = (v: string) =>
  (v || "").trim().toLowerCase().replace("@miaoda.com", "").replace(/\s+/g, "");

const normalizeText = (v: string) =>
  (v || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

const onlyDigits = (v: string) => (v || "").replace(/\D/g, "");

const maskPhone = (phone: string) => {
  const d = onlyDigits(phone);
  if (d.length < 4) return "****";
  return `*****-${d.slice(-4)}`;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const body = await req.json();
    const action: string = body.action ?? "";

    // ─────────────────────────────────────────────────────────────
    // 1) LOOKUP — identifica a conta e informa o que será verificado
    // ─────────────────────────────────────────────────────────────
    if (action === "lookup") {
      const username = normalizeUsername(body.username);
      if (!username) return json({ error: "Informe o usuário" }, 400);

      const email = `${username}@miaoda.com`;

      // Localiza o usuário de autenticação pelo e-mail interno
      let authUser: { id: string; email?: string } | null = null;
      let page = 1;
      while (page <= 10 && !authUser) {
        const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
        if (error) throw error;
        const found = data.users.find((u) => (u.email ?? "").toLowerCase() === email);
        if (found) authUser = { id: found.id, email: found.email };
        if (data.users.length < 200) break;
        page++;
      }

      if (!authUser) {
        return json({ error: "Usuário não encontrado. Verifique o nome de usuário informado." }, 404);
      }

      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name, phone, is_active")
        .eq("id", authUser.id)
        .maybeSingle();

      if (profile && profile.is_active === false) {
        return json({ error: "Esta conta está desativada. Procure o administrador do sistema." }, 403);
      }

      const hasPhone = !!onlyDigits(profile?.phone ?? "");

      return json({
        success: true,
        username,
        full_name: profile?.full_name ?? "",
        has_phone: hasPhone,
        phone_hint: hasPhone ? maskPhone(profile!.phone!) : null,
        // Verificação exigida: telefone (quando cadastrado) + nome completo
        requires: hasPhone ? ["full_name", "phone"] : ["full_name"],
      });
    }

    // ─────────────────────────────────────────────────────────────
    // 2) VERIFY — confere os dados e devolve um token de uso único
    // ─────────────────────────────────────────────────────────────
    if (action === "verify") {
      const username = normalizeUsername(body.username);
      const fullName = normalizeText(body.full_name ?? "");
      const phone = onlyDigits(body.phone ?? "");

      if (!username) return json({ error: "Informe o usuário" }, 400);
      if (!fullName) return json({ error: "Informe o nome completo cadastrado" }, 400);

      const email = `${username}@miaoda.com`;

      let authUser: { id: string } | null = null;
      let page = 1;
      while (page <= 10 && !authUser) {
        const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
        if (error) throw error;
        const found = data.users.find((u) => (u.email ?? "").toLowerCase() === email);
        if (found) authUser = { id: found.id };
        if (data.users.length < 200) break;
        page++;
      }
      if (!authUser) return json({ error: "Usuário não encontrado" }, 404);

      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name, phone, is_active")
        .eq("id", authUser.id)
        .maybeSingle();

      if (!profile) return json({ error: "Perfil não encontrado" }, 404);
      if (profile.is_active === false) return json({ error: "Conta desativada" }, 403);

      // Confere nome completo
      if (normalizeText(profile.full_name ?? "") !== fullName) {
        return json({ error: "Nome completo não confere com o cadastro." }, 401);
      }

      // Confere telefone quando existir no cadastro
      const registeredPhone = onlyDigits(profile.phone ?? "");
      if (registeredPhone) {
        const matches =
          phone === registeredPhone ||
          (phone.length >= 4 && registeredPhone.endsWith(phone));
        if (!matches) {
          return json({ error: "Telefone não confere com o cadastro." }, 401);
        }
      }

      // Gera token de uso único (15 minutos)
      const token = crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

      // Invalida tokens anteriores do mesmo usuário
      await supabaseAdmin
        .from("password_reset_tokens")
        .update({ used_at: new Date().toISOString() })
        .eq("user_id", authUser.id)
        .is("used_at", null);

      const { error: insertError } = await supabaseAdmin
        .from("password_reset_tokens")
        .insert({ user_id: authUser.id, token, expires_at: expiresAt });

      if (insertError) throw insertError;

      return json({ success: true, token, expires_at: expiresAt });
    }

    // ─────────────────────────────────────────────────────────────
    // 3) RESET — valida o token e grava a nova senha
    // ─────────────────────────────────────────────────────────────
    if (action === "reset") {
      const token: string = (body.token ?? "").trim();
      const newPassword: string = body.newPassword ?? "";

      if (!token) return json({ error: "Token inválido" }, 400);
      if (newPassword.length < 6) {
        return json({ error: "A senha deve ter no mínimo 6 caracteres" }, 400);
      }

      const { data: row, error: rowError } = await supabaseAdmin
        .from("password_reset_tokens")
        .select("id, user_id, expires_at, used_at")
        .eq("token", token)
        .maybeSingle();

      if (rowError) throw rowError;
      if (!row) return json({ error: "Token inválido ou já utilizado" }, 400);
      if (row.used_at) return json({ error: "Este link de recuperação já foi utilizado" }, 400);
      if (new Date(row.expires_at).getTime() < Date.now()) {
        return json({ error: "O prazo de recuperação expirou. Solicite novamente." }, 400);
      }

      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(row.user_id, {
        password: newPassword,
      });
      if (updateError) throw updateError;

      await supabaseAdmin
        .from("password_reset_tokens")
        .update({ used_at: new Date().toISOString() })
        .eq("id", row.id);

      return json({ success: true });
    }

    return json({ error: "Ação não suportada" }, 400);
  } catch (err) {
    return json({ error: String(err instanceof Error ? err.message : err) }, 500);
  }
});
