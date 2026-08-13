// Confirms payment for an order and flips its payment_status.
//
// This lives server-side because payment_status is deliberately not writable by
// the client: the orders table's protect_order_fields trigger rejects any
// customer-initiated change to it. This function verifies the caller owns the
// order, charges via Stripe, then updates the row with the service-role key.

import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) return json({ error: 'Missing authorization header' }, 401)

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    // Caller-scoped client: RLS applies, so this can only see the caller's own rows.
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: { user }, error: userError } = await userClient.auth.getUser()
    if (userError || !user) return json({ error: 'Not authenticated' }, 401)

    const { order_id, payment_method_id } = await req.json()
    if (!order_id) return json({ error: 'order_id is required' }, 400)

    const { data: order, error: orderError } = await userClient
      .from('orders')
      .select('id, order_number, total_amount, payment_status, status, user_id')
      .eq('id', order_id)
      .maybeSingle()

    if (orderError) return json({ error: orderError.message }, 400)
    if (!order) return json({ error: 'Order not found' }, 404)
    if (order.payment_status === 'paid') {
      return json({ success: true, alreadyPaid: true, order_number: order.order_number })
    }

    // Charge amount comes from the stored order row, never from the request body.
    const amountInPaise = Math.round(Number(order.total_amount) * 100)
    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY')
    let paymentReference = `simulated_${order.order_number}`
    let paymentSucceeded = true

    if (stripeKey) {
      const params = new URLSearchParams({
        amount: String(amountInPaise),
        currency: Deno.env.get('CURRENCY') ?? 'inr',
        'automatic_payment_methods[enabled]': 'true',
        'metadata[order_id]': order.id,
        'metadata[user_id]': user.id,
      })
      if (payment_method_id) {
        params.set('payment_method', payment_method_id)
        params.set('confirm', 'true')
      }

      const stripeResponse = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Idempotency-Key': `order_${order.id}`,
        },
        body: params,
      })

      const intent = await stripeResponse.json()
      if (!stripeResponse.ok) {
        return json({ error: intent.error?.message ?? 'Payment failed' }, 402)
      }

      paymentReference = intent.id
      paymentSucceeded = intent.status === 'succeeded' || intent.status === 'requires_capture'

      if (!paymentSucceeded) {
        return json({
          success: false,
          requiresAction: true,
          clientSecret: intent.client_secret,
          payment_intent_id: intent.id,
        })
      }
    }

    // Service-role client bypasses RLS and the customer-facing field guard.
    const adminClient = createClient(supabaseUrl, serviceKey)

    const { error: updateError } = await adminClient
      .from('orders')
      .update({
        payment_status: paymentSucceeded ? 'paid' : 'failed',
        status: paymentSucceeded ? 'confirmed' : 'pending',
        tracking_number: paymentReference,
      })
      .eq('id', order.id)

    if (updateError) return json({ error: updateError.message }, 500)

    return json({
      success: true,
      order_id: order.id,
      order_number: order.order_number,
      payment_reference: paymentReference,
    })
  } catch (error) {
    console.error('process-payment failed:', error)
    return json({ error: error instanceof Error ? error.message : 'Unexpected error' }, 500)
  }
})
