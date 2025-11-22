# Android Disconnect Crash Fix

## Problem
The Android app was crashing when disconnecting from BLE devices. This happened both in:
- **BLEService.ts** (Central mode - when connecting to wallets)
- **BLEPeripheralService.ts** (Peripheral mode - when advertising and connecting to App Clips)

## Root Causes

### 1. **Monitoring Subscriptions Not Cleaned Up**
The BLE libraries create monitoring subscriptions that continuously listen for characteristic changes. If these subscriptions aren't explicitly removed before disconnecting, they continue trying to access disconnected devices, causing crashes.

### 2. **Missing Error Handling**
The original `disconnect()` methods had minimal error handling. If disconnection failed or the device was already disconnected, exceptions would propagate up and crash the app.

### 3. **No Cleanup Order**
Proper BLE cleanup requires a specific order:
1. Stop monitoring subscriptions
2. Disconnect from device
3. Clear references
4. Stop scanning/advertising

The original code didn't follow this order, causing race conditions.

### 4. **Async Operations Not Properly Awaited**
The `disconnect()` and `destroy()` methods weren't properly async, leading to incomplete cleanup before the app state changed.

## Solutions Implemented

### BLEService.ts Changes

#### 1. Added Monitoring Subscription Tracking (Line 33)
```typescript
private monitorSubscription: any = null;
```

#### 2. Store Subscription Reference (Lines 326-371)
```typescript
private monitorPaymentResponse(): void {
  // Store the subscription so we can clean it up later
  this.monitorSubscription = this.connectedDevice.monitorCharacteristicForService(
    TAPXPAY_SERVICE_UUID,
    PAYMENT_RESPONSE_CHARACTERISTIC_UUID,
    (error, characteristic) => {
      // ... monitoring logic
    }
  );
}
```

#### 3. Enhanced Disconnect with Proper Cleanup (Lines 381-420)
```typescript
async disconnect(): Promise<void> {
  console.log('🔌 Disconnecting from device...');
  
  try {
    // Step 1: Clean up monitoring subscription FIRST
    if (this.monitorSubscription) {
      this.monitorSubscription.remove();
      this.monitorSubscription = null;
    }

    // Step 2: Disconnect from device
    if (this.connectedDevice) {
      try {
        await this.connectedDevice.cancelConnection();
      } catch (disconnectError) {
        // Device may already be disconnected - this is fine
        console.log('ℹ️ Device already disconnected');
      }
      this.connectedDevice = null;
    }

    // Step 3: Clear callbacks
    this.onPaymentResponseCallback = null;
    
  } catch (error) {
    // Still clear references to prevent further issues
    this.connectedDevice = null;
    this.monitorSubscription = null;
  }
}
```

#### 4. Made destroy() Async (Lines 422-437)
```typescript
async destroy(): Promise<void> {
  // Stop scanning first
  this.stopScanning();
  
  // Disconnect from device (awaited)
  await this.disconnect();
  
  // Destroy manager
  this.manager.destroy();
}
```

### BLEPeripheralService.ts Changes

#### 1. Added Payment Monitor Subscription Tracking (Line 51)
```typescript
private paymentMonitorSubscription: any = null;
```

#### 2. Store Monitor Subscription (Lines 401-448)
```typescript
private async listenForPaymentConfirmation(device: any): Promise<void> {
  // Store subscription for cleanup
  this.paymentMonitorSubscription = paymentResponseChar.monitor((error, characteristic) => {
    // ... monitoring logic
  });
}
```

#### 3. Complete stopAdvertising() Rewrite (Lines 452-503)
```typescript
async stopAdvertising(): Promise<void> {
  console.log('🛑 Stopping BLE peripheral service...');
  
  try {
    // Step 1: Stop advertising
    if (this.isAdvertising) {
      try {
        await BleAdvertiser.stopBroadcast();
        this.isAdvertising = false;
      } catch (error) {
        console.log('ℹ️ Error stopping advertising (may already be stopped)');
        this.isAdvertising = false;
      }
    }

    // Step 2: Stop scanning
    this.stopScanningForWallet();

    // Step 3: Clean up monitoring subscription
    if (this.paymentMonitorSubscription) {
      try {
        this.paymentMonitorSubscription.remove();
        this.paymentMonitorSubscription = null;
      } catch (error) {
        this.paymentMonitorSubscription = null;
      }
    }

    // Step 4: Disconnect from wallet
    if (this.connectedWalletDevice) {
      try {
        await this.connectedWalletDevice.cancelConnection();
      } catch (error) {
        console.log('ℹ️ Wallet already disconnected');
      }
      this.connectedWalletDevice = null;
      this.isConnecting = false;
    }

    // Step 5: Clear transaction
    this.currentTransaction = null;
    
  } catch (error) {
    // Still clean up state to prevent issues
    this.isAdvertising = false;
    this.isScanning = false;
    this.isConnecting = false;
    this.connectedWalletDevice = null;
    this.currentTransaction = null;
    this.paymentMonitorSubscription = null;
  }
}
```

#### 4. Enhanced destroy() Method (Lines 561-576)
```typescript
async destroy(): Promise<void> {
  // Stop everything
  await this.stopAdvertising();
  
  // Clear callbacks
  this.onPaymentConfirmedCallback = null;
  this.onClientConnectedCallback = null;
  
  // Destroy manager
  this.manager.destroy();
}
```

## Key Improvements

### 1. **Proper Cleanup Order**
```
1. Stop monitoring subscriptions
2. Stop advertising/scanning
3. Disconnect devices
4. Clear callbacks and references
5. Destroy manager
```

### 2. **Comprehensive Error Handling**
Every operation is wrapped in try-catch blocks. Even if one step fails, cleanup continues.

### 3. **Graceful Handling of Already-Disconnected Devices**
The code recognizes that devices may already be disconnected and doesn't crash when this happens.

### 4. **Better Logging**
Added detailed console logs to track the cleanup process for debugging.

### 5. **State Safety**
In the catch blocks, all state is cleared to prevent the app from getting into an inconsistent state.

## Testing Recommendations

### Test Scenarios:
1. **Normal Disconnect**
   - Connect to device
   - Manually disconnect
   - Should disconnect cleanly without crash

2. **Device Already Disconnected**
   - Connect to device
   - Kill the other device (turn off Bluetooth)
   - Try to disconnect
   - Should handle gracefully without crash

3. **Rapid Reconnection**
   - Connect, disconnect, connect again quickly
   - Should work without issues

4. **Background/Foreground**
   - Connect to device
   - Put app in background
   - Bring to foreground
   - Disconnect
   - Should handle gracefully

5. **App Close**
   - Connect to device
   - Close the app (swipe away)
   - Should clean up properly

## Expected Behavior After Fix

✅ **No crashes** on disconnect
✅ **Clean console logs** showing the cleanup process
✅ **Graceful handling** of already-disconnected devices
✅ **Proper state cleanup** preventing memory leaks
✅ **Fast reconnection** without stale state

## Files Modified
- `/apps/TapXPayTerminal/src/services/BLEService.ts`
- `/apps/TapXPayTerminal/src/services/BLEPeripheralService.ts`

## Related Issues
- Fixes Android app crashes on BLE disconnect
- Prevents memory leaks from uncleaned subscriptions
- Improves reconnection reliability

