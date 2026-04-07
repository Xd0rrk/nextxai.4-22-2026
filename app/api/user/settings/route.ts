import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, supabaseAdmin } from '@/lib/supabase-admin';

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get preferences
    let { data: prefs } = await supabaseAdmin
      .from('user_preferences')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // Get notifications
    let { data: notifs } = await supabaseAdmin
      .from('notification_settings')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // Get profile
    const { data: profile } = await supabaseAdmin
      .from('user_profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    // Auto-create defaults if missing
    if (!prefs) {
      const { data } = await supabaseAdmin.from('user_preferences').insert({ user_id: user.id }).select().single();
      prefs = data;
    }
    if (!notifs) {
      const { data } = await supabaseAdmin.from('notification_settings').insert({ user_id: user.id }).select().single();
      notifs = data;
    }

    return NextResponse.json({ profile, prefs, notifs });
  } catch (error: unknown) {
    console.error('Settings Fetch Error:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { profile: pUpdate, prefs: prUpdate, notifs: nUpdate } = await req.json();

    if (pUpdate) {
      await supabaseAdmin.from('user_profiles').update({
        display_name: pUpdate.display_name,
        bio: pUpdate.bio,
        timezone: pUpdate.timezone,
        language: pUpdate.language,
        updated_at: new Date().toISOString()
      }).eq('id', user.id);
    }

    if (prUpdate) {
      await supabaseAdmin.from('user_preferences').update({
        theme: prUpdate.theme,
        default_resolution: prUpdate.default_resolution,
        default_style: prUpdate.default_style,
        auto_save_gallery: prUpdate.auto_save_gallery,
        show_generation_tips: prUpdate.show_generation_tips,
        compact_gallery_view: prUpdate.compact_gallery_view,
        updated_at: new Date().toISOString()
      }).eq('user_id', user.id);
    }

    if (nUpdate) {
      await supabaseAdmin.from('notification_settings').update({
        generation_complete_email: nUpdate.generation_complete_email,
        marketing_emails: nUpdate.marketing_emails,
        product_updates: nUpdate.product_updates,
        security_alerts: nUpdate.security_alerts,
        weekly_digest: nUpdate.weekly_digest,
        push_enabled: nUpdate.push_enabled,
        updated_at: new Date().toISOString()
      }).eq('user_id', user.id);
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('Settings Update Error:', error);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
  }
}
