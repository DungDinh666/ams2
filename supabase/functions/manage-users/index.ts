import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

interface Body {
  action: 'create' | 'update';
  userId?: string;
  email?: string;
  password?: string;
  fullName?: string;
  role?: 'admin' | 'user';
  authType?: 'local' | 'domain';
  employeeCode?: string | null;
  department?: string | null;
  position?: string | null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const userClient = createClient(Deno.env.get('SUPABASE_URL') ?? '', anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: callerData, error: getUserErr } = await userClient.auth.getUser();
    const caller = callerData?.user;
    if (!caller) {
      console.error('getUser failed:', getUserErr?.message);
      return json({ error: 'Unauthorized' }, 401);
    }

    const serviceRole = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    );
    const { data: profile, error: profErr } = await serviceRole
      .from('profiles')
      .select('role')
      .eq('id', caller.id)
      .maybeSingle();
    if (profErr) {
      console.error('profile read error:', profErr.message);
      return json({ error: 'Forbidden' }, 403);
    }
    if (profile?.role !== 'admin') return json({ error: 'Forbidden' }, 403);

    const body = (await req.json()) as Body;

    if (body.action === 'create') {
      const email = (body.email ?? '').trim().toLowerCase();
      const password = body.password ?? '';
      const fullName = (body.fullName ?? '').trim();
      const role = body.role === 'admin' ? 'admin' : 'user';
      const authType = body.authType === 'domain' ? 'domain' : 'local';

      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'Email không hợp lệ' }, 400);
      if (password.length < 6) return json({ error: 'Mật khẩu phải có ít nhất 6 ký tự' }, 400);
      if (!fullName) return json({ error: 'Vui lòng nhập họ tên' }, 400);

      console.error('creating user', email, role);
      const { data: created, error: createErr } = await serviceRole.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });
      if (createErr) {
        console.error('createUser failed:', createErr.status, createErr.message);
        const msg = createErr.message || '';
        const code = (createErr as unknown as { code?: string }).code || '';
        if (msg.includes('already') || msg.includes('duplicate')) {
          return json({ error: 'Email này đã được sử dụng' }, 400);
        }
        if (code === 'weak_password' || msg.includes('weak')) {
          return json({ error: 'Mật khẩu quá đơn giản hoặc đã bị lộ trên mạng. Dùng ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.' }, 400);
        }
        return json({ error: 'Không tạo được tài khoản' }, 500);
      }
      if (!created?.user) return json({ error: 'Không tạo được tài khoản' }, 500);

      const { error: updErr } = await serviceRole
        .from('profiles')
        .update({ role, auth_type: authType, full_name: fullName })
        .eq('id', created.user.id);
      if (updErr) {
        console.error('profile update failed:', updErr.message);
        await serviceRole.auth.admin.deleteUser(created.user.id);
        return json({ error: 'Không đặt được quyền cho tài khoản mới' }, 500);
      }

      if (body.employeeCode && body.employeeCode.trim()) {
        const { error: persErr } = await serviceRole.from('persons').insert({
          full_name: fullName,
          role: 'receiver',
          department: body.department?.trim() || null,
          employee_code: body.employeeCode.trim(),
          position: body.position?.trim() || null,
        });
        if (persErr) console.error('person insert failed:', persErr.message);
      }

      return json({ ok: true, userId: created.user.id });
    }

    if (body.action === 'update') {
      const userId = body.userId;
      if (!userId) return json({ error: 'Thiếu mã người dùng' }, 400);

      const updates: { email?: string; password?: string; user_metadata?: Record<string, unknown> } = {};
      if (body.email !== undefined && body.email.trim()) updates.email = body.email.trim().toLowerCase();
      if (body.password !== undefined && body.password.length > 0) {
        if (body.password.length < 6) return json({ error: 'Mật khẩu phải có ít nhất 6 ký tự' }, 400);
        updates.password = body.password;
      }
      if (body.fullName !== undefined && body.fullName.trim()) {
        updates.user_metadata = { full_name: body.fullName.trim() };
      }

      if (Object.keys(updates).length > 0) {
        const { error: updErr } = await serviceRole.auth.admin.updateUserById(userId, updates);
        if (updErr) {
          console.error('updateUserById failed:', updErr.status, updErr.message);
          const msg = updErr.message || '';
          const code = (updErr as unknown as { code?: string }).code || '';
          if (msg.includes('already') || msg.includes('duplicate')) {
            return json({ error: 'Email này đã được sử dụng' }, 400);
          }
          if (code === 'weak_password' || msg.includes('weak')) {
            return json({ error: 'Mật khẩu quá đơn giản hoặc đã bị lộ trên mạng. Dùng ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.' }, 400);
          }
          return json({ error: 'Không sửa được thông tin đăng nhập' }, 500);
        }
      }

      const profileUpd: Record<string, string> = {};
      if (body.email !== undefined && body.email.trim()) profileUpd.email = body.email.trim().toLowerCase();
      if (body.fullName !== undefined && body.fullName.trim()) profileUpd.full_name = body.fullName.trim();
      if (Object.keys(profileUpd).length > 0) {
        const { error: pErr } = await serviceRole.from('profiles').update(profileUpd).eq('id', userId);
        if (pErr) console.error('profile sync failed:', pErr.message);
      }

      return json({ ok: true });
    }

    return json({ error: 'Hành động không hợp lệ' }, 400);
  } catch (e) {
    console.error('manage-users unexpected:', e);
    return json({ error: 'Lỗi hệ thống. Vui lòng thử lại.' }, 500);
  }
});
