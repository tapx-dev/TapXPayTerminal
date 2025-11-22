# TapXPay Terminal

A React Native payment terminal application that accepts both traditional card payments (via PAX devices) and cryptocurrency payments (via BLE). Built with the TAPX Design System for a premium, consistent user experience.

## Features

- 💳 **Card Payments**: Contactless payments via PAX terminals
- ₿ **Crypto Payments**: USDC payments on Solana via BLE
- 🎨 **Premium UI**: Glass morphism design with TAPX Design System
- 📱 **Mobile-First**: Optimized for Android tablets/devices
- 🔒 **Secure**: BLE-based secure communication for crypto payments

## Design System

This app uses the TAPX Design System for visual consistency and maintainability. Key features:

- **Glass Morphism**: Modern, premium card effects
- **Semantic Colors**: Success (green), Warning (yellow), Error (red)
- **Typography Scale**: Consistent font sizes and weights
- **Spacing System**: 4px-based spacing scale
- **Component Presets**: Reusable button and card styles

### Quick Reference

```typescript
import theme from './src/theme/design-system';

// Colors
theme.colors.neutrals.black
theme.colors.semantic.success
theme.colors.opacity.white10

// Typography
theme.typography.fontSize.h3
theme.typography.fontWeight.bold

// Spacing
theme.spacing.xl
theme.borderRadius.full
```

For more details, see:
- [DESIGN_SYSTEM_QUICK_REF.md](./DESIGN_SYSTEM_QUICK_REF.md) - Quick reference guide
- [DESIGN_SYSTEM_INTEGRATION.md](./DESIGN_SYSTEM_INTEGRATION.md) - Complete integration guide
- [DESIGN_SYSTEM_CHANGES.md](./DESIGN_SYSTEM_CHANGES.md) - Visual changes summary

## Project Structure

```
src/
├── screens/
│   ├── AmountEntryScreen.tsx    # Enter payment amount
│   ├── PaymentMethodScreen.tsx  # Choose card or crypto
│   └── CryptoScreen.tsx          # Crypto payment flow
├── services/
│   ├── BLEPeripheralService.ts  # BLE peripheral for crypto
│   └── BLEService.ts             # BLE utilities
├── modules/
│   └── POSLink.ts                # PAX terminal integration
├── theme/
│   └── design-system.ts          # TAPX Design System theme
├── navigation/
│   └── types.ts                  # Navigation types
└── config/
    └── index.ts                  # App configuration
```

## Getting Started

> **Note**: Make sure you have completed the [React Native Environment Setup](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

### Prerequisites

- Node.js 18+
- React Native development environment
- Android Studio (for Android development)
- PAX terminal SDK files (for card payments)

### Installation

1. Install dependencies:

```bash
npm install
# or
yarn install
```

2. For Android, place PAX SDK files in `android/app/libs/`:
   - `paxstoresdk.jar`
   - `paydroidapi.jar`
   - `poslink.jar`
   - Other PAX SDK JARs

3. Build and run:

```bash
# Android
npm run android

# or
yarn android
```

## Usage

### Payment Flow

1. **Amount Entry**: Enter the payment amount
2. **Payment Method**: Choose between Card or Crypto
3. **Card Payment**: Tap card/phone on PAX terminal
4. **Crypto Payment**: Customer taps phone with wallet app

### BLE Crypto Payments

The app advertises as a BLE peripheral:
- Service UUID: `12ab3456-789c-def0-1234-56789abcdef0`
- Merchant receives transaction details
- Customer confirms via wallet app
- Transaction processed on Solana blockchain

## Development

### Run Metro

```bash
npm start
# or
yarn start
```

### Android Development

```bash
npm run android
# or
yarn android
```

### Debugging

- **Dev Menu**: Cmd+M (macOS) or Ctrl+M (Windows/Linux)
- **Reload**: Press R in the emulator
- **Inspect Element**: Shake device or Cmd+D (macOS)

## Design System Usage

### Creating New Components

1. Import the theme:

```typescript
import theme from '../theme/design-system';
```

2. Use theme tokens in styles:

```typescript
const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.neutrals.black,
    padding: theme.spacing.xl,
  },
  button: {
    backgroundColor: theme.colors.neutrals.white,
    borderRadius: theme.borderRadius.full,
    ...theme.shadows.md,
  },
  card: {
    ...theme.components.card.glass,
  },
});
```

### Best Practices

- ✅ Use theme tokens for all colors, spacing, and typography
- ✅ Apply glass morphism to cards
- ✅ Use full border radius for buttons
- ✅ Follow semantic color usage (success, warning, error)
- ✅ Maintain consistent spacing

## Testing

### Manual Testing Checklist

- [ ] Amount entry accepts valid amounts
- [ ] Card payment initiates PAX terminal
- [ ] Crypto payment starts BLE advertising
- [ ] Success/error states display correctly
- [ ] Navigation works between screens
- [ ] Design system styles apply correctly

### BLE Testing

See [BLE_INTEGRATION.md](./BLE_INTEGRATION.md) for BLE testing guide.

## Configuration

Edit `src/config/index.ts` to configure:
- Merchant wallet address
- Solana network (mainnet/devnet)
- BLE service UUIDs
- App settings

## Troubleshooting

### PAX Terminal Issues

1. Ensure PAX SDK JARs are in `android/app/libs/`
2. Rebuild the project: `cd android && ./gradlew clean`
3. Check device is connected: `adb devices`

### BLE Issues

1. Check Bluetooth permissions in `AndroidManifest.xml`
2. Verify BLE is supported on device
3. Test with BLE scanner app first

### Build Issues

```bash
# Clean Android build
cd android
./gradlew clean
cd ..

# Clear Metro cache
npm start -- --reset-cache
```

## Documentation

- [DESIGN_SYSTEM_INTEGRATION.md](./DESIGN_SYSTEM_INTEGRATION.md) - Design system guide
- [DESIGN_SYSTEM_QUICK_REF.md](./DESIGN_SYSTEM_QUICK_REF.md) - Quick reference
- [DESIGN_SYSTEM_CHANGES.md](./DESIGN_SYSTEM_CHANGES.md) - What changed
- [BLE_INTEGRATION.md](./BLE_INTEGRATION.md) - BLE implementation details

## Technologies

- **React Native** - Mobile framework
- **TypeScript** - Type safety
- **React Navigation** - Navigation
- **PAX SDK** - Card payment integration
- **react-native-ble-plx** - Bluetooth Low Energy
- **@solana/web3.js** - Solana blockchain integration

## Contributing

When contributing, please:
1. Follow the design system guidelines
2. Use TypeScript for type safety
3. Test on physical Android devices
4. Document new features
5. Maintain consistent styling

## License

Proprietary - TapXPay

## Support

For issues or questions:
- Check documentation files
- Review BLE integration guides
- Test with provided debugging tools

---

**Built with ❤️ using the TAPX Design System**
