# 🔵 TapXPay Terminal - BLE Peripheral Setup Guide

## 🎯 Overview

Your Terminal app needs to act as a **BLE Peripheral** (server) that:
1. Advertises the TapXPay service
2. Sends transaction details to connected wallets
3. Receives payment confirmations
4. Processes blockchain transactions

---

## ✅ Current Setup

### UUIDs (Already Defined):
```typescript
Service UUID:                00001234-0000-1000-8000-00805f9b34fb
Payment Request Char UUID:   00001235-0000-1000-8000-00805f9b34fb
Payment Response Char UUID:  00001236-0000-1000-8000-00805f9b34fb
```

### BLE Service Files:
- `/src/services/BLEService.ts` - Central (client) mode
- `/src/services/BLEPeripheralService.ts` - Peripheral (server) mode ← **USE THIS**

---

## 🔧 Integration Steps

### Step 1: Update BLEPeripheralService

You need to add a method to **send transaction details** to the connected wallet:

```typescript
// In BLEPeripheralService.ts

async sendTransactionDetails(txDetails: {
  amount: string;
  invoice: string;
  description: string;
  merchantName?: string;
  currency?: string;
}) {
  if (!this.connectedDevice) {
    throw new Error('No wallet connected');
  }

  const transactionData = {
    amount: txDetails.amount,
    invoice: txDetails.invoice,
    description: txDetails.description,
    merchantName: txDetails.merchantName || 'TapXPay Merchant',
    currency: txDetails.currency || 'USD',
    merchantAddress: CONFIG.solana.merchantAddress,
    timestamp: Date.now(),
  };

  // Convert to JSON bytes
  const jsonString = JSON.stringify(transactionData);
  const bytes = Buffer.from(jsonString, 'utf8');

  // Send via Payment Request Characteristic (0x1235)
  await this.manager.writeCharacteristicWithResponseForDevice(
    this.connectedDevice.id,
    TAPXPAY_SERVICE_UUID,
    PAYMENT_REQUEST_CHARACTERISTIC_UUID,
    bytes.toString('base64')
  );

  console.log('📤 Sent transaction details to wallet:', transactionData);
}
```

### Step 2: Listen for Payment Confirmations

Add a method to handle incoming payment confirmations:

```typescript
// In BLEPeripheralService.ts

private setupCharacteristicMonitoring() {
  // Monitor Payment Response Characteristic (0x1236)
  this.manager.monitorCharacteristicForDevice(
    this.connectedDevice!.id,
    TAPXPAY_SERVICE_UUID,
    PAYMENT_RESPONSE_CHARACTERISTIC_UUID,
    (error, characteristic) => {
      if (error) {
        console.error('❌ Characteristic monitoring error:', error);
        return;
      }

      if (characteristic?.value) {
        const decoded = Buffer.from(characteristic.value, 'base64').toString('utf8');
        const paymentConfirmation = JSON.parse(decoded);
        
        console.log('✅ Received payment confirmation:', paymentConfirmation);
        
        // Trigger callback
        if (this.onPaymentConfirmedCallback) {
          this.onPaymentConfirmedCallback(paymentConfirmation);
        }
      }
    }
  );
}

// Callback setter
private onPaymentConfirmedCallback: ((data: any) => void) | null = null;

onPaymentConfirmed(callback: (data: any) => void) {
  this.onPaymentConfirmedCallback = callback;
}
```

### Step 3: Update CryptoScreen.tsx

In your crypto payment screen, integrate the BLE peripheral:

```typescript
// In CryptoScreen.tsx

import BLEPeripheralService from '../services/BLEPeripheralService';

const CryptoScreen = () => {
  const [bleStatus, setBleStatus] = useState('disconnected');
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null);
  
  useEffect(() => {
    // Start advertising when screen loads
    startBLEPeripheral();
    
    return () => {
      // Stop advertising when screen unmounts
      BLEPeripheralService.stopAdvertising();
    };
  }, []);
  
  const startBLEPeripheral = async () => {
    try {
      setBleStatus('advertising');
      
      // Start advertising
      await BLEPeripheralService.startAdvertising({
        merchantAddress: CONFIG.solana.merchantAddress,
        merchantName: 'Your Store Name',
      });
      
      // Listen for connections
      BLEPeripheralService.onConnectionStateChanged((connected, deviceId) => {
        if (connected) {
          setBleStatus('connected');
          setConnectedWallet(deviceId);
          console.log('✅ Wallet connected:', deviceId);
          
          // Send transaction details immediately
          sendTransactionToWallet();
        } else {
          setBleStatus('disconnected');
          setConnectedWallet(null);
          console.log('❌ Wallet disconnected');
        }
      });
      
      // Listen for payment confirmations
      BLEPeripheralService.onPaymentConfirmed((confirmation) => {
        console.log('💳 Payment confirmed by wallet!', confirmation);
        processBlockchainTransaction(confirmation);
      });
      
    } catch (error) {
      console.error('Failed to start BLE peripheral:', error);
      setBleStatus('error');
    }
  };
  
  const sendTransactionToWallet = async () => {
    try {
      await BLEPeripheralService.sendTransactionDetails({
        amount: totalAmount.toFixed(2),
        invoice: generateInvoiceNumber(),
        description: getCartDescription(),
        merchantName: 'Your Store Name',
        currency: 'USD',
      });
      
      console.log('✅ Transaction details sent to wallet');
    } catch (error) {
      console.error('Failed to send transaction:', error);
    }
  };
  
  const processBlockchainTransaction = async (confirmation: any) => {
    try {
      // Create Solana transaction
      const transaction = await createSolanaTransaction({
        from: confirmation.customerAddress,
        to: CONFIG.solana.merchantAddress,
        amount: totalAmount,
        usdcMint: CONFIG.solana.usdcMintAddress,
      });
      
      // Sign and submit
      const signature = await submitTransaction(transaction);
      
      console.log('✅ Transaction submitted:', signature);
      
      // Show success
      navigation.navigate('Success', {
        transactionSignature: signature,
        amount: totalAmount,
      });
      
    } catch (error) {
      console.error('Transaction failed:', error);
      // Show error
    }
  };
  
  return (
    <View>
      {/* BLE Status Indicator */}
      <View style={styles.bleStatus}>
        {bleStatus === 'advertising' && (
          <>
            <ActivityIndicator size="small" />
            <Text>Waiting for wallet...</Text>
          </>
        )}
        {bleStatus === 'connected' && (
          <>
            <Icon name="bluetooth-connected" color="green" />
            <Text>Wallet connected ✅</Text>
          </>
        )}
      </View>
      
      {/* Amount, items, etc. */}
      {/* ... */}
    </View>
  );
};
```

---

## 📊 Complete Flow

```
┌─────────────────────────────────────────────────────────────┐
│ TERMINAL APP (Peripheral)      │    APP CLIP (Central)      │
├─────────────────────────────────┼────────────────────────────┤
│                                 │                            │
│ 1. Start BLE Advertising ──────────────────────────────────> │
│    "TapXPay Terminal Ready"     │                            │
│                                 │                            │
│                                 │ 2. Customer taps NFC tag   │
│                                 │    App Clip launches       │
│                                 │                            │
│ <────────────────────────────── │ 3. App Clip scans & finds  │
│    Wallet requests connection   │    terminal                │
│                                 │                            │
│ 4. Accept connection ───────────────────────────────────────> │
│                                 │    Connected! ✅           │
│                                 │                            │
│ 5. Send TX Details ─────────────────────────────────────────> │
│    {amount, invoice, desc}      │                            │
│                                 │ 6. Display to customer     │
│                                 │    Customer reviews        │
│                                 │                            │
│ <────────────────────────────── │ 7. Customer taps "Confirm" │
│    Receive confirmation         │    Send confirmation       │
│                                 │                            │
│ 8. Process Blockchain TX        │                            │
│    - Create Solana transaction  │                            │
│    - Sign with merchant wallet  │                            │
│    - Submit to network          │                            │
│                                 │                            │
│ 9. Show success ────────────────────────────────────────────> │
│    Transaction complete! ✅     │    Show success ✅          │
│                                 │                            │
└─────────────────────────────────────────────────────────────┘
```

---

## 🧪 Testing Checklist

### 1. Start Terminal App:
- [ ] Opens crypto payment screen
- [ ] Starts BLE advertising
- [ ] Shows "Waiting for wallet..." status

### 2. Generate NFC Tag:
- [ ] URL format: `https://...ngrok.../merchant/{solana_address}`
- [ ] No amount in URL
- [ ] QR code generated

### 3. Tap NFC with iPhone:
- [ ] App Clip launches
- [ ] Shows "Searching for terminal..."
- [ ] Connects within 5 seconds
- [ ] Shows "Connected to merchant" ✅

### 4. Transaction Details:
- [ ] Terminal sends TX details
- [ ] App Clip receives amount
- [ ] App Clip receives invoice
- [ ] App Clip receives description
- [ ] "Confirm Payment" button enabled

### 5. Payment Confirmation:
- [ ] Customer taps "Confirm Payment"
- [ ] App Clip sends confirmation
- [ ] Terminal receives confirmation
- [ ] Terminal processes blockchain TX

### 6. Success:
- [ ] Both apps show success
- [ ] Transaction signature displayed
- [ ] Receipt generated

---

## 🔐 Security Notes

### What the Terminal Must Validate:
1. **Connection**: Only accept connections from legitimate wallets
2. **Transaction**: Verify confirmation matches sent details
3. **Blockchain**: Double-check transaction on-chain

### What the Terminal Must NOT Do:
- ❌ Trust amount from wallet (always use your own amount)
- ❌ Accept confirmations without validation
- ❌ Skip blockchain verification

---

## 📝 Code Snippets

### Generate Invoice Number:
```typescript
const generateInvoiceNumber = (): string => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `INV-${timestamp}-${random}`;
};
```

### Get Cart Description:
```typescript
const getCartDescription = (): string => {
  if (cartItems.length === 1) {
    return cartItems[0].name;
  } else if (cartItems.length === 2) {
    return `${cartItems[0].name} & ${cartItems[1].name}`;
  } else {
    return `${cartItems.length} items`;
  }
};
```

### Create Solana Transaction:
```typescript
import { 
  Connection, 
  PublicKey, 
  Transaction, 
  SystemProgram 
} from '@solana/web3.js';
import { 
  getAssociatedTokenAddress, 
  createTransferInstruction 
} from '@solana/spl-token';

const createSolanaTransaction = async ({
  from,
  to,
  amount,
  usdcMint,
}: {
  from: string;
  to: string;
  amount: number;
  usdcMint: string;
}) => {
  const connection = new Connection(CONFIG.solana.rpcEndpoint);
  
  const fromPubkey = new PublicKey(from);
  const toPubkey = new PublicKey(to);
  const mintPubkey = new PublicKey(usdcMint);
  
  // Get associated token accounts
  const fromTokenAccount = await getAssociatedTokenAddress(mintPubkey, fromPubkey);
  const toTokenAccount = await getAssociatedTokenAddress(mintPubkey, toPubkey);
  
  // Convert amount to lamports (USDC has 6 decimals)
  const amountLamports = Math.floor(amount * 1_000_000);
  
  // Create transfer instruction
  const transferInstruction = createTransferInstruction(
    fromTokenAccount,
    toTokenAccount,
    fromPubkey,
    amountLamports
  );
  
  // Create transaction
  const transaction = new Transaction().add(transferInstruction);
  
  // Get recent blockhash
  const { blockhash } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.feePayer = fromPubkey;
  
  return transaction;
};
```

---

## ⚠️ Common Issues

### Issue 1: App Clip Can't Find Terminal
**Cause**: BLE not advertising properly
**Fix**: Check that `startAdvertising()` is called and Bluetooth is on

### Issue 2: Connection Drops Immediately
**Cause**: Characteristics not properly configured
**Fix**: Ensure both characteristics are added to service

### Issue 3: App Clip Doesn't Receive TX Details
**Cause**: Not writing to correct characteristic
**Fix**: Use Payment Request Characteristic (0x1235) with notifications enabled

### Issue 4: Terminal Doesn't Receive Confirmation
**Cause**: Not monitoring Payment Response Characteristic
**Fix**: Call `monitorCharacteristicForDevice()` on characteristic 0x1236

---

## 🎯 Next Steps

1. **Update BLEPeripheralService** with new methods
2. **Integrate into CryptoScreen** 
3. **Test with App Clip** using NFC tag
4. **Add Solana transaction processing**
5. **Test end-to-end payment flow**

---

## 📱 iOS Permissions

Make sure your Terminal app's `Info.plist` has:

```xml
<key>NSBluetoothPeripheralUsageDescription</key>
<string>TapXPay needs Bluetooth to communicate with customer wallets.</string>
<key>NSBluetoothAlwaysUsageDescription</key>
<string>TapXPay needs Bluetooth to accept payments.</string>
```

---

## 🎉 Summary

**Your Terminal app will:**
1. ✅ Advertise as BLE peripheral
2. ✅ Accept wallet connections
3. ✅ Send transaction details
4. ✅ Receive payment confirmations
5. ✅ Process blockchain transactions
6. ✅ Show success/error states

**The App Clip will:**
1. ✅ Scan for your terminal
2. ✅ Connect automatically
3. ✅ Receive transaction details
4. ✅ Display to customer
5. ✅ Send confirmation
6. ✅ Show success

**Ready to integrate! 🚀**

