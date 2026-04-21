import Stripe from 'stripe';
import fs from 'fs';
import path from 'path';



const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
});

async function main() {
  console.log('Creating NexTxAI Annual Subscriptions Product...');
  const subProduct = await stripe.products.create({
    name: 'NexTxAI Annual Plans',
    description: 'Yearly recurring subscriptions for NexTxAI',
  });

  const pStarter = await stripe.prices.create({
    product: subProduct.id,
    unit_amount: 4790, // $47.90
    currency: 'usd',
    recurring: { interval: 'year' },
    metadata: { plan: 'starter', credits: '250', interval: 'annual' }, // updated credits from UI (250/mo equivalent)
  });

  const pPro = await stripe.prices.create({
    product: subProduct.id,
    unit_amount: 9590, // $95.90
    currency: 'usd',
    recurring: { interval: 'year' },
    metadata: { plan: 'pro', credits: '550', interval: 'annual' },
  });

  const pAgency = await stripe.prices.create({
    product: subProduct.id,
    unit_amount: 19190, // $191.90
    currency: 'usd',
    recurring: { interval: 'year' },
    metadata: { plan: 'agency', credits: '1200', interval: 'annual' },
  });

  const pUltimate = await stripe.prices.create({
    product: subProduct.id,
    unit_amount: 38390, // $383.90
    currency: 'usd',
    recurring: { interval: 'year' },
    metadata: { plan: 'ultimate', credits: '2600', interval: 'annual' },
  });

  console.log('Annual Prices generated successfully!');
  
  const envPath = path.resolve('.env.local');
  let envContent = fs.readFileSync(envPath, 'utf8');

  // We append these manually.
  const appendContent = `
# ── Stripe Annual Price IDs ──
STRIPE_PRICE_STARTER_ANNUAL="${pStarter.id}"
STRIPE_PRICE_PRO_ANNUAL="${pPro.id}"
STRIPE_PRICE_AGENCY_ANNUAL="${pAgency.id}"
STRIPE_PRICE_ULTIMATE_ANNUAL="${pUltimate.id}"

NEXT_PUBLIC_STRIPE_PRICE_STARTER_ANNUAL="${pStarter.id}"
NEXT_PUBLIC_STRIPE_PRICE_PRO_ANNUAL="${pPro.id}"
NEXT_PUBLIC_STRIPE_PRICE_AGENCY_ANNUAL="${pAgency.id}"
NEXT_PUBLIC_STRIPE_PRICE_ULTIMATE_ANNUAL="${pUltimate.id}"
`;

  envContent += appendContent;

  fs.writeFileSync(envPath, envContent);
  console.log('.env.local updated successfully with live annual price IDs!');
}

main().catch(console.error);
