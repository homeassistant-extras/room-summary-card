import { css } from 'lit';

/**
 * Icon and visual indicator styles
 */
export const styles = css`
  :host {
    width: var(--user-entity-icon-size, 100%);
  }

  /* Icon container styling */
  .icon {
    cursor: pointer;
    align-self: center;
    position: relative;
    display: flex;
    justify-content: center;
    aspect-ratio: 1 / 1;
  }

  /* When the background layer owns the card background (it reflects
     [icon-bg] only on the main room icon), route the user-configured
     --user-opacity to the icon fill instead of the card. */
  .icon room-background-image[icon-bg] {
    --icon-color-opacity: var(--user-opacity, var(--background-opacity-icon));
  }

  /* State icon styling */
  .icon ha-state-icon {
    width: 50%;
    color: var(--icon-color);
    opacity: var(--icon-opacity);
    --mdc-icon-size: 100%;
    filter: var(--icon-filter, none);
  }

  /* Entity state styling */
  .entity-state {
    position: absolute;
    font-size: var(--user-entity-state-font-size, 0.6em);
    text-align: center;
    overflow: hidden;
    margin-top: 90%;
    display: block;
    color: var(--user-entity-state-color, var(--secondary-text-color));
    opacity: var(--user-entity-state-opacity, 1);
    font-weight: var(--user-entity-state-font-weight, normal);
  }

  .box {
    cursor: pointer;
    align-self: center;
    position: relative;
    width: 100%;
    height: 100%;
  }
`;
