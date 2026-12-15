import { processHomeAssistantColors } from '@theme/colors';
import type { AlarmConfig } from '@type/config';

/**
 * Gets CSS variables for an active alarm.
 *
 * Every alarm writes the same generic `--alarm-*` variables, so the card and
 * icon styles need a single rule instead of one per type.
 *
 * Colors resolve as: the specific `card_border_color` / `icon_color`, then the
 * `color` shorthand, then `defaultColor`.
 *
 * @param config Alarm configuration
 * @param defaultColor Color used when the config sets none (e.g. 'var(--error-color)')
 * @returns Object with CSS variable names and values
 */
export const getAlarmCssVars = (
  config: AlarmConfig,
  defaultColor: string = 'var(--primary-color)',
): Record<string, string> => {
  const vars: Record<string, string> = {};
  const options = config.options ?? [];

  // Card border (3px solid) unless disabled
  if (!options.includes('disabled_card_styles')) {
    const borderColor =
      processHomeAssistantColors(config.card_border_color ?? config.color) ??
      defaultColor;
    vars['--alarm-card-border'] = `3px solid ${borderColor}`;
    vars['--alarm-card-border-color'] = borderColor;

    if (!options.includes('disabled_card_styles_animation')) {
      vars['--alarm-card-animation'] =
        'alarm-pulse 2s ease-in-out infinite alternate';
    }
  }

  // Room icon color unless disabled
  if (!options.includes('disable_icon_styles')) {
    vars['--alarm-icon-color'] =
      processHomeAssistantColors(config.icon_color ?? config.color) ??
      defaultColor;

    if (!options.includes('disable_icon_animation')) {
      vars['--alarm-icon-animation'] =
        'icon-breathe 3s ease-in-out infinite alternate';
    }
  }

  return vars;
};
