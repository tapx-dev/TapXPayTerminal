# TAPX Design System - Quick Reference

## Import

```typescript
import theme from '../theme/design-system';
```

## Colors

### Primary
```typescript
theme.colors.neutrals.black          // #000000 - Primary background
theme.colors.neutrals.white          // #FFFFFF - Primary text/buttons
theme.colors.neutrals.charcoal       // #0C0F11 - Card backgrounds
theme.colors.neutrals.smokeGray      // #B8C4C9 - Secondary text
```

### Semantic
```typescript
theme.colors.semantic.success        // #4ade80 - Success/Ready/Card
theme.colors.semantic.warning        // #fbbf24 - Warning/Processing/Crypto
theme.colors.semantic.error          // #ef4444 - Error/Failed
theme.colors.semantic.info           // #3b82f6 - Information
```

### Opacity
```typescript
theme.colors.opacity.white5          // rgba(255, 255, 255, 0.05)
theme.colors.opacity.white10         // rgba(255, 255, 255, 0.1)
theme.colors.opacity.white20         // rgba(255, 255, 255, 0.2)
theme.colors.opacity.white30         // rgba(255, 255, 255, 0.3)
```

## Typography

### Font Sizes
```typescript
theme.typography.fontSize.caption    // 12px
theme.typography.fontSize.bodySmall  // 14px
theme.typography.fontSize.body       // 16px
theme.typography.fontSize.bodyLarge  // 18px
theme.typography.fontSize.h4         // 20px
theme.typography.fontSize.h3         // 24px
theme.typography.fontSize.h2         // 40px
```

### Font Weights
```typescript
theme.typography.fontWeight.light    // '300'
theme.typography.fontWeight.regular  // '400'
theme.typography.fontWeight.medium   // '500'
theme.typography.fontWeight.semibold // '600'
theme.typography.fontWeight.bold     // '700'
```

## Spacing

```typescript
theme.spacing.xs      // 4px
theme.spacing.sm      // 8px
theme.spacing.md      // 12px
theme.spacing.base    // 16px
theme.spacing.lg      // 20px
theme.spacing.xl      // 24px
theme.spacing['2xl'] // 32px
theme.spacing['3xl'] // 40px
theme.spacing['4xl'] // 48px
```

## Border Radius

```typescript
theme.borderRadius.sm      // 4px
theme.borderRadius.base    // 8px
theme.borderRadius.md      // 12px
theme.borderRadius.lg      // 16px
theme.borderRadius.xl      // 20px
theme.borderRadius['2xl']  // 24px
theme.borderRadius.full    // 9999px - Use for pills/circles
```

## Shadows

```typescript
...theme.shadows.sm        // Small shadow
...theme.shadows.base      // Base shadow
...theme.shadows.md        // Medium shadow (most common)
...theme.shadows.lg        // Large shadow

// Special glows
...theme.shadows.glow.white
...theme.shadows.glow.green
```

## Component Presets

### Buttons
```typescript
// Primary Button (White bg, black text)
{
  backgroundColor: theme.colors.neutrals.white,
  paddingVertical: theme.spacing.lg,
  borderRadius: theme.borderRadius.full,
  ...theme.shadows.md,
}

// Text style
{
  color: theme.colors.neutrals.black,
  fontWeight: theme.typography.fontWeight.bold,
  fontSize: theme.typography.fontSize.h4,
}
```

### Cards (Glass Morphism)
```typescript
// Glass card
{
  ...theme.components.card.glass,
  // Equivalent to:
  // backgroundColor: theme.colors.opacity.white5,
  // borderWidth: 1,
  // borderColor: theme.colors.opacity.white10,
  // borderRadius: theme.borderRadius['2xl'],
  // padding: theme.spacing['2xl'],
}
```

### Inputs
```typescript
{
  backgroundColor: theme.colors.opacity.white5,
  borderWidth: 1,
  borderColor: theme.colors.opacity.white10,
  borderRadius: theme.borderRadius.md,
  padding: theme.spacing.base,
  color: theme.colors.neutrals.white,
}

// Placeholder color
placeholderTextColor={theme.colors.opacity.white30}
```

## Common Patterns

### Section Header
```typescript
{
  fontSize: theme.typography.fontSize.bodySmall,
  fontWeight: theme.typography.fontWeight.semibold,
  color: theme.colors.neutrals.smokeGray,
  textTransform: 'uppercase',
  letterSpacing: 0.5,
  marginBottom: theme.spacing.md,
}
```

### Title
```typescript
{
  fontSize: theme.typography.fontSize.h3,
  fontWeight: theme.typography.fontWeight.bold,
  color: theme.colors.neutrals.white,
  marginBottom: theme.spacing.base,
}
```

### Status Indicator
```typescript
// Use semantic colors for status
color: theme.statusColors.ready      // Green
color: theme.statusColors.processing // Yellow
color: theme.statusColors.success    // Green
color: theme.statusColors.failed     // Red
```

### Error Box
```typescript
{
  backgroundColor: `${theme.colors.semantic.error}1A`, // 10% opacity
  borderWidth: 1,
  borderColor: `${theme.colors.semantic.error}4D`, // 30% opacity
  borderRadius: theme.borderRadius.md,
  padding: theme.spacing.base,
}
```

### Success Box
```typescript
{
  backgroundColor: `${theme.colors.semantic.success}1A`, // 10% opacity
  borderWidth: 1,
  borderColor: `${theme.colors.semantic.success}4D`, // 30% opacity
  borderRadius: theme.borderRadius.md,
  padding: theme.spacing.base,
}
```

## Best Practices

### ✅ DO
- Use theme tokens instead of hardcoded values
- Use semantic colors (success, warning, error)
- Spread component presets (`...theme.components.card.glass`)
- Use full border radius for buttons (`theme.borderRadius.full`)
- Apply proper shadows to elevated elements

### ❌ DON'T
- Don't use magic numbers (use spacing scale)
- Don't hardcode colors (use theme colors)
- Don't mix random border radius values (use scale)
- Don't create custom shadows (use theme shadows)
- Don't use arbitrary opacity values (use theme opacity)

## Migration Checklist

When updating existing components:

- [ ] Replace `#000000` → `theme.colors.neutrals.black`
- [ ] Replace `#FFFFFF`, `#fff` → `theme.colors.neutrals.white`
- [ ] Replace hardcoded grays → `theme.colors.neutrals.smokeGray`
- [ ] Replace Material colors → Semantic colors
- [ ] Replace hardcoded spacing → `theme.spacing.*`
- [ ] Replace hardcoded border radius → `theme.borderRadius.*`
- [ ] Replace custom shadows → `...theme.shadows.*`
- [ ] Apply glass morphism to cards
- [ ] Use full border radius for buttons
- [ ] Update font weights to theme constants

## Examples

### Before & After

#### Card
```typescript
// ❌ Before
backgroundColor: '#0a0a0a',
borderRadius: 16,
padding: 24,
borderWidth: 1,
borderColor: '#1a1a1a',

// ✅ After
...theme.components.card.glass,
```

#### Button
```typescript
// ❌ Before
backgroundColor: '#4CAF50',
borderRadius: 16,
paddingVertical: 20,

// ✅ After
backgroundColor: theme.colors.neutrals.white,
borderRadius: theme.borderRadius.full,
paddingVertical: theme.spacing.lg,
...theme.shadows.md,
```

#### Text
```typescript
// ❌ Before
fontSize: 14,
color: '#888',
fontWeight: '600',

// ✅ After
fontSize: theme.typography.fontSize.bodySmall,
color: theme.colors.neutrals.smokeGray,
fontWeight: theme.typography.fontWeight.semibold,
```

## Status Colors Quick Reference

| Status | Color | Use Case |
|--------|-------|----------|
| Ready | Green (#4ade80) | Terminal ready, Card payment |
| Processing | Yellow (#fbbf24) | Transaction processing, Crypto |
| Success | Green (#4ade80) | Payment completed |
| Failed | Red (#ef4444) | Payment failed, errors |
| Info | Blue (#3b82f6) | Information messages |

## TypeScript Support

The theme is fully typed, so you'll get autocomplete for all properties:

```typescript
theme.colors.           // Autocomplete shows: primary, neutrals, semantic, opacity
theme.spacing.          // Autocomplete shows: xs, sm, md, base, lg, xl, etc.
theme.borderRadius.     // Autocomplete shows: sm, base, md, lg, xl, full, etc.
```

## Need Help?

- See `DESIGN_SYSTEM_INTEGRATION.md` for detailed guide
- See `DESIGN_SYSTEM_CHANGES.md` for visual changes
- See `src/theme/design-system.ts` for implementation
- See `docs/design-system.json` for complete specification

