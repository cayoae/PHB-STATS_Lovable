// supabase/functions/create-portal-link/index.ts

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.21.0'
import Stripe from 'https://esm.sh/stripe@12.5.0'
import { corsHeaders } from '../_shared/cors.ts'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
})

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // --- FIX: Use the most reliable method to get the user ---
    const authHeader = req.headers.get('Authorization')!
    const token = authHeader.replace('Bearer ', '')
    
    // Create a stateless client
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false }
    })
    
    // Get the user directly from the provided token
    const { data: { user } } = await supabaseClient.auth.getUser(token)
    if (!user) throw new Error("User not found.");

    // Get the customer_id from your subscriptions table using an admin client
    const supabaseAdmin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: sub, error } = await supabaseAdmin
      .from('subscriptions')
      .select('customer_id')
      .eq('user_id', user.id)
      .single()

    if (error) throw error;
    if (!sub || !sub.customer_id) throw new Error("Customer ID not found for this user.");
    
    const { customer_id } = sub;

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customer_id,
      return_url: `${Deno.env.get('SITE_URL')!}/wnba`,
    })

    return new Response(JSON.stringify({ url: portalSession.url }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { 
      status: 400, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    })
  }
})