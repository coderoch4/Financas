import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

// Cria a conta já confirmada, sem enviar e-mail. Roda só no servidor.
export async function POST(req: Request) {
  try {
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim().replace(/^["']|["']$/g, "");
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    if (!key) return NextResponse.json({ error: "Falta a variável SUPABASE_SERVICE_ROLE_KEY na Vercel (cadastre e faça Redeploy)." }, { status: 500 });
    if (!url) return NextResponse.json({ error: "Falta a variável NEXT_PUBLIC_SUPABASE_URL na Vercel." }, { status: 500 });

    const { user, password } = await req.json();
    const u = String(user ?? "").trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
    if (u.length < 3 || String(password ?? "").length < 6) {
      return NextResponse.json({ error: "Usuário (mín. 3) ou senha (mín. 6) inválidos." }, { status: 400 });
    }

    const admin = createClient(url, key, { auth: { persistSession: false } });
    const { error } = await admin.auth.admin.createUser({ email: `${u}@financas.app`, password, email_confirm: true });
    if (error) {
      const m = error.message;
      const msg = /already|registered|exists/i.test(m) ? "Esse usuário já existe."
        : /api key|jwt|unauthor|not allowed/i.test(m) ? "Chave secreta inválida: use a Secret key (sb_secret_...) do mesmo projeto em SUPABASE_SERVICE_ROLE_KEY."
        : /database error/i.test(m) ? "Erro no banco ao criar o usuário (veja Logs > Postgres no Supabase): " + m
        : m;
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "Erro no servidor: " + (e instanceof Error ? e.message : String(e)) }, { status: 500 });
  }
}
