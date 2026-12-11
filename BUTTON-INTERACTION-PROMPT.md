# Button and navigation interactions

Apply these rules to every pressable control on the public site, forms, and staff portal, including links styled as buttons. Inspect the client’s palette first. Define shared colors for each control style and reuse them wherever that style appears.

- **Labels and icons.** Never underline a pressable control in any state. Remove text underlines, animated lines, and gradients or pseudo-elements that draw a line beneath the label.
- **Hover.** On devices with a hover-capable pointer, give each button one visual response. For a filled button, shift the fill to a nearby brand shade that keeps the label readable. For an outlined, ghost, or icon button, use a subtle brand-tinted background. For a text-only action, change the text color to a contrasting shade from the same palette. Keep the control’s size and position steady.
- **Press.** During activation, deepen the same shade or tint briefly. Restore the appropriate resting or hover state on release. Touch users get press feedback without a lingering hover state.
- **Sidebar and navigation tabs.** Keep unselected tabs visually steady on hover. Apply the selection background only when the user activates a destination, and keep it on the current destination until another is selected. Moving the pointer or keyboard focus must leave the current selection intact.
- **Keyboard focus and disabled controls.** Show a clearly visible focus ring with focus-visible. Disabled controls retain their disabled appearance on hover and press.
- **Verification.** Check a filled button, a light button, a text action, and a navigation tab using mouse, touch, and keyboard. Check visited links styled as buttons too. Confirm the label stays readable, the layout stays still, and only the active destination keeps a selection highlight.
