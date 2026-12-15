/**
 * Room Summary Card Styles Module
 *
 * Handles all styling logic and CSS definitions for the Room Summary Card.
 * Includes functions for generating dynamic styles based on state and
 * configuration, as well as static CSS styles for the card layout.
 */

import { css } from 'lit';
import { moldStyles } from './css/mold';
import { occupancyStyles } from './css/occupancy';
import {
  colorsDark,
  colorsLight,
  frostedGlassDarkThemeColors,
  frostedGlassThemeColors,
  minimalistThemeColors,
  themeColors,
} from './themes';

/**
 * Base theme and color definitions
 */
const hostThemeStyles = css`
  /* Card Themes and Colors */
  :host {
    ${minimalistThemeColors}
    ${frostedGlassThemeColors}
    ${themeColors}
    ${colorsLight}
  }

  :host([dark]) {
    ${frostedGlassDarkThemeColors}
    ${colorsDark}
  }

  :host {
    --text-color: var(--primary-text-color);
    --background-color-card: var(--theme-background-color-card);
    --background-opacity-card: var(--opacity-background-inactive);
    --icon-color: var(--theme-color-icon);
    --background-color-icon: var(--theme-background-color-icon);
    --background-opacity-icon: var(--opacity-icon-fill-inactive);
  }
`;

/**
 * Base theme and color definitions
 */
const haCardThemeStyles = css`
  /* hot owns the top + left edges, humid owns the bottom + right edges.
     Each state writes only the sides it owns, so when both are set the
     border splits diagonally with no rule fighting another over the same
     side -- no !important or source-order tricks needed. A single active
     state still paints all four sides via the catch-all rules below. */
  :host([hot]) ha-card {
    border-top: 3px solid var(--threshold-hot-color, var(--error-color));
    border-left: 3px solid var(--threshold-hot-color, var(--error-color));
    border-right: 3px solid var(--threshold-hot-color, var(--error-color));
    border-bottom: 3px solid var(--threshold-hot-color, var(--error-color));
  }

  :host([humid]) ha-card {
    border-top: 3px solid var(--threshold-humid-color, var(--info-color));
    border-left: 3px solid var(--threshold-humid-color, var(--info-color));
    border-right: 3px solid var(--threshold-humid-color, var(--info-color));
    border-bottom: 3px solid var(--threshold-humid-color, var(--info-color));
  }

  /* Both active: hot keeps top/left, humid keeps bottom/right. */
  :host([hot][humid]) ha-card {
    border-top-color: var(--threshold-hot-color, var(--error-color));
    border-left-color: var(--threshold-hot-color, var(--error-color));
    border-right-color: var(--threshold-humid-color, var(--info-color));
    border-bottom-color: var(--threshold-humid-color, var(--info-color));
  }

  /* Card-level dimming when the background image actually renders.
     room-background-image reflects [image] itself, so the card no
     longer tracks an image flag; icon_background mode never sets it on
     the card-level layer. */
  ha-card:has(> room-background-image[image]) {
    --opacity-theme: 0.3;
    --text-opacity-theme: 0.8;
    --opacity-icon-fill-inactive: 0.2;
  }

  :host([icon-opacity-preset='medium']) {
    --opacity-icon-inactive: 0.6;
    --opacity-icon-fill-inactive: 0.15;
    --opacity-icon-active: 1;
    --opacity-icon-fill-active: 0.2;
  }

  :host([icon-opacity-preset='high_visibility']) {
    --opacity-icon-inactive: 1;
    --opacity-icon-fill-inactive: 0.2;
    --opacity-icon-active: 1;
    --opacity-icon-fill-active: 0.2;
  }
`;

/**
 * Card container and background styling
 */
const cardContainerStyles = css`
  ha-card {
    line-height: normal;
    overflow: hidden;
    height: 100%;
    width: 100%;
    position: relative;
  }

  :host([frosted-glass]) ha-card {
    /* Frosted Glass theme uses a transparent base + an overlay pseudo-element */
    background: transparent;
    box-shadow: var(--theme-box-shadow-frosted);
    border-radius: var(--theme-border-radius-frosted);
    border: var(--theme-border-width-frosted) solid
      var(--theme-border-color-frosted);
  }

  :host([frosted-glass]) room-background-image {
    /* Frosted Glass paints its own tint; hide the theme color layer
       but keep any background image. */
    --background-color-card: transparent;
  }

  :host([frosted-glass]) ha-card::before {
    /* Mimic Frosted Glass card-mod overlay within our shadow DOM */
    content: '';
    position: absolute;
    inset: 0;
    background-color: var(--theme-glass-tint-frosted);
    opacity: 1;
    filter: none;
    backdrop-filter: var(--theme-backdrop-filter-frosted);
    -webkit-backdrop-filter: var(--theme-backdrop-filter-frosted);
    box-shadow: var(--theme-glass-inset-shadow-frosted);
    border-radius: inherit;
    pointer-events: none;
  }
`;

/**
 * Grid layout and positioning
 */
const gridLayoutStyles = css`
  .grid {
    display: grid;
    grid-template-areas: var(
      --user-grid-template-areas,
      'i i i e' 'i i i e' 'r r . e' 'r r . e'
    );
    grid-template-columns: var(--user-grid-template-columns, 1fr 1fr 1fr 1fr);
    grid-template-rows: var(--user-grid-template-rows, 1fr 1fr 1fr 1fr);
    justify-items: center;
    aspect-ratio: var(--user-grid-aspect-ratio, 1/1);
    height: 100%;
    width: 100%;
    position: relative; /* For absolute positioning of clickable area */
  }

  .text {
    cursor: pointer;
  }

  .info {
    grid-area: i;
    width: 100%;
    margin: 5% 0px 0px 10%;
    container-type: inline-size;
  }

  entity-collection,
  entity-slider {
    grid-area: e;
  }

  /* Room area styling - Large square shape */
  room-state-icon[room] {
    grid-area: r;
    width: var(--user-room-icon-size, 150%);
    aspect-ratio: 1 / 1;
    align-self: center;
  }

  room-state-icon[room].hidden {
    opacity: 0;
  }
`;

/**
 * Entity and component area styles
 */
const entityAreaStyles = css`
  /* Common text styles */
  .text {
    text-overflow: ellipsis;
    white-space: nowrap;
    overflow: hidden;
    width: fit-content; /* don't cover other elements plz */
  }
`;

/**
 * Status entity indicator
 */
const statusEntityStyles = css`
  .problems {
    grid-area: 4 / 1 / 4 / 1;
    align-self: end;
    justify-self: start;
    margin-left: 10%;
    margin-bottom: 10%;
    display: flex;
    gap: 5px;
    align-items: center;
    /* sit above the sensors / info area so the indicator stays clickable */
    position: relative;
    z-index: 2;
    /* only the indicator itself takes clicks, never the empty container */
    pointer-events: none;
  }

  .problems > * {
    pointer-events: auto;
  }

  /* right-aligned: bottom of the free column next to the entities */
  .problems[position='right'] {
    grid-area: 4 / 3 / 4 / 3;
    justify-self: end;
    margin-left: 0;
    margin-right: 10%;
  }

  /* scooty on upwards is slider */
  ha-card:has(horizontal-slider[variant='bar']:not([hide])) .problems {
    margin-bottom: calc(10% + var(--horizontal-slider-height, 6%) + 20px);
  }

  /* scooty on upwards is slider */
  ha-card:has(horizontal-slider[variant='ha']:not([hide])) .problems {
    margin-bottom: calc(10% + var(--horizontal-slider-height, 6%) + 10px);
  }

  /* Status entities indicator */
  .status-entities {
    width: 26px;
    height: 26px;
    aspect-ratio: 1;
    display: grid;
    place-items: center;
    color: var(--black-color);
    position: relative;
    z-index: 1;
    font-weight: 600;
    cursor: pointer;
    transition:
      transform 0.2s ease-in-out,
      filter 0.2s ease-in-out;
  }

  .status-entities:hover {
    transform: scale(1.15);
    filter: brightness(1.1);
  }

  .status-entities:hover::before {
    opacity: 0.9;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  }

  .status-entities::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    border-radius: 50%;
    background-color: var(--success-color);
    opacity: 0.6;
    z-index: -1;
  }

  /* Problem state styling */
  .status-entities[has-problems]::before {
    background-color: var(--error-color);
    opacity: 0.8;
    animation: problem-pulse 2s ease-in-out infinite;
  }

  /* Problem pulse animation */
  @keyframes problem-pulse {
    0%,
    100% {
      opacity: 0.8;
      transform: scale(1);
    }
    50% {
      opacity: 1;
      transform: scale(1.05);
    }
  }
`;

/**
 * Sensor and label display styles
 */
const sensorLabelStyles = css`
  /* Room name styling */
  .name {
    font-size: clamp(1.2rem, 6cqw, 2rem);
    font-weight: 500;
    color: var(--text-color);
  }
`;

/**
 * Full card action overlay styles
 */
const cardOverlayStyles = css`
  .card-overlay {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: 2;
    cursor: pointer;
  }
`;

/**
 * Combined styles for the Room Summary Card
 * Exports all style categories as a single CSS template
 */
export const styles = css`
  ${hostThemeStyles}
  ${haCardThemeStyles}
  ${cardContainerStyles}
  ${gridLayoutStyles}
  ${entityAreaStyles}
  ${sensorLabelStyles}
  ${statusEntityStyles}
  ${occupancyStyles}
  ${moldStyles}
  ${cardOverlayStyles}
`;
