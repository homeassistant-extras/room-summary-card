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

  /* Full-card alarm: only the room icon shows, filling the card, over a
     background tinted with the alarm color. Pure CSS, so turning it on and
     off needs no re-render. */
  /* The card background is painted by its room-background-image layer from
     --background-color-card; set it there so it wins over the inherited value. */
  :host([alarm-full-card]) ha-card > room-background-image {
    --background-color-card: color-mix(
      in srgb,
      var(
          --alarm-card-border-color,
          var(--alarm-icon-color, var(--primary-color))
        )
        var(--alarm-full-card-tint, 25%),
      var(--ha-card-background, var(--card-background-color, transparent))
    );
  }

  :host([alarm-full-card]) .info,
  :host([alarm-full-card]) entity-collection,
  :host([alarm-full-card]) entity-slider,
  :host([alarm-full-card]) .problems,
  :host([alarm-full-card]) horizontal-slider {
    display: none;
  }

  :host([alarm-full-card]) room-state-icon[room] {
    grid-area: 1 / 1 / -1 / -1;
    width: var(--alarm-full-card-icon-size, 80%);
    align-self: center;
    justify-self: center;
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
