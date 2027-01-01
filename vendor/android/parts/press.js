// Static specimens keep their original roles and stay out of the tab order.
export function pressable(onPress, disabled) {
  if (!onPress || disabled) return {};
  return {
    tabIndex: 0,
    onClick: onPress,
    onKeyDown(event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (!event.repeat) onPress(event);
    },
  };
}
