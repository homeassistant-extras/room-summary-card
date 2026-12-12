import { css } from 'lit';

/**
 * CSS styles for alarm-based visual indicators (occupancy, smoke, gas, water).
 *
 * `room-alarm` resolves which alarm is active; the card then sets the `alarm`
 * attribute and the generic `--alarm-*` variables on its host. Every alarm
 * type shares these rules — only the variable values differ.
 */
export const occupancyStyles = css`
  /* Card border styling for the active alarm */
  :host([alarm]) ha-card {
    animation: var(--alarm-card-animation, none);
    border: var(--alarm-card-border);
    transition:
      border-color 0.3s ease,
      box-shadow 0.3s ease;
  }

  /* Route the alarm onto the main room icon: room-background-image's layers
     consume the --icon-alarm-* variables. Entity icons are left alone. */
  :host([alarm]) room-state-icon[room] {
    --icon-alarm-animation: var(--alarm-icon-animation);
    --icon-alarm-color: var(--alarm-icon-color);
    --icon-alarm-transition: all 0.3s ease;
  }

  /* Animation keyframes for the card border glow */
  @keyframes alarm-pulse {
    0% {
      box-shadow: 0 0 5px var(--alarm-card-border-color, var(--primary-color));
    }
    100% {
      box-shadow: 0 0 20px var(--alarm-card-border-color, var(--primary-color));
    }
  }
`;
