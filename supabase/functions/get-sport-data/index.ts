// supabase/functions/get-sport-data/index.ts

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.21.0'
import { corsHeaders } from '../_shared/cors.ts'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

serve(async (req) => {
  // This is needed to handle CORS preflight requests.
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { table_name } = await req.json()
    if (!table_name) {
      throw new Error("Table name is required.");
    }

    // 1. Get the user from the token
    const authHeader = req.headers.get('Authorization')!
    const token = authHeader.replace('Bearer ', '')
    const supabaseClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } }
    })
    const { data: { user } } = await supabaseClient.auth.getUser(token)
    if (!user) throw new Error("User not found.");

    // Create an admin client to securely access data
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey)
    
    // --- Define the limited columns for trial users ---
    // We MUST include the basic identifier columns (Player_ID, TeamAbbr, etc.)
// In supabase/functions/get-sport-data/index.ts

// --- Define the limited columns for trial users ---
const trialColumns = {
    // FIX: Add the 'line_REB' column for the basketball trial
    basketball_data: 'Player_ID, PlayerName, TeamAbbr, last_10_REB, line_REB',
    
    soccer_data:     'team_name, league_name, is_home, game_date, yellow_cards_for, yellow_cards_against',
    nfl_data:        'player_name, team, touchdowns',
    mlb_data:        'player_name, team, home_runs'
}

    // 2. Check for paid access first
    const { data: sport } = await supabaseAdmin.from('sports').select('sport_id').eq('data_table_name', table_name).single()
    const { data: paidAccess } = await supabaseAdmin.from('user_sport_access').select().eq('user_id', user.id).eq('sport_id', sport.sport_id)

    if (paidAccess && paidAccess.length > 0) {
      console.log(`User ${user.id} has paid access. Returning full data from ${table_name}.`);
      const { data: fullData } = await supabaseAdmin.from(table_name).select('*')
      return new Response(JSON.stringify(fullData), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    // 3. If no paid access, check for a trial
    const { data: profile } = await supabaseAdmin.from('profiles').select('trial_ends_at').eq('user_id', user.id).single()
    const trialEndsAt = profile?.trial_ends_at ? new Date(profile.trial_ends_at) : null;

    if (trialEndsAt && trialEndsAt > new Date()) {
      console.log(`User ${user.id} has trial access. Returning limited data from ${table_name}.`);
      const { data: limitedData } = await supabaseAdmin.from(table_name).select(trialColumns[table_name])
      return new Response(JSON.stringify(limitedData), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    // 4. If neither, deny access
    console.log(`User ${user.id} has no access. Denying request.`);
    return new Response(JSON.stringify({ error: 'Access denied' }), { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
  }
})