# 🔧 Terminal Update Required - Send Serialized Transactions

## Why This Change?

**Problem:** Solana Pay URLs don't work properly with Phantom mobile wallet - it opens but shows a blank screen.

**Solution:** The Terminal should create the actual Solana transaction, serialize it, and send it to the App Clip via BLE. The App Clip then sends this to Phantom for signing.

## What Changed

### App Clip Side (Already Updated ✅)
- `BLEManager.swift` now expects a `transaction` field in BLE messages
- `PhantomWalletManager.swift` now uses `phantom://v1/signAndSendTransaction` with the serialized transaction
- `ContentView.swift` uses the serialized transaction instead of building a Solana Pay URL

### Terminal Side (Needs Update ⚠️)
The Terminal app needs to:
1. Create a complete Solana USDC transfer transaction
2. Serialize and base58-encode it
3. Send it to the App Clip via BLE

## Terminal Implementation Guide

### Step 1: Install Solana Dependencies

```bash
cd apps/TapXPayTerminal
npm install @solana/web3.js @solana/spl-token bs58
```

### Step 2: Create Transaction Builder

Create a new file `src/services/SolanaTransactionBuilder.ts`:

```typescript
import {
  Connection,
  PublicKey,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddress,
  createTransferInstruction,
} from '@solana/spl-token';
import bs58 from 'bs58';
import CONFIG from '../config';

export class SolanaTransactionBuilder {
  private connection: Connection;

  constructor() {
    this.connection = new Connection(CONFIG.solana.rpcEndpoint, 'confirmed');
  }

  /**
   * Creates a serialized USDC transfer transaction
   * @param amount - Amount in USD (e.g., "25.50")
   * @param customerWalletAddress - Customer's Solana wallet address (from Phantom)
   * @returns Base58-encoded serialized transaction
   */
  async createUSDCTransferTransaction(
    amount: string,
    customerWalletAddress: string
  ): Promise<string> {
    try {
      console.log('🔨 Building Solana transaction...');
      console.log(`   From: ${customerWalletAddress}`);
      console.log(`   To: ${CONFIG.solana.merchantAddress}`);
      console.log(`   Amount: $${amount} USDC`);

      // Convert addresses to PublicKeys
      const fromPubkey = new PublicKey(customerWalletAddress);
      const toPubkey = new PublicKey(CONFIG.solana.merchantAddress);
      const usdcMint = new PublicKey(CONFIG.solana.usdcMintAddress);

      // Convert USD amount to USDC lamports (6 decimals)
      const amountFloat = parseFloat(amount);
      const amountLamports = Math.floor(amountFloat * 1_000_000);

      console.log(`   Lamports: ${amountLamports}`);

      // Get associated token accounts
      const fromTokenAccount = await getAssociatedTokenAddress(
        usdcMint,
        fromPubkey
      );
      
      const toTokenAccount = await getAssociatedTokenAddress(
        usdcMint,
        toPubkey
      );

      console.log(`   From Token Account: ${fromTokenAccount.toString()}`);
      console.log(`   To Token Account: ${toTokenAccount.toString()}`);

      // Create the transfer instruction
      const transferInstruction = createTransferInstruction(
        fromTokenAccount,    // source
        toTokenAccount,      // destination
        fromPubkey,          // owner
        amountLamports       // amount
      );

      // Create transaction
      const transaction = new Transaction().add(transferInstruction);

      // Get recent blockhash
      const { blockhash, lastValidBlockHeight } =
        await this.connection.getLatestBlockhash('finalized');

      transaction.recentBlockhash = blockhash;
      transaction.feePayer = fromPubkey;

      console.log(`   Blockhash: ${blockhash}`);
      console.log(`   Last Valid Block Height: ${lastValidBlockHeight}`);

      // Serialize the transaction
      const serializedTransaction = transaction.serialize({
        requireAllSignatures: false, // Don't require signatures yet
        verifySignatures: false,
      });

      // Encode to base58
      const base58Transaction = bs58.encode(serializedTransaction);

      console.log(`✅ Transaction created: ${base58Transaction.substring(0, 50)}...`);

      return base58Transaction;
    } catch (error) {
      console.error('❌ Failed to create transaction:', error);
      throw error;
    }
  }
}

export default new SolanaTransactionBuilder();
```

### Step 3: Update BLEPeripheralService

In `src/services/BLEPeripheralService.ts`, update the `createTransactionDetails` method:

```typescript
import SolanaTransactionBuilder from './SolanaTransactionBuilder';

// Add this method to BLEPeripheralService class
async createTransactionDetailsWithSerializedTx(
  amount: string,
  description: string,
  customerWalletAddress: string, // Get this from Phantom connection
  invoice?: string
): Promise<TransactionDetails> {
  try {
    // Create the serialized transaction
    const serializedTransaction = await SolanaTransactionBuilder.createUSDCTransferTransaction(
      amount,
      customerWalletAddress
    );

    return {
      amount,
      currency: 'USD',
      cryptoType: 'USDC',
      merchantAddress: CONFIG.solana.merchantAddress,
      usdcMintAddress: CONFIG.solana.usdcMintAddress,
      network: CONFIG.solana.network,
      description,
      invoice: invoice || `INV-${Date.now()}`,
      merchantId: `MERCHANT_${Date.now()}`,
      timestamp: Date.now(),
      transaction: serializedTransaction, // ⭐ NEW: Include serialized transaction
    };
  } catch (error) {
    console.error('Failed to create transaction details:', error);
    throw error;
  }
}
```

### Step 4: Update CryptoScreen

In `src/screens/CryptoScreen.tsx`, update the payment flow:

```typescript
// When user is ready to pay
const handleCryptoPayment = async () => {
  try {
    setPaymentStatus('processing');
    
    // Start BLE advertising
    await BLEPeripheralService.initialize();
    await BLEPeripheralService.startAdvertising();
    
    setPaymentStatus('waiting_for_wallet');
    
    // Wait for wallet to connect
    // When wallet connects, it will provide its public key
    BLEPeripheralService.onWalletConnected(async (walletAddress: string) => {
      console.log('📱 Wallet connected:', walletAddress);
      
      // Create transaction with wallet address
      const txDetails = await BLEPeripheralService.createTransactionDetailsWithSerializedTx(
        amount.toString(),
        description || 'Payment',
        walletAddress, // Customer's wallet address from Phantom
        `INV-${Date.now()}`
      );
      
      // Send to wallet
      await BLEPeripheralService.sendTransactionDetails(txDetails);
      
      setPaymentStatus('sent_to_wallet');
    });
    
    // Wait for signed transaction
    BLEPeripheralService.onPaymentConfirmed(async (confirmation) => {
      console.log('✅ Payment confirmed:', confirmation);
      
      if (confirmation.transactionSignature) {
        // Verify the transaction on-chain
        const verified = await verifyTransaction(confirmation.transactionSignature);
        
        if (verified) {
          setPaymentStatus('confirmed');
          setTransactionSignature(confirmation.transactionSignature);
        } else {
          setPaymentStatus('failed');
        }
      }
    });
    
  } catch (error) {
    console.error('Payment error:', error);
    setPaymentStatus('failed');
  }
};
```

## The New Flow

```
┌──────────────┐                                    ┌──────────────┐
│   Terminal   │                                    │   App Clip   │
└──────┬───────┘                                    └──────┬───────┘
       │                                                   │
       │ 1. Start BLE advertising                         │
       │    with merchant address                         │
       │◄──────────────────────────────────────────────────┤
       │                                                   │ 2. Connect
       │                                                   │
       │ 3. Request customer wallet address                │
       │──────────────────────────────────────────────────►│
       │                                                   │
       │◄──────────────────────────────────────────────────┤ 4. Send wallet
       │    "customer_address": "ABC123..."                 │    address
       │                                                   │
       │ 5. Build Solana transaction                      │
       │    - Create SPL transfer instruction             │
       │    - Add recent blockhash                        │
       │    - Serialize & base58 encode                   │
       │                                                   │
       │ 6. Send transaction details via BLE              │
       │──────────────────────────────────────────────────►│
       │    {                                              │
       │      amount: "25.00",                             │
       │      invoice: "INV-001",                          │
       │      transaction: "AQbYSdF..."  ← serialized TX   │
       │    }                                              │
       │                                                   │
       │                                                   │ 7. Open Phantom
       │                                                   │    with transaction
       │                                                   │
       │                                                   │ 8. User signs
       │                                                   │    in Phantom
       │                                                   │
       │ 9. Receive signature via BLE                     │
       │◄──────────────────────────────────────────────────┤
       │    {                                              │
       │      status: "confirmed",                         │
       │      transactionSignature: "5Fusq..."             │
       │    }                                              │
       │                                                   │
       │ 10. Verify on Solana blockchain                  │
       │     (transaction already submitted by Phantom)   │
       │                                                   │
       ▼ 11. Show success ✅                              ▼
```

## Key Differences from Old Approach

### ❌ Old Way (Didn't Work)
- App Clip built Solana Pay URL (`solana:ADDRESS?amount=X...`)
- Sent to Phantom via `phantom://v1/browse/...`
- Phantom showed blank screen (doesn't support this)

### ✅ New Way (Proper)
- Terminal builds actual Solana transaction
- Serializes and base58-encodes it
- Sends via BLE to App Clip
- App Clip sends to Phantom via `phantom://v1/signAndSendTransaction?payload=...`
- Phantom shows transaction review and signs it

## Testing the Update

### 1. Update Terminal Code
- Add the transaction builder
- Update BLE service to send serialized transactions
- Update CryptoScreen to request wallet address

### 2. Test Flow
```bash
# Terminal side
1. Enter amount: $5.00
2. Navigate to Crypto Payment
3. Start advertising

# App Clip side
4. Tap NFC tag
5. App Clip connects
6. App Clip sends wallet address to Terminal
7. Terminal creates and sends transaction
8. App Clip opens Phantom
9. Phantom shows transaction preview
10. User approves
11. Signature returned to Terminal
```

### 3. Verify in Console
**Terminal logs:**
```
🔨 Building Solana transaction...
✅ Transaction created: AQbYSdF...
📤 Sending transaction to wallet via BLE
```

**App Clip logs:**
```
📥 Received transaction from terminal
💳 Opening Phantom with serialized transaction
✅ Opened Phantom wallet
🔙 Received callback from Phantom
✅ Transaction signature received: 5Fusq...
```

## Important Notes

1. **Customer Wallet Address**: The Terminal needs to get the customer's wallet address. This can be:
   - Sent by App Clip when it first connects
   - Requested by Terminal via BLE
   - For now, you could hardcode a test wallet address

2. **Network**: Make sure Terminal is using **devnet** for testing

3. **Blockhash**: The transaction must have a recent blockhash, which expires after ~60 seconds. Build the transaction right before sending it.

4. **Error Handling**: If transaction building fails, handle it gracefully and show error to user

## Next Steps

1. ✅ App Clip is ready (already updated)
2. ⚠️ Update Terminal to build and send transactions
3. ⚠️ Test end-to-end flow
4. ⚠️ Add proper wallet address exchange via BLE
5. ⚠️ Add transaction verification on Terminal side

## Questions?

If you encounter issues:
1. Check that Solana dependencies are installed
2. Verify the transaction builder console logs
3. Check BLE transmission is working
4. Verify Phantom opens (check console for deep link URL)
5. Look for Phantom callback in App Clip logs

