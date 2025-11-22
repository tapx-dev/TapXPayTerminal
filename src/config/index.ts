/**
 * Global configuration for TapXPay
 */

export const CONFIG = {
  // Solana Payment Configuration
  solana: {
    // Merchant wallet address for receiving payments
    merchantAddress: '6Ugs7awwzbmp9omXDjeF56DyaypnXf6Gjnv7tAjrondN',
    
    // USDC Token Mint Address on Solana Mainnet
    usdcMintAddress: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    
    // Network configuration
    network: 'devnet', // or 'devnet' for testing
    rpcEndpoint: 'https://api.devnet.solana.com',
  },

  // Payment Methods
  supportedPaymentMethods: {
    card: true,
    crypto: {
      usdc: true,
      sol: false, // Coming soon
      eth: false, // Coming soon
    },
  },

  // App Configuration
  app: {
    name: 'TapXPay',
    brandName: 'Tap X',
  },
};

export default CONFIG;

