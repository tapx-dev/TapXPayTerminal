# 🚀 Quick Integration Guide - Add Serialized Transactions

## Step 1: Install Dependencies

```bash
cd apps/TapXPayTerminal
npm install @solana/web3.js@^1.95.8 @solana/spl-token@^0.4.8 bs58@^6.0.0
```

## Step 2: Files Already Created ✅

- ✅ `src/services/SolanaTransactionBuilder.ts` - Transaction builder service
- ✅ `package.json` - Updated with Solana dependencies

## Step 3: Update CryptoScreen.tsx

Add the import at the top:

```typescript
import SolanaTransactionBuilder from '../services/SolanaTransactionBuilder';
```

Then update the `startBLEAdvertising` function around line 57:

```typescript
const startBLEAdvertising = async () => {
  setPaymentStatus('preparing');

  try {
    // For testing, use a hardcoded customer wallet address
    // In production, this would come from the wallet when it connects
    const TEST_CUSTOMER_WALLET = 'YOUR_TEST_WALLET_ADDRESS_HERE';
    // Or for now, use the merchant address to test (sending to yourself)
    const customerWallet = TEST_CUSTOMER_WALLET || CONFIG.solana.merchantAddress;

    console.log('🔨 Building transaction...');

    // Create the serialized transaction
    const serializedTransaction = await SolanaTransactionBuilder.createUSDCTransferTransaction(
      amount.toString(),
      customerWallet,
      `INV-${Date.now()}`
    );

    console.log('✅ Transaction built, creating BLE details...');

    // Create transaction details WITH the serialized transaction
    const txDetails = {
      ...BLEPeripheralService.createTransactionDetails(
        amount.toString(),
        'USDC Payment via TapXPay',
        `INV-${Date.now()}`
      ),
      transaction: serializedTransaction, // ⭐ Add the serialized transaction
    };

    setTransactionDetails(txDetails);

    // Start advertising
    const success = await BLEPeripheralService.startAdvertising(txDetails);

    if (success) {
      setPaymentStatus('advertising');
      console.log('✅ Ready for wallet connection');
      console.log('   Transaction included in BLE advertisement');
    } else {
      setPaymentStatus('failed');
      setErrorMessage('Failed to start BLE advertising');
    }
  } catch (error: any) {
    console.error('Error starting BLE:', error);
    setPaymentStatus('failed');
    setErrorMessage(error.message || 'Failed to initialize payment');
  }
};
```

## Step 4: Add Transaction Verification

Update the `handlePaymentConfirmation` function to verify the transaction:

```typescript
const handlePaymentConfirmation = async (confirmation: PaymentConfirmation) => {
  console.log('Payment confirmation received:', confirmation);

  switch (confirmation.status) {
    case 'confirmed':
      setPaymentStatus('processing');
      
      // Verify the transaction on-chain if signature provided
      if (confirmation.transactionSignature) {
        console.log('🔍 Verifying transaction on-chain...');
        
        try {
          const isVerified = await SolanaTransactionBuilder.verifyTransaction(
            confirmation.transactionSignature
          );
          
          if (isVerified) {
            console.log('✅ Transaction verified on-chain!');
            setPaymentStatus('success');
            setTransactionSignature(confirmation.transactionSignature);
            
            // Show success and navigate back after delay
            setTimeout(() => {
              navigation.goBack();
            }, 3000);
          } else {
            console.log('⚠️ Transaction not yet confirmed, will retry...');
            // In production, implement retry logic here
          }
        } catch (error) {
          console.error('❌ Verification failed:', error);
          setPaymentStatus('failed');
          setErrorMessage('Transaction verification failed');
        }
      }
      break;

    case 'completed':
      setPaymentStatus('success');
      if (confirmation.transactionSignature) {
        setTransactionSignature(confirmation.transactionSignature);
      }
      setTimeout(() => {
        navigation.goBack();
      }, 3000);
      break;

    case 'cancelled':
      setPaymentStatus('failed');
      setErrorMessage('Payment cancelled by user');
      break;

    case 'failed':
      setPaymentStatus('failed');
      setErrorMessage(confirmation.error || 'Payment failed');
      break;
  }
};
```

## Step 5: Testing

### A. Get a Test Wallet Address

1. Open Phantom wallet on your phone
2. Tap your wallet address at the top
3. Tap "Copy Address"
4. Replace `YOUR_TEST_WALLET_ADDRESS_HERE` with your address

Example:
```typescript
const TEST_CUSTOMER_WALLET = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRu8GJDYn';
```

### B. Test the Flow

```bash
# 1. Install dependencies
cd apps/TapXPayTerminal
npm install

# 2. Run the app
npm run android
```

### C. Check Console Logs

You should see:
```
🔨 Building Solana USDC transfer transaction...
   From: 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRu8GJDYn
   To: 6Ugs7awwzbmp9omXDjeF56DyaypnXf6Gjnv7tAjrondN
   Amount: $5.00 USDC
   Amount in lamports: 5000000
   From Token Account: ...
   To Token Account: ...
   Blockhash: abc123...
✅ Transaction built successfully: AQbYSd...
✅ Ready for wallet connection
   Transaction included in BLE advertisement
```

## Step 6: Test End-to-End

1. **Terminal**: Enter amount ($5.00), navigate to Crypto Payment
2. **App Clip**: Tap NFC tag, connect via BLE
3. **App Clip**: Should receive transaction, open Phantom
4. **Phantom**: Should show transaction review (not blank screen!)
5. **User**: Approve transaction
6. **App Clip**: Send signature back to Terminal
7. **Terminal**: Verify transaction on-chain
8. **Both**: Show success! ✅

## Troubleshooting

### Error: "Invalid customer wallet address"
- Make sure you're using a real Solana wallet address
- Check it's base58 encoded (no special characters)

### Error: "Transaction creation failed"
- Check your internet connection (needs to fetch blockhash)
- Verify RPC endpoint is accessible: `https://api.devnet.solana.com`

### Error: "Failed to get associated token address"
- Make sure the wallet has a USDC token account
- On devnet, you may need to create it first

### Phantom shows blank screen
- Check console logs in App Clip
- Verify the serialized transaction was received
- Check the Phantom deep link URL in logs

## Next Steps

### 1. Dynamic Wallet Address (Recommended)

Instead of hardcoding, get the wallet address from the App Clip when it connects:

```typescript
// In CryptoScreen.tsx
BLEPeripheralService.onClientConnected(async (walletAddress?: string) => {
  console.log('📱 Wallet connected with address:', walletAddress);
  
  if (walletAddress) {
    // Build transaction with the actual customer wallet
    const serializedTransaction = await SolanaTransactionBuilder.createUSDCTransferTransaction(
      amount.toString(),
      walletAddress,
      `INV-${Date.now()}`
    );
    
    // Update transaction details and send to wallet
    const txDetails = {
      ...transactionDetails,
      transaction: serializedTransaction,
    };
    
    await BLEPeripheralService.sendTransactionDetailsToWallet(txDetails);
  }
});
```

### 2. Add Wallet Address Exchange via BLE

Update BLEPeripheralService to:
1. Request wallet address from App Clip on connection
2. Build transaction with actual customer address
3. Send transaction to App Clip

### 3. Production Checklist

- [ ] Switch to mainnet (`network: 'mainnet-beta'`)
- [ ] Add proper error handling and retries
- [ ] Implement transaction timeout logic
- [ ] Add loading states for transaction building
- [ ] Test with real USDC amounts
- [ ] Add transaction history tracking

## Quick Reference

**Transaction Flow:**
```
Terminal creates TX → Serializes → Sends via BLE → App Clip → Phantom → Signs → Returns signature → Terminal verifies
```

**Key Functions:**
- `SolanaTransactionBuilder.createUSDCTransferTransaction()` - Creates serialized transaction
- `SolanaTransactionBuilder.verifyTransaction()` - Verifies on-chain
- `BLEPeripheralService.startAdvertising()` - Starts BLE with transaction
- `BLEPeripheralService.sendTransactionDetailsToWallet()` - Sends to App Clip

**Important Notes:**
- Transaction blockhash expires in ~60 seconds
- Build transaction right before sending
- Always verify signature on-chain before marking complete
- Test on devnet first!

