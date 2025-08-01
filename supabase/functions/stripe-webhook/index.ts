// supabase/functions/stripe-webhook/index.ts - FINAL DEBUGGING VERSION

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.21.0'
import Stripe from 'https://esm.sh/stripe@12.5.0'

const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY')!
const signingSecret = Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET')!
const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
})

serve(async (req) => {
  try {
    const signature = req.headers.get('Stripe-Signature')!
    const body = await req.text()

    const receivedEvent = await stripe.webhooks.constructEventAsync(body, signature, signingSecret)
    console.log(`✅ Signature verified for event: ${receivedEvent.id} (${receivedEvent.type})`)

    if (receivedEvent.type === 'checkout.session.completed') {
      const checkoutSession = receivedEvent.data.object as any

      const userId = checkoutSession.metadata?.user_id
      const sportIdsRaw = checkoutSession.metadata?.sport_ids
      const subscriptionId = checkoutSession.subscription

      if (!userId || !sportIdsRaw || !subscriptionId) {
        throw new Error(`Critical data missing in checkout.session.completed event metadata or subscription ID.`)
      }
      
      const subscription = await stripe.subscriptions.retrieve(subscriptionId as string);
      const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey)
      const sportIds = sportIdsRaw.split(',')
      
      const subscriptionData = { id: subscription.id, user_id: userId, status: subscription.status, price_id: subscription.items.data[0].price.id, quantity: subscription.items.data[0].quantity, cancel_at_period_end: subscription.cancel_at_period_end, created: new Date(subscription.created * 1000).toISOString(), current_period_start: new Date(subscription.current_period_start * 1000).toISOString(), current_period_end: new Date(subscription.current_period_end * 1000).toISOString() };
      await supabaseAdmin.from('subscriptions').upsert(subscriptionData)
      console.log(`Upserted subscription ${subscription.id} into 'subscriptions' table.`);
      
      await supabaseAdmin.from('user_sport_access').delete().eq('user_id', userId)
      
      const accessRecords = sportIds.map((sportId: string) => ({ user_id: userId, sport_id: sportId, has_access: true }))

      // --- THE DEFINITIVE CHECK IS HERE ---
      console.log('--- Preparing to insert into user_sport_access ---');
      console.log('Data to be inserted:', JSON.stringify(accessRecords, null, 2));

      const { error: insertError } = await supabaseAdmin.from('user_sport_access').insert(accessRecords)
      if (insertError) {
          console.error('--- DATABASE INSERT FAILED ---');
          throw insertError;
      }
      console.log(`✅ Successfully inserted new sport access for user ${userId}.`);

    } else {
        console.log(`- Unhandled event type: ${receivedEvent.type}. Ignoring.`);
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 })
  } catch (error) {
    console.error('--- ❌ Webhook processing failed ---');
    console.error(error); // This will now log the detailed database error
    return new Response(error.message, { status: 400 });
  }
})