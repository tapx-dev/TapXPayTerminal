# BLE Device Discovery Logging Guide

## Overview

The BLEService now includes comprehensive logging to help debug BLE device discovery and connection issues. All logs will appear in the React Native console (Metro bundler or `adb logcat`).

---

## How to View Logs

### Option 1: Metro Bundler Console
When running the app with `npm run android`, logs appear in the terminal running Metro.

### Option 2: Android Logcat (Filtered)
```bash
# Filter for BLE-related logs
adb logcat | grep -E "BLE|Bluetooth|Device|Permission"

# Or use React Native filter
adb logcat | grep ReactNativeJS
```

### Option 3: Android Studio
1. Open Android Studio
2. Click "Logcat" tab at bottom
3. Select your device
4. Filter by "ReactNativeJS"

---

## Log Output Stages

### 1. Initialization
```
⚡ INITIALIZING BLE SERVICE:
  ├─ Platform: android
  └─ Android Version: 30

🔐 REQUESTING BLUETOOTH PERMISSIONS:
  └─ Mode: Android 11 and below (API ≤30)
     ├─ ACCESS_FINE_LOCATION
     └─ ACCESS_COARSE_LOCATION

📋 PERMISSION RESULTS:
  ✅ ACCESS_FINE_LOCATION: granted
  ✅ ACCESS_COARSE_LOCATION: granted

✅ Location permissions granted!

📡 CHECKING BLUETOOTH STATE:
  └─ Current State: PoweredOn

✅ Bluetooth is powered on and ready!
```

### 2. Starting Scan
```
═══════════════════════════════════════════════════
🔍 Starting BLE scan for TapXPay wallets...
Service UUID: 00001234-0000-1000-8000-00805f9b34fb
Scan Mode: TapXPay Service Only
═══════════════════════════════════════════════════
```

### 3. Device Discovery
```
💰 DEVICE DISCOVERED:
  ├─ Name: TapXPay Wallet
  ├─ ID: 12:34:56:78:9A:BC
  ├─ RSSI: -67 dBm
  ├─ Connectable: true
  ├─ Service UUIDs: 00001234-0000-1000-8000-00805f9b34fb
  ├─ Local Name: TapXPay Wallet
  ├─ TxPowerLevel: N/A
  ├─ MTU: N/A
  └─ TapXPay Device: ✅ YES
──────────────────────────────────────────────────

📱 DEVICE DISCOVERED:
  ├─ Name: Unknown
  ├─ ID: AA:BB:CC:DD:EE:FF
  ├─ RSSI: -85 dBm
  ├─ Connectable: true
  ├─ Service UUIDs: None advertised
  ├─ Local Name: N/A
  ├─ TxPowerLevel: N/A
  ├─ MTU: N/A
  └─ TapXPay Device: ❌ NO
──────────────────────────────────────────────────
```

### 4. Device Connection
```
🔗 CONNECTING TO DEVICE:
  ├─ Name: TapXPay Wallet
  ├─ ID: 12:34:56:78:9A:BC
  └─ RSSI: -67 dBm

✅ Connection established!
  └─ Discovering services...

✅ Services discovered!
  └─ Setting up payment monitoring...

✅ Ready to send payment request!
```

### 5. Sending Payment Request
```
💳 SENDING PAYMENT REQUEST:
  ├─ Amount: 10.00 USD
  ├─ Crypto Type: USDC
  ├─ Merchant ID: MERCHANT_1234567890
  ├─ Timestamp: 11/22/2025, 3:45:12 PM
  ├─ Service UUID: 00001234-0000-1000-8000-00805f9b34fb
  ├─ Characteristic UUID: 00001235-0000-1000-8000-00805f9b34fb
  ├─ JSON Size: 245 bytes
  └─ Base64 Size: 328 bytes

✅ Payment request sent successfully!
  └─ Waiting for customer response...
```

### 6. Monitoring Payment Response
```
👀 MONITORING PAYMENT RESPONSE:
  ├─ Service UUID: 00001234-0000-1000-8000-00805f9b34fb
  └─ Characteristic UUID: 00001236-0000-1000-8000-00805f9b34fb

📨 PAYMENT RESPONSE RECEIVED:
  ├─ Raw Value Length: 284 bytes
  ├─ Status: completed
  ├─ Transaction ID: N/A
  ├─ Transaction Signature: 5Xg7h8i9j0k1l2m3n4o5p6q7r8s9t0...
  └─ Error: None

✅ PAYMENT SUCCESSFUL! 🎉
```

---

## Understanding Log Symbols

| Symbol | Meaning |
|--------|---------|
| ⚡ | Initialization |
| 🔐 | Permissions |
| 📡 | Bluetooth State |
| 🔍 | Scanning |
| 💰 | TapXPay Device Found |
| 📱 | Other BLE Device Found |
| 🔗 | Connecting |
| 💳 | Payment Request |
| 👀 | Monitoring |
| 📨 | Payment Response |
| ✅ | Success |
| ❌ | Error/Failed |
| ⚠️  | Warning |
| ⏳ | Waiting |

---

## Important Log Fields

### Device Discovery

**RSSI (Signal Strength)**
- -30 to -60 dBm: Excellent signal (very close)
- -60 to -70 dBm: Good signal (close)
- -70 to -80 dBm: Fair signal (medium distance)
- -80 to -90 dBm: Weak signal (far)
- Below -90 dBm: Very weak (may have connection issues)

**Service UUIDs**
- Should include `00001234-0000-1000-8000-00805f9b34fb` for TapXPay devices
- "None advertised" means device doesn't advertise services (common on iOS)

**Connectable**
- `true`: Device accepts connections
- `false`: Device is advertising only (can't connect)

**TapXPay Device**
- ✅ YES: Device advertising TapXPay service
- ❌ NO: Other BLE device (not a wallet)

---

## Common Issues and What to Look For

### Issue: No Devices Found

**Check logs for:**
```
🔍 Starting BLE scan for TapXPay wallets...
Scan Mode: TapXPay Service Only
```

**Solutions:**
1. Verify wallet app is running and advertising
2. Check wallet is advertising the correct service UUID
3. Try scanning for ALL devices (see below)
4. Ensure devices are close together (< 10 meters)
5. Check Bluetooth is enabled on both devices

### Issue: Permission Denied

**Check logs for:**
```
❌ ACCESS_FINE_LOCATION: denied
⚠️  Location permissions not granted!
```

**Solution:**
```bash
adb shell pm grant com.tapxpayterminal android.permission.ACCESS_FINE_LOCATION
```

### Issue: Bluetooth Not Powered On

**Check logs for:**
```
📡 CHECKING BLUETOOTH STATE:
  └─ Current State: PoweredOff
⏳ Waiting for Bluetooth to power on...
```

**Solution:**
Enable Bluetooth in device settings

### Issue: Connection Failed

**Check logs for:**
```
❌ Connection error: [error message]
```

**Common Causes:**
- Device went out of range
- Wallet app stopped advertising
- Another app connected to the device
- MTU negotiation failed

### Issue: Payment Request Not Sent

**Check logs for:**
```
❌ Failed to send payment request: [error]
```

**Common Causes:**
- Device disconnected
- Service/characteristic not found
- MTU size too small for payload
- Wallet not ready to receive

---

## Scan All Devices Mode

To see **ALL** BLE devices (not just TapXPay), the scan function now supports a `scanAllDevices` parameter:

```typescript
// Scan only for TapXPay devices (default)
await BLEService.startScanning(onDeviceFound, onError);

// Scan for ALL devices (debug mode)
await BLEService.startScanning(onDeviceFound, onError, true);
```

In "scan all" mode, you'll see every BLE device nearby:
- Phones
- Watches
- Headphones
- Fitness trackers
- Smart home devices
- TapXPay wallets (marked with 💰)

This helps verify:
1. BLE scanning is working
2. Permissions are granted
3. Wallet device is broadcasting
4. You're looking for the right device

---

## Example Complete Log Session

```
⚡ INITIALIZING BLE SERVICE:
🔐 REQUESTING BLUETOOTH PERMISSIONS:
  └─ Mode: Android 11 and below (API ≤30)
📋 PERMISSION RESULTS:
  ✅ ACCESS_FINE_LOCATION: granted
✅ Location permissions granted!
📡 CHECKING BLUETOOTH STATE:
  └─ Current State: PoweredOn
✅ Bluetooth is powered on and ready!

═══════════════════════════════════════════════════
🔍 Starting BLE scan for TapXPay wallets...
Service UUID: 00001234-0000-1000-8000-00805f9b34fb
Scan Mode: TapXPay Service Only
═══════════════════════════════════════════════════

💰 DEVICE DISCOVERED:
  ├─ Name: TapXPay Wallet
  ├─ ID: 12:34:56:78:9A:BC
  ├─ RSSI: -67 dBm
  └─ TapXPay Device: ✅ YES

🔗 CONNECTING TO DEVICE:
  ├─ Name: TapXPay Wallet
  └─ ID: 12:34:56:78:9A:BC
✅ Connection established!
✅ Services discovered!
✅ Ready to send payment request!

💳 SENDING PAYMENT REQUEST:
  ├─ Amount: 10.00 USD
  ├─ Crypto Type: USDC
✅ Payment request sent successfully!

👀 MONITORING PAYMENT RESPONSE:

📨 PAYMENT RESPONSE RECEIVED:
  ├─ Status: completed
  └─ Transaction Signature: 5Xg7h...
✅ PAYMENT SUCCESSFUL! 🎉
```

---

## Troubleshooting Commands

### View Real-Time BLE Logs
```bash
# Android - filtered for BLE
adb logcat -c && adb logcat | grep -E "🔍|📱|💰|✅|❌"

# Android - all React Native logs
adb logcat -c && adb logcat ReactNativeJS:V *:S
```

### Check Bluetooth State
```bash
adb shell settings get global bluetooth_on
# Returns: 1 (on) or 0 (off)
```

### List All Apps Using Bluetooth
```bash
adb shell dumpsys bluetooth_manager
```

### Check App Permissions
```bash
adb shell dumpsys package com.tapxpayterminal | grep permission
```

---

## Performance Tips

The logging is verbose for debugging. For production:

1. **Reduce Log Level**: Comment out detailed logs
2. **Filter Logs**: Only log errors and important events
3. **Disable Scanning All Devices**: Use service-specific scanning
4. **Limit Scan Duration**: Stop scanning after finding device

---

## Next Steps

1. Run the app and check console output
2. Look for the scanning section
3. Verify devices are being discovered
4. Check RSSI values for signal strength
5. Confirm TapXPay service UUID matches
6. Monitor the entire connection flow

The logs will tell you exactly where the process is failing! 🔍

