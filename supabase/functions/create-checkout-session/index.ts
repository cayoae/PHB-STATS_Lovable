import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.21.0'
import Stripe from 'https://esm.sh/stripe@12.5.0'
import { corsHeaders } from '../_shared/cors.ts'

// Initialize Stripe client with the secret key stored in Supabase secrets
const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY')!, {
  apiVersion: '2022-11-15',
  httpClient: Stripe.createFetchHttpClient(),
})

// This is the main function that will be executed when the endpoint is called
serve(async (req: Request) => {
  // This is needed to handle CORS preflight requests.
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // --- 1. Get User and Request Body ---
    const { priceIds, sportIds } = await req.json()

    if (!priceIds || priceIds.length === 0 || !sportIds || sportIds.length === 0) {
      throw new Error("Price IDs and Sport IDs are required.");
    }

    // Create a Supabase client with the user's authorization
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    // Get the current user from the session
    const { data: { user } } = await supabaseClient.auth.getUser()

    if (!user) {
      throw new Error("User not found.");
    }

    // --- 2. Create Stripe Checkout Session ---
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: priceIds.map((priceId: string) => ({
        price: priceId,
        quantity: 1,
      })),
      mode: 'subscription',
      success_url: `${Deno.env.get('SITE_URL')}/wnba`, // Redirect to a success page
      cancel_url: `${Deno.env.get('SITE_URL')}/subscribe`, // Redirect back to the subscription page on cancellation
      // --- 3. Add Metadata (This is the crucial part) ---
      // We attach the user's ID and the sports they are paying for to the session.
      // The webhook will use this information to update the database.
      metadata: {
        user_id: user.id,
        sport_ids: sportIds.join(','), // Convert array to a comma-separated string
      },
    })

    // --- 4. Return the Checkout Session URL ---
    return new Response(JSON.stringify({ sessionId: session.id, url: session.url }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })

  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    })
  }
})
