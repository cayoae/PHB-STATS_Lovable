// supabase/functions/add-sport-to-subscription/index.ts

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

serve(async (req) => {
  console.log('▶️ `add-sport-to-subscription` function invoked.');
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { sportIds, billingCycle } = await req.json();
    console.log(`  - Received request to add ${sportIds?.length || 0} sports for cycle: ${billingCycle}`);
    if (!sportIds || sportIds.length === 0 || !billingCycle) {
      throw new Error('An array of Sport IDs and a billing cycle are required.');
    }

    // 1. Authenticate the user
    console.log("  Step 1: Authenticating user...");
    const authHeader = req.headers.get('Authorization')!;
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user } } = await supabaseClient.auth.getUser();
    if (!user) throw new Error('User not found.');
    console.log(`  ✅ User authenticated: ${user.id}`);

    const supabaseAdmin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    // 2. Find the user's active Stripe subscription ID
    console.log("  Step 2: Finding user's active subscription in DB...");
    const { data: activeSub, error: subError } = await supabaseAdmin
      .from('subscriptions')
      .select('id')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .single();
    if (subError || !activeSub) throw new Error('Could not find an active subscription for this user.');
    const subscriptionId = activeSub.id;
    console.log(`  ✅ Found active subscription: ${subscriptionId}`);

    // 3. Find the Stripe Price IDs for the new sports
    console.log("  Step 3: Finding Price IDs for new sports in DB...");
    const { data: prices, error: priceError } = await supabaseAdmin
      .from('prices')
      .in('sport_id', sportIds)
      .eq('interval', billingCycle);
    if (priceError || !prices || prices.length !== sportIds.length) throw new Error(`Could not find a valid price for every selected sport.`);
    const newPriceIds = prices.map(p => p.id);
    console.log(`  ✅ Found ${newPriceIds.length} matching Price IDs: ${newPriceIds.join(', ')}`);

    // 4. Retrieve the full subscription from Stripe ONCE
    console.log("  Step 4: Retrieving full subscription details from Stripe...");
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    console.log(`  ✅ Subscription retrieved. It currently has ${subscription.items.data.length} items.`);
    const existingPriceIds = new Set(subscription.items.data.map(item => item.price.id));

    // 5. Filter out any sports the user already owns to prevent errors
    console.log("  Step 5: Filtering out sports the user may already own...");
    const priceIdsToAdd = newPriceIds.filter(id => !existingPriceIds.has(id));
    if (priceIdsToAdd.length === 0) {
      console.log("  - Verdict: User already owns all selected sports. No update needed.");
      return new Response(JSON.stringify({ success: true, message: 'All selected sports are already part of the subscription.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200,
      });
    }
    console.log(`  - Verdict: ${priceIdsToAdd.length} genuinely new sports will be added to the subscription.`);

    // 6. Prepare the update payload for Stripe
    const existingItems = subscription.items.data.map(item => ({ id: item.id }));
    const newItems = priceIdsToAdd.map(priceId => ({ price: priceId }));
    const couponId = couponMap[billingCycle]?.[newItems.length]; // Apply coupon based on NEW items
    
    const updatePayload: any = {
      items: [...existingItems, ...newItems],
      proration_behavior: 'create_prorations',
    };

    if (couponId) {
      updatePayload.coupon = couponId;
    }
    console.log(`  Step 6: Sending update to Stripe with a total of ${updatePayload.items.length} items. Coupon: ${couponId || 'None'}`);

    // 7. Update the Stripe subscription
    await stripe.subscriptions.update(subscriptionId, updatePayload);
    console.log('✅ Stripe subscription updated successfully.');

    return new Response(JSON.stringify({ success: true, message: 'Sport(s) added successfully.' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('❌ ERROR in `add-sport-to-subscription`:', error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
})