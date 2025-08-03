// supabase/functions/stripe-webhook/index.ts

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.53.0'
import Stripe from 'https://esm.sh/stripe@12.5.0'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
})

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

const syncSubscription = async (subscriptionId: string, userId: string, sportIdsToGrant: string[]) => {
  console.log(`Syncing subscription ${subscriptionId} for user ${userId}...`);

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);

  const subscriptionData = {
    id: subscription.id,
    user_id: userId,
    status: subscription.status,
    customer_id: subscription.customer,
    current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
    metadata: subscription.metadata, 
    coupon_id: subscription.discount?.coupon?.id || null, 
  };
  
  const { error: upsertError } = await supabaseAdmin.from('subscriptions').upsert(subscriptionData);
  if (upsertError) throw upsertError;
  console.log(`✅ Subscription table updated for user ${userId}.`);

  await supabaseAdmin.from('user_sport_access').delete().eq('user_id', userId);

  if ((subscription.status === 'active' || subscription.status === 'trialing') && sportIdsToGrant.length > 0) {
    const accessRecords = sportIdsToGrant.map((sportId) => ({
      user_id: userId,
      sport_id: sportId,
      has_access: true,
    }));
    
    const { error: insertError } = await supabaseAdmin.from('user_sport_access').insert(accessRecords);
    if (insertError) throw insertError;
    console.log(`✅ Synced permissions for ${sportIdsToGrant.length} sport(s) for user ${userId}.`);
  }
};

serve(async (req) => {
  try {
    const signature = req.headers.get('Stripe-Signature')!;
    const body = await req.text();
    const signingSecret = Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET')!;
    const event = await stripe.webhooks.constructEventAsync(body, signature, signingSecret);
    console.log(`▶️ Received event: ${event.type}`);

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as any;
        const { user_id, sport_ids: sportIdsJson } = session.metadata;
        const subscriptionId = session.subscription;

        if (!subscriptionId || !user_id || !sportIdsJson) {
          console.log("  - Ignoring checkout session missing required metadata.");
          break;
        }
        
        const sportIdsToGrant = JSON.parse(sportIdsJson);
        await syncSubscription(subscriptionId, user_id, sportIdsToGrant);
        break;
      }

      // --- NEW LOGIC TO HANDLE UPGRADES ---
      case 'customer.subscription.updated': {
        const subscription = event.data.object as any;
        const userId = subscription.metadata.user_id;

        if (!userId) {
          console.warn(`  - Ignoring subscription update missing user_id in metadata.`);
          break;
        }

        // Get the full list of sports from the subscription's line items
        const priceIds = subscription.items.data.map((item: any) => item.price.id);
        const { data: sports, error: sportsError } = await supabaseAdmin
          .from('prices')
          .select('sport_id')
          .in('id', priceIds);

        if (sportsError) throw sportsError;
        
        const sportIdsToGrant = sports.map((sport: any) => sport.sport_id);
        await syncSubscription(subscription.id, userId, sportIdsToGrant);
        break;
      }
      // --- END NEW LOGIC ---
      
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as any;
        const userId = subscription.metadata.user_id;
        if (!userId) break;

        await supabaseAdmin.from('user_sport_access').delete().eq('user_id', userId);
        await supabaseAdmin.from('subscriptions').update({ status: 'canceled' }).eq('id', subscription.id);
        console.log(`  ✅ Revoked all access for user ${userId} due to cancellation.`);
        break;
      }

      default:
        console.log(`  - Unhandled event type: ${event.type}. Ignoring.`);
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch (error) {
    console.error('--- ❌ Webhook processing failed ---');
    console.error(error.message);
    return new Response(error.message, { status: 400 });
  }
});