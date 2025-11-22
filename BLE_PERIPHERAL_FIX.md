# 🔧 TapXPay Terminal - BLE Peripheral Fix

## 🚨 Problem Identified

Your Terminal app is **NOT advertising** as a BLE Peripheral!

The current `BLEPeripheralService.ts` uses `react-native-ble-plx`, which **only supports Central mode** (scanning for devices), not **Peripheral mode** (advertising services).

That's why your App Clip can't find the terminal - **nothing is advertising!**

---

## ✅ Solution: Add BLE Peripheral Support

### Option 1: react-native-ble-advertiser (Recommended)

**Best for Android advertising**

```bash
cd /Users/alexanderskiba/Project/tapxpay/apps/TapXPayTerminal
npm install react-native-ble-advertiser
cd ios && pod install && cd ..
```

**Implementation:**

```typescript
import BleAdvertiser from 'react-native-ble-advertiser';

// Start advertising
BleAdvertiser.setCompanyId(0x004C); // Apple company ID
BleAdvertiser.broadcast(
  TAPXPAY_SERVICE_UUID, // Service UUID
  [
    BleAdvertiser.ADVERTISE_TX_POWER_ULTRA_LOW,
    BleAdvertiser.ADVERTISE_MODE_LOW_POWER,
  ]
)
.then(success => console.log('Advertising started', success))
.catch(error => console.log('Advertising failed', error));

// Stop advertising
BleAdvertiser.stopBroadcast();
```

### Option 2: react-native-ble-peripheral (iOS Only)

**Best for iOS peripheral mode**

```bash
npm install react-native-ble-peripheral
cd ios && pod install && cd ..
```

**Implementation:**

```typescript
import BlePeripheral from 'react-native-ble-peripheral';

// Add service
await BlePeripheral.addService(
  TAPXPAY_SERVICE_UUID,
  true // primary
);

// Add characteristics
await BlePeripheral.addCharacteristicToService(
  TAPXPAY_SERVICE_UUID,
  TX_DETAILS_CHARACTERISTIC_UUID,
  16 | 32, // Read + Notify
  8 // Read permission
);

await BlePeripheral.addCharacteristicToService(
  TAPXPAY_SERVICE_UUID,
  PAYMENT_RESPONSE_CHARACTERISTIC_UUID,
  8, // Write
  16 // Write permission
);

// Start advertising
await BlePeripheral.startAdvertising({
  name: 'TapXPay Terminal',
  serviceUUIDs: [TAPXPAY_SERVICE_UUID],
});
```

### Option 3: Native Modules (Most Control)

Write native Swift/Kotlin code for BLE Peripheral.

---

## 🚀 Quick Fix: Use Option 1 (react-native-ble-advertiser)

This works on both iOS and Android:

### Step 1: Install Package

```bash
cd /Users/alexanderskiba/Project/tapxpay/apps/TapXPayTerminal
npm install react-native-ble-advertiser
npx pod-install
```

### Step 2: Update BLEPeripheralService.ts

```typescript
import BleAdvertiser from 'react-native-ble-advertiser';

class BLEPeripheralService {
  // ... existing code ...

  async startAdvertising(transactionDetails: TransactionDetails): Promise<boolean> {
    try {
      await this.initialize();
      
      this.currentTransaction = transactionDetails;
      console.log('📡 Starting BLE advertising...');

      // Set company ID
      BleAdvertiser.setCompanyId(0x004C); // Apple

      // Start advertising TapXPay service
      const result = await BleAdvertiser.broadcast(
        TAPXPAY_SERVICE_UUID,
        [], // Manufacturer data (empty for now)
        {
          advertiseMode: BleAdvertiser.ADVERTISE_MODE_LOW_LATENCY,
          txPowerLevel: BleAdvertiser.ADVERTISE_TX_POWER_HIGH,
          connectable: true,
          includeDeviceName: true,
        }
      );

      if (result) {
        this.isAdvertising = true;
        console.log('✅ BLE advertising started successfully');
        return true;
      } else {
        console.error('❌ Failed to start advertising');
        return false;
      }
    } catch (error) {
      console.error('❌ Advertising error:', error);
      return false;
    }
  }

  async stopAdvertising(): Promise<void> {
    if (this.isAdvertising) {
      try {
        await BleAdvertiser.stopBroadcast();
        this.isAdvertising = false;
        console.log('📡 BLE advertising stopped');
      } catch (error) {
        console.error('Error stopping advertising:', error);
      }
    }
  }
}
```

### Step 3: Test

```typescript
// In CryptoScreen.tsx
const txDetails = BLEPeripheralService.createTransactionDetails(
  '50.00',
  'Coffee - Medium Latte'
);

await BLEPeripheralService.startAdvertising(txDetails);
```

---

## 🧪 Alternative: Reverse the Flow (Temporary Workaround)

If you can't get Peripheral mode working immediately, **reverse the roles**:

### Current (Not Working):
```
Terminal = Peripheral (advertising) ❌
App Clip = Central (scanning) ✅
```

### Alternative (Will Work):
```
Terminal = Central (scanning) ✅
App Clip = Peripheral (advertising) ❌ (Not supported in App Clips)
```

**This won't work either because App Clips can't advertise!**

---

## ✅ Recommended Path Forward

### Today (30 minutes):
1. Install `react-native-ble-advertiser`
2. Update BLEPeripheralService.ts
3. Test advertising from Terminal
4. Verify App Clip can find it

### This Week:
1. Implement full peripheral characteristics
2. Send transaction details via BLE
3. Receive payment confirmations
4. Test end-to-end flow

---

## 📱 Testing Steps

### 1. Check if Terminal is Advertising

**On your phone (where Terminal runs):**
```
Open Terminal app → Go to Crypto screen
Look for console log: "✅ BLE advertising started successfully"
```

**On iPhone (where App Clip runs):**
```
Tap NFC tag → App Clip launches
Look for: "Searching for merchant terminal..."
Should become: "Connected to merchant" within 5 seconds
```

### 2. Use BLE Scanner App

Download "nRF Connect" or "LightBlue" on another phone:
- Should see device named "TapXPay Terminal"
- Should see service UUID: 00001234-0000-1000-8000-00805f9b34fb

---

## ⚠️ Why This Happened

**react-native-ble-plx** is the most popular BLE library for React Native, but it **ONLY supports Central mode** (scanning and connecting to other devices).

For **Peripheral mode** (advertising and accepting connections), you need:
- A different library
- Or native modules
- Or a BLE bridge service

---

## 🎯 Your Next Steps

Run these commands:

```bash
cd /Users/alexanderskiba/Project/tapxpay/apps/TapXPayTerminal

# Install BLE Advertiser
npm install react-native-ble-advertiser

# Install pods (iOS)
cd ios && pod install && cd ..

# Rebuild app
npm run ios  # or npm run android
```

Then update `BLEPeripheralService.ts` with the code above.

---

## 📚 References

- [react-native-ble-advertiser](https://github.com/vitorpamplona/react-native-ble-advertiser)
- [react-native-ble-peripheral](https://github.com/himelbrand/react-native-ble-peripheral)
- [Core Bluetooth Peripheral Guide](https://developer.apple.com/documentation/corebluetooth/cbperipheralmanager)

---

## ✅ Success Criteria

You'll know it's working when:
1. Terminal app logs: "✅ BLE advertising started"
2. BLE scanner app can see "TapXPay Terminal"
3. App Clip logs: "🔍 Discovered device: TapXPay Terminal"
4. App Clip connects within 5 seconds

**Let's get your Terminal advertising! 🚀**

