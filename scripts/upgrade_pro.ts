import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabaseAdmin = createClient(supabaseUrl, supabaseKey);

async function upgrade() {
  console.log('Fetching subscriptions...');
  const { data: subs, error: fetchError } = await supabaseAdmin
    .from('user_subscriptions')
    .select('*');

  if (fetchError || !subs) {
    console.error('Fetch error:', fetchError);
    return;
  }

  for (const sub of subs) {
    console.log(`Upgrading user ${sub.user_id}...`);
    const { error: updateError } = await supabaseAdmin
      .from('user_subscriptions')
      .update({ plan: 'pro', credits_limit: 50000, status: 'active' })
      .eq('user_id', sub.user_id);
    
    if (updateError) console.error('Update error:', updateError);
    else console.log(`Successfully upgraded user ${sub.user_id} to PRO`);
  }
}

upgrade();
