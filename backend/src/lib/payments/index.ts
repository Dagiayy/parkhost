import { env } from '../../config/env';
import { PaymentProvider } from './types';
import { MockPaymentProvider } from './mockProvider';

let instance: PaymentProvider | undefined;

/**
 * Selects the provider once at first use, per PAYMENT_PROVIDER. Only "mock" exists
 * today - add a case here (TelebirrProvider, ChapaProvider, ...) when a real gateway is
 * integrated. env.ts already guarantees PAYMENT_PROVIDER can't be "mock" in
 * APP_ENV=production, so this factory never has to re-check that.
 */
export function getPaymentProvider(): PaymentProvider {
  if (!instance) {
    switch (env.PAYMENT_PROVIDER) {
      case 'mock':
        instance = new MockPaymentProvider();
        break;
      case 'telebirr':
      case 'chapa':
      case 'santimpay':
        // Falling through to mock here would silently defeat the point of the
        // APP_ENV=production + PAYMENT_PROVIDER!=mock guard in env.ts - fail loudly instead.
        throw new Error(`PAYMENT_PROVIDER=${env.PAYMENT_PROVIDER} has no implementation yet`);
    }
  }
  if (!instance) {
    throw new Error(`Unknown PAYMENT_PROVIDER: ${env.PAYMENT_PROVIDER}`);
  }
  return instance;
}

export * from './types';
