import { processHomeAssistantColors } from '@theme/colors';
import type { AlarmConfig } from '@type/config';

/**
 * Gets CSS variables for alarm styling based on current state.
 *
 * Every alarm type writes the same generic `--alarm-*` variables, so the
 * card and icon styles need a single rule instead of one per type.
 *
 * @param isDetected Current detection state
 * @param config Alarm configuration
 * @param defaultColor Default color to use (e.g., 'var(--success-color)' or 'var(--error-color)')
 * @returns Object with CSS variable names and values
 */
const getAlarmCssVars = (
  isDetected: boolean,
  config?: AlarmConfig,
  defaultColor: string = 'var(--primary-color)',
): Record<string, string> => {
  if (!config) return {};

  const vars: Record<string, string> = {};

  if (!isDetected) return vars;

  // Set card border variable (3px solid) unless disabled
  const isCardBorderDisabled = config.options?.includes('disabled_card_styles');
  if (!isCardBorderDisabled) {
    const borderColor =
      processHomeAssistantColors(config.card_border_color) ?? defaultColor;
    vars['--alarm-card-border'] = `3px solid ${borderColor}`;
    vars['--alarm-card-border-color'] = borderColor;

    // Set animation unless disabled
    const isAnimationDisabled = config.options?.includes(
      'disabled_card_styles_animation',
    );
    if (!isAnimationDisabled) {
      vars['--alarm-card-animation'] =
        'alarm-pulse 2s ease-in-out infinite alternate';
    }
  }

  // Icon color styling
  const isIconColorDisabled = config.options?.includes('disable_icon_styles');
  if (!isIconColorDisabled) {
    const iconColor =
      processHomeAssistantColors(config.icon_color) ?? defaultColor;
    vars['--alarm-icon-color'] = iconColor;

    // Set animation unless disabled
    const isIconAnimationDisabled = config.options?.includes(
      'disable_icon_animation',
    );
    if (!isIconAnimationDisabled) {
      vars['--alarm-icon-animation'] =
        'icon-breathe 3s ease-in-out infinite alternate';
    }
  }

  return vars;
};

/**
 * Gets CSS variables for occupancy styling based on current state
 * @param isOccupied Current occupancy state
 * @param config Occupancy configuration
 * @returns Object with CSS variable names and values
 */
export const getOccupancyCssVars = (
  isOccupied: boolean,
  config?: AlarmConfig,
): Record<string, string> => {
  return getAlarmCssVars(isOccupied, config, 'var(--success-color)');
};

/**
 * Gets CSS variables for smoke styling based on current state
 * @param isSmokeDetected Current smoke detection state
 * @param config Smoke configuration
 * @returns Object with CSS variable names and values
 */
export const getSmokeCssVars = (
  isSmokeDetected: boolean,
  config?: AlarmConfig,
): Record<string, string> => {
  return getAlarmCssVars(isSmokeDetected, config, 'var(--error-color)');
};

/**
 * Gets CSS variables for gas styling based on current state
 * @param isGasDetected Current gas detection state
 * @param config Gas configuration
 * @returns Object with CSS variable names and values
 */
export const getGasCssVars = (
  isGasDetected: boolean,
  config?: AlarmConfig,
): Record<string, string> => {
  return getAlarmCssVars(isGasDetected, config, '#FF9800');
};

/**
 * Gets CSS variables for water styling based on current state
 * @param isWaterDetected Current water detection state
 * @param config Water configuration
 * @returns Object with CSS variable names and values
 */
export const getWaterCssVars = (
  isWaterDetected: boolean,
  config?: AlarmConfig,
): Record<string, string> => {
  return getAlarmCssVars(isWaterDetected, config, '#2196F3');
};
