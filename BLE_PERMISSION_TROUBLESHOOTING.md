# BLE Permission Troubleshooting Guide

## Common Issues and Solutions

### Issue: "Device is not authorized to use BLE"

This error occurs when the app doesn't have the necessary Bluetooth permissions. Follow these steps to resolve:

---

## Solution 1: Check Android Version

The permissions required differ based on Android version:

### Android 12+ (API 31+)
Requires:
- `BLUETOOTH_SCAN`
- `BLUETOOTH_CONNECT`
- `BLUETOOTH_ADVERTISE`
- `ACCESS_FINE_LOCATION`

### Android 11 and Below (API 30 and below)
Requires:
- `BLUETOOTH` (deprecated on API 31+)
- `BLUETOOTH_ADMIN` (deprecated on API 31+)
- `ACCESS_FINE_LOCATION` or `ACCESS_COARSE_LOCATION`

---

## Solution 2: Grant Permissions Manually

### On Device:
1. Open **Settings**
2. Go to **Apps** → **TapXPayTerminal**
3. Tap **Permissions**
4. Enable:
   - **Location** (set to "Allow all the time" or "While using app")
   - **Nearby devices** (Android 12+)
5. Go back and restart the app

### Alternative Method:
```bash
# Grant all permissions via ADB
adb shell pm grant com.tapxpayterminal android.permission.ACCESS_FINE_LOCATION
adb shell pm grant com.tapxpayterminal android.permission.BLUETOOTH_SCAN
adb shell pm grant com.tapxpayterminal android.permission.BLUETOOTH_CONNECT
adb shell pm grant com.tapxpayterminal android.permission.BLUETOOTH_ADVERTISE
```

---

## Solution 3: Rebuild the App

After updating permissions, you need to rebuild:

```bash
cd apps/TapXPayTerminal

# Clean build
cd android
./gradlew clean

# Go back and rebuild
cd ..
npm run android
```

---

## Solution 4: Check Bluetooth is Enabled

1. Ensure Bluetooth is **turned ON** in device settings
2. Ensure **Location Services** are enabled (required for BLE scanning)
3. Check that the device supports **Bluetooth LE**

---

## Solution 5: Update App Permissions in Code

The BLEService now automatically requests permissions based on Android version:

### Android 12+ (API 31+)
```typescript
await PermissionsAndroid.requestMultiple([
  PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
  PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
  PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
  PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
]);
```

### Android 11 and below
```typescript
await PermissionsAndroid.requestMultiple([
  PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
]);
```

---

## Debugging Steps

### 1. Check Logcat for Permission Errors
```bash
adb logcat | grep -i "permission\|bluetooth"
```

### 2. Verify Manifest Permissions
Check `android/app/src/main/AndroidManifest.xml`:

```xml
<!-- For Android 11 and below -->
<uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />

<!-- For Android 12+ -->
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" 
    android:usesPermissionFlags="neverForLocation"
    tools:targetApi="31" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT"
    tools:targetApi="31" />
<uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE"
    tools:targetApi="31" />
```

### 3. Check targetSdkVersion
In `android/app/build.gradle`:
```gradle
android {
    compileSdkVersion 34
    
    defaultConfig {
        targetSdkVersion 34  // Should be 31+ for Android 12 support
        minSdkVersion 21
    }
}
```

### 4. Test Permission Status
Add this to your code temporarily to check permissions:

```typescript
import { PermissionsAndroid, Platform } from 'react-native';

const checkPermissions = async () => {
  if (Platform.OS === 'android') {
    const permissions = [
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    ];

    for (const permission of permissions) {
      const granted = await PermissionsAndroid.check(permission);
      console.log(`${permission}: ${granted ? 'GRANTED' : 'DENIED'}`);
    }
  }
};

// Call when screen opens
useEffect(() => {
  checkPermissions();
}, []);
```

---

## Common Error Messages

### "Need ACCESS_FINE_LOCATION permission"
**Solution:** Location permission is required for BLE scanning
```bash
adb shell pm grant com.tapxpayterminal android.permission.ACCESS_FINE_LOCATION
```

### "Need BLUETOOTH_SCAN permission"
**Solution:** Android 12+ specific permission
```bash
adb shell pm grant com.tapxpayterminal android.permission.BLUETOOTH_SCAN
```

### "Need BLUETOOTH_CONNECT permission"
**Solution:** Android 12+ specific permission
```bash
adb shell pm grant com.tapxpayterminal android.permission.BLUETOOTH_CONNECT
```

### "Bluetooth is not enabled"
**Solution:** 
1. Enable Bluetooth in device settings, OR
2. Request Bluetooth enable programmatically (requires user approval)

---

## Quick Fix Commands

### Full Reset
```bash
# Uninstall app
adb uninstall com.tapxpayterminal

# Clean build
cd apps/TapXPayTerminal/android
./gradlew clean
cd ..

# Reinstall with all permissions
npm run android

# Grant permissions
adb shell pm grant com.tapxpayterminal android.permission.ACCESS_FINE_LOCATION
adb shell pm grant com.tapxpayterminal android.permission.BLUETOOTH_SCAN
adb shell pm grant com.tapxpayterminal android.permission.BLUETOOTH_CONNECT
adb shell pm grant com.tapxpayterminal android.permission.BLUETOOTH_ADVERTISE
```

### Test BLE Functionality
```bash
# Check if device supports BLE
adb shell pm list features | grep bluetooth

# Check Bluetooth status
adb shell settings get global bluetooth_on
# Returns: 1 (on) or 0 (off)
```

---

## Platform-Specific Notes

### Android Emulator
⚠️ **BLE is NOT supported in Android emulators**
- You MUST test on a physical device
- Emulator will always show "Bluetooth not available"

### Android Device Requirements
- Android 5.0 (API 21) or higher
- Bluetooth 4.0+ (Bluetooth LE support)
- Location Services enabled

### Xiaomi/MIUI Devices
Some Xiaomi devices require additional steps:
1. Settings → Apps → Permissions → Autostart
2. Enable autostart for TapXPayTerminal
3. Settings → Battery & Performance → disable battery optimization for the app

---

## Still Having Issues?

### Check Console Logs
The BLEService logs all permission requests and errors:
```bash
# Watch for BLE logs
adb logcat | grep "BLE\|Permission"
```

### Test with BLE Scanner App
Install a BLE scanner app (like "nRF Connect") to verify:
1. Your device's Bluetooth is working
2. Other BLE devices are visible
3. Your permissions are properly set

### Verify React Native BLE Library
```bash
cd apps/TapXPayTerminal
npm ls react-native-ble-plx
# Should show: react-native-ble-plx@3.2.1
```

---

## Prevention

### Always Request Permissions on First Use
The CryptoScreen now automatically requests permissions when opened. If you see the error, it means:

1. User denied permissions
2. Permissions weren't added to manifest
3. App wasn't rebuilt after adding permissions
4. Running on emulator (BLE not supported)

### Best Practice
Always test on a **physical device** with:
- ✅ Bluetooth enabled
- ✅ Location services enabled
- ✅ All permissions granted
- ✅ Running Android 5.0+

---

## Need More Help?

1. Check `BLE_INTEGRATION.md` for technical details
2. Review console logs for specific error messages
3. Test on multiple physical devices
4. Verify all permissions in Settings → Apps → TapXPayTerminal → Permissions

