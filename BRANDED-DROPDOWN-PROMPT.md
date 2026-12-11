# Branded form dropdowns

Inspect the client’s form before building a dropdown. Use the adjacent single-line input as the reference. Give both controls the same width, rendered height, padding, border, radius, font, and focus ring through a shared field style. Align their labels and text baselines. Reserve space inside the trigger for a small, centered trailing icon from the project’s icon set.

Style the open menu too. Use the client’s surface, border, text, and accent colors. Match the trigger width, give each option a comfortable touch target, and mark the selected value with a check. Use a subtle brand tint for the highlighted option and visible keyboard focus. Keep the menu inside the viewport, flip it upward when needed, and allow long lists to scroll.

Use the project’s accessible select component or an established accessible primitive. Wire the visible label, current value, disabled state, validation, and submitted form value. Support touch, pointer, arrow keys, typeahead, Enter, Escape, and returning focus to the trigger. Preserve existing field names, values, and defaults.

Verify on desktop and phone. Compare the trigger and input bounding boxes at the same viewport width, open the menu near the bottom of the screen, and select an option with both keyboard and pointer. Confirm the submitted value. Show the closed and open states when delivering the form.
