// supabase/functions/stripe-webhook/index.ts
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.21.0'
import Stripe from 'https://esm.sh/stripe@12.5.0'

// Initialize Stripe client with your secret key
const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
})

// This is the signing secret for your webhook, which we will get from the Stripe dashboard later
const signingSecret = Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET')!

serve(async (req) => {
  const signature = req.headers.get('Stripe-Signature')
  const body = await req.text()

  let receivedEvent
  try {
    // Use the Stripe library to construct the event and verify the signature
    receivedEvent = await stripe.webhooks.constructEventAsync(
      body,
      signature!,
      signingSecret
    )
  } catch (err) {
    console.error(`Stripe webhook signature verification failed: ${err.message}`)
    return new Response(err.message, { status: 400 })
  }

  console.log(`Received Stripe event: ${receivedEvent.type}`)

  // Create a Supabase admin client. We use the service_role key here
  // because we need to bypass Row Level Security to update user data.
  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )

  // Handle the 'checkout.session.completed' event
  if (receivedEvent.type === 'checkout.session.completed') {
    const session = receivedEvent.data.object
    const { user_id, sport_ids } = session.metadata!

    // 1. Update/Create the subscription record
    const { error: subError } = await supabaseAdmin
      .from('subscriptions')
      .upsert({
        user_id: user_id,
        status: 'active',
        price_id: session.display_items?.[0].price?.id, // Get price_id from the session
        // Add other relevant fields from the session object as needed
        current_period_start: new Date(session.created * 1000).toISOString(),
      })

    if (subError) {
      console.error('Error updating subscription:', subError)
      return new Response('Error updating subscription', { status: 500 })
    }

    // 2. Grant access to the selected sports
    const sportsToInsert = sport_ids.split(',').map(sportId => ({
      user_id: user_id,
      sport_id: sportId,
    }))

    const { error: accessError } = await supabaseAdmin
      .from('user_sport_access')
      .insert(sportsToInsert)

    if (accessError) {
      console.error('Error granting sport access:', accessError)
      return new Response('Error granting sport access', { status: 500 })
    }

    console.log(`Successfully granted access for user ${user_id} to sports: ${sport_ids}`)
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200 })
})
