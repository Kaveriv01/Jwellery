const Stripe = require('stripe');

let stripeInstance = null;

const getStripe = () => {
  if (!stripeInstance) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('Stripe secret key (STRIPE_SECRET_KEY) is not configured.');
    }
    stripeInstance = Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return stripeInstance;
};

/**
 * Lazy Stripe proxy so server startup does not fail when Stripe keys are omitted.
 */
module.exports = new Proxy(
  {},
  {
    get(_target, prop) {
      return getStripe()[prop];
    },
  }
);
