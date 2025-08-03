// supabase/functions/create-checkout-session/index.ts

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.53.0'
import Stripe from 'https://esm.sh/stripe@12.5.0'
import { corsHeaders } from '../_shared/cors.ts'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
})

const couponMap = {
  monthly: { 2: 'mensal-2-esportes-desconto', 3: 'mensal-3-esportes-desconto', 4: 'mensal-4-esportes-desconto' },
  quarterly: { 2: 'trimestral-2-esportes-desconto', 3: 'trimestral-3-esportes-desconto', 4: 'trimestral-4-esportes-desconto' },
  annual: { 2: 'anual-2-esportes-desconto', 3: 'anual-3-esportes-desconto', 4: 'anual-4-esportes-desconto' },
};

async function authenticateUser(req: Request) {
  const authHeader = req.headers.get('Authorization')!;
  if (!authHeader) throw new Error("Missing Authorization header.");
  
  const supabaseClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const { data: { user } } = await supabaseClient.auth.getUser();
  if (!user) throw new Error("User not found. The provided JWT is either invalid or expired.");
  
  return user;
}

async function getPricesForSports(supabaseAdmin: SupabaseClient, sportIds: string[], billingCycle: string) {
  const { data, error } = await supabaseAdmin
    .from('prices')
    .select('id, sport_id')
    .in('sport_id', sportIds)
    .eq('interval', billingCycle);

  if (error) throw error;
  if (!data || data.length !== sportIds.length) {
    throw new Error('Could not find a valid price for every selected sport.');
  }
  
  return data.map(price => price.id);
}

async function findExistingCustomer(supabaseAdmin: SupabaseClient, userId: string) {
    const { data } = await supabaseAdmin
        .from('subscriptions')
        .select('customer_id')
        .eq('user_id', userId)
        .in('status', ['trialing', 'active'])
        .limit(1)
        .single();
    
    return data?.customer_id;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { sportIds, billingCycle } = await req.json();
    if (!sportIds || !Array.isArray(sportIds) || sportIds.length === 0) {
      throw new Error(`'sportIds' is missing or invalid.`);
    }
    if (!billingCycle || typeof billingCycle !== 'string') {
      throw new Error(`'billingCycle' is missing or invalid.`);
    }

    const user = await authenticateUser(req);
    const supabaseAdmin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    
    const priceIds = await getPricesForSports(supabaseAdmin, sportIds, billingCycle);
    const customerId = await findExistingCustomer(supabaseAdmin, user.id);

    const line_items = priceIds.map(id => ({ price: id, quantity: 1 }));
    const sportCount = sportIds.length;
    const couponId = couponMap[billingCycle]?.[sportCount];
    const discounts = couponId ? [{ coupon: couponId }] : [];

    const sessionMetadata = {
      user_id: user.id,
      sport_ids: JSON.stringify(sportIds),
      coupon_id: couponId || null,
    };

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      customer: customerId,
      line_items,
      discounts,
      // --- THIS IS THE CHANGE ---
      // Redirect to the new success page instead of the dashboard.
      success_url: `${Deno.env.get('SITE_URL')!}/purchase-success`,
      cancel_url: `${Deno.env.get('SITE_URL')!}/subscribe`,
      metadata: sessionMetadata,
      subscription_data: {
        metadata: sessionMetadata
      },
    });
    
    return new Response(JSON.stringify({ sessionId: session.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('❌ ERROR in `create-checkout-session`:', error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});