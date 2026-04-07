import Stripe from 'stripe';
import fs from 'fs';
import path from 'path';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
});

async function main() {
  console.log('Creating NexTxAI Monthly Subscriptions Product...');
  const subProduct = await stripe.products.create({
    name: 'NexTxAI Monthly Plans',
    description: 'Monthly recurring subscriptions for NexTxAI',
  });

  const pStarter = await stripe.prices.create({
    product: subProduct.id,
    unit_amount: 299,
    currency: 'usd',
    recurring: { interval: 'month' },
    metadata: { plan: 'starter', credits: '80' },
  });

  const pPro = await stripe.prices.create({
    product: subProduct.id,
    unit_amount: 999,
    currency: 'usd',
    recurring: { interval: 'month' },
    metadata: { plan: 'pro', credits: '300' },
  });

  const pUltimate = await stripe.prices.create({
    product: subProduct.id,
    unit_amount: 1499,
    currency: 'usd',
    recurring: { interval: 'month' },
    metadata: { plan: 'ultimate', credits: '700' },
  });

  console.log('Creating NexTxAI Credit Add-ons Product...');
  const addonProduct = await stripe.products.create({
    name: 'NexTxAI Credit Add-ons',
    description: 'One-time credit top-ups for NexTxAI',
  });

  const pAddon100 = await stripe.prices.create({
    product: addonProduct.id,
    unit_amount: 499,
    currency: 'usd',
    metadata: { addon: 'true', credits: '100' },
  });

  const pAddon250 = await stripe.prices.create({
    product: addonProduct.id,
    unit_amount: 999,
    currency: 'usd',
    metadata: { addon: 'true', credits: '250' },
  });

  const pAddon500 = await stripe.prices.create({
    product: addonProduct.id,
    unit_amount: 1899,
    currency: 'usd',
    metadata: { addon: 'true', credits: '500' },
  });

  console.log('Prices generated successfully!');
  
  const envPath = path.resolve('.env.local');
  let envContent = fs.readFileSync(envPath, 'utf8');

  // Replace STRIPE_PRICE_STARTER
  envContent = envContent.replace(/STRIPE_PRICE_STARTER=".*"/g, `STRIPE_PRICE_STARTER="${pStarter.id}"`);
  envContent = envContent.replace(/NEXT_PUBLIC_STRIPE_PRICE_STARTER=".*"/g, `NEXT_PUBLIC_STRIPE_PRICE_STARTER="${pStarter.id}"`);
  
  envContent = envContent.replace(/STRIPE_PRICE_PRO=".*"/g, `STRIPE_PRICE_PRO="${pPro.id}"`);
  envContent = envContent.replace(/NEXT_PUBLIC_STRIPE_PRICE_PRO=".*"/g, `NEXT_PUBLIC_STRIPE_PRICE_PRO="${pPro.id}"`);
  
  envContent = envContent.replace(/STRIPE_PRICE_ULTIMATE=".*"/g, `STRIPE_PRICE_ULTIMATE="${pUltimate.id}"`);
  envContent = envContent.replace(/NEXT_PUBLIC_STRIPE_PRICE_ULTIMATE=".*"/g, `NEXT_PUBLIC_STRIPE_PRICE_ULTIMATE="${pUltimate.id}"`);

  envContent = envContent.replace(/STRIPE_PRICE_ADDON_100=".*"/g, `STRIPE_PRICE_ADDON_100="${pAddon100.id}"`);
  envContent = envContent.replace(/STRIPE_PRICE_ADDON_250=".*"/g, `STRIPE_PRICE_ADDON_250="${pAddon250.id}"`);
  envContent = envContent.replace(/STRIPE_PRICE_ADDON_500=".*"/g, `STRIPE_PRICE_ADDON_500="${pAddon500.id}"`);

  fs.writeFileSync(envPath, envContent);
  console.log('.env.local updated successfully with live price IDs!');
}

main().catch(console.error);
