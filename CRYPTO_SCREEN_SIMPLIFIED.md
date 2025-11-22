# Simplified Crypto Payment Screen

## Overview

The CryptoScreen has been simplified to show only:
1. **Logo** - TapXPay branding at the top
2. **Status** - Clear state indicator
3. **Result** - Success or failure message

## Payment States

### 1. Awaiting Connection
```
┌─────────────────────────┐
│                         │
│      [TapX Logo]        │
│                         │
│      [Spinner Icon]     │
│                         │
│  Awaiting Connection    │
│                         │
│ Scanning for customer   │
│      wallet...          │
│                         │
└─────────────────────────┘
```

**What happens:**
- Automatically starts BLE scanning
- Shows spinning loader
- Searches for nearby wallet devices

---

### 2. Awaiting Payment
```
┌─────────────────────────┐
│                         │
│      [TapX Logo]        │
│                         │
│      [Spinner Icon]     │
│                         │
│   Awaiting Payment      │
│                         │
│ Customer wallet         │
│      connected          │
│ Waiting for payment     │
│    confirmation...      │
│                         │
└─────────────────────────┘
```

**What happens:**
- Wallet device successfully connected
- Waiting for customer to open app
- Shows green spinner

---

### 3. Processing Payment
```
┌─────────────────────────┐
│                         │
│      [TapX Logo]        │
│                         │
│      [Spinner Icon]     │
│                         │
│  Processing Payment     │
│                         │
│  Payment request sent   │
│  Processing             │
│    transaction...       │
│                         │
└─────────────────────────┘
```

**What happens:**
- Customer confirmed payment
- Transaction being processed on blockchain
- Shows green spinner

---

### 4. Success ✓
```
┌─────────────────────────┐
│                         │
│      [TapX Logo]        │
│                         │
│     [✓ Green Circle]    │
│                         │
│  Payment Successful!    │
│                         │
│    $10.00 received      │
│                         │
│  TX: 0x123abc...        │
│                         │
│   [New Payment Button]  │
│                         │
└─────────────────────────┘
```

**What happens:**
- Payment completed successfully
- Shows transaction ID
- Provides "New Payment" button
- BLE disconnects automatically

---

### 5. Failed ✕
```
┌─────────────────────────┐
│                         │
│      [TapX Logo]        │
│                         │
│     [✕ Red Circle]      │
│                         │
│   Payment Failed        │
│                         │
│ Transaction could not   │
│    be completed         │
│                         │
│  [Retry] [Cancel]       │
│                         │
└─────────────────────────┘
```

**What happens:**
- Payment failed (declined, timeout, etc.)
- Shows error message
- Provides "Retry" button to try again
- Provides "Cancel" button to return to start

---

## Automatic Flow

The screen now operates **fully automatically**:

1. **User enters screen** → Starts scanning immediately
2. **Wallet detected** → Connects automatically  
3. **Connected** → Sends payment request automatically
4. **Customer confirms** → Processes payment
5. **Result** → Shows success or failure

**No user interaction needed** except:
- Retry on failure
- New payment after success

## Design Changes

### Removed:
- ❌ Manual crypto selection (USDC/SOL/ETH)
- ❌ Amount display
- ❌ Device list
- ❌ Manual scan button
- ❌ Info box
- ❌ "How it works" instructions

### Added:
- ✅ Centered logo display
- ✅ Clear status indicators
- ✅ Large success/failure icons
- ✅ Transaction ID display
- ✅ Simple action buttons

## Technical Details

### State Machine
```
awaiting_connection → awaiting_payment → processing → success
                                                    → failed
```

### Automatic Actions
- **On Mount**: Start BLE scanning
- **On Device Found**: Auto-connect to first device
- **On Connected**: Auto-send payment request
- **On Response**: Show result

### Error Handling
- Bluetooth permission denied → Failed state
- Device connection failed → Failed state  
- Payment declined → Failed state
- Any BLE error → Failed state with message

## Color Scheme

- **Awaiting**: Orange spinner (#FF9800)
- **Processing**: Green spinner (#4CAF50)  
- **Success**: Green circle (#4CAF50)
- **Failed**: Red circle (#F44336)
- **Background**: Black (#000000)
- **Text**: White/Gray

## User Experience

### Merchant Experience
1. Enter amount
2. Select "Crypto" payment
3. Wait for customer to bring device near
4. See success/failure
5. Start new payment

### Customer Experience  
1. Open wallet app
2. Bring device near terminal
3. Confirm payment on screen
4. Done!

## Code Structure

```typescript
// Main state
type PaymentStatus = 
  | 'awaiting_connection'  // Scanning for wallet
  | 'awaiting_payment'     // Connected, waiting for customer
  | 'processing'           // Payment being processed
  | 'success'              // Payment completed
  | 'failed'               // Payment failed

// Automatic flow
useEffect(() => {
  startBLEConnection();  // Auto-start on mount
  return () => cleanup();
}, []);
```

## Benefits

1. **Simpler UX** - Fewer steps, less confusion
2. **Faster** - Automatic connection and sending
3. **Cleaner UI** - Just logo and status
4. **Better Focus** - User knows exactly what's happening
5. **Less Errors** - Fewer manual steps = fewer mistakes

## Testing

Test each state by:
1. **Awaiting Connection**: Open screen, no wallet nearby
2. **Awaiting Payment**: Have wallet nearby but don't confirm
3. **Processing**: Confirm payment on wallet
4. **Success**: Complete payment successfully
5. **Failed**: Decline payment or turn off Bluetooth

