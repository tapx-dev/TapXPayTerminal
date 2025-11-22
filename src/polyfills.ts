/**
 * Polyfills for React Native to support Solana Web3.js
 * 
 * Based on Solana Mobile documentation:
 * https://docs.solanamobile.com/react-native/polyfill-guides/web3-js
 * https://docs.solanamobile.com/react-native/making_rpc_requests
 * 
 * Required for @solana/web3.js to make RPC requests
 */

// 1. Random values (MUST be first - required for Keypair.generate)
import 'react-native-get-random-values';

// 2. URL polyfill (required for Connection to parse RPC endpoints)
import 'react-native-url-polyfill/auto';

// 3. Fetch polyfill (required for RPC requests)
// Using cross-fetch which is React Native compatible
import fetch from 'cross-fetch';

// Polyfill global fetch if not already present
if (typeof global.fetch === 'undefined') {
  (global as any).fetch = fetch;
}

// 4. Buffer polyfill (required for transaction serialization)
import { Buffer } from 'buffer';

// Polyfill global.Buffer
if (typeof global.Buffer === 'undefined') {
  global.Buffer = Buffer;
}

console.log('✅ Solana Web3.js polyfills loaded');
console.log('   Random values: ✓');
console.log('   URL polyfill: ✓');
console.log('   Fetch polyfill (cross-fetch): ✓');
console.log('   Buffer: ✓');
console.log('   Based on: https://docs.solanamobile.com/react-native/overview');
