import { styleMap } from 'lit/directives/style-map.js';

import type { ClimateThresholds } from '@delegates/checks/thresholds';
import { hasFeature } from '@homeassistant-extras/hass/common/config/feature';
import { stateActive } from '@homeassistant-extras/hass/common/entity/state_active';
import {
  stateColorBrightness,
  stateColorCss,
} from '@homeassistant-extras/hass/common/entity/state_color';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import type { HassEntity } from '@homeassistant-extras/hass/ws/types';
import { getThresholdResult } from '@theme/threshold-color';
import type { Config } from '@type/config';
import type { EntityInformation, EntityState } from '@type/room';
import { getThemeColorOverride } from '../custom-theme';
import { getRgbColor } from '../get-rgb';

/**
 * Generates a style map for a card component based on the current Home Assistant theme,
 * entity state, configuration, optional background image, and climate thresholds.
 *
 * @param hass - The Home Assistant instance containing theme and state information.
 * @param config - The configuration object for the card.
 * @param entity - The entity information, including its current state.
 * @param isActive - Whether the room is considered active (for styling).
 * @param thresholds - Climate threshold results containing hot/humid flags and custom colors.
 * @param ambientLightEntities - (Optional) Array of ambient light entity states for background color.
 * @returns A DirectiveResult containing the computed style map for the card.
 */
export const renderCardStyles = (
  hass: HomeAssistant,
  config: Config,
  entity: EntityInformation,
  isActive: boolean = false,
  thresholds?: ClimateThresholds,
  ambientLightEntities?: EntityState[],
): ReturnType<typeof styleMap> => {
  const { state } = entity as { state: HassEntity };
  const thresholdResult = getThresholdResult(entity);

  // Find the first active ambient light for background color
  const activeAmbientLight = ambientLightEntities?.find((light) =>
    stateActive(light),
  );

  // Get theme override - use ambient light's color if active, otherwise use entity's color
  let themeOverride: string | undefined;
  if (activeAmbientLight) {
    // Extract RGB color from the active ambient light
    themeOverride = getRgbColor(activeAmbientLight, '', '', true);
  }
  // Fall back to entity's theme color if no ambient light color
  if (!themeOverride) {
    themeOverride = getThemeColorOverride(
      hass,
      entity,
      thresholdResult,
      isActive,
    );
  }

  const skipStyles = hasFeature(config, 'skip_entity_styles');

  // Use ambient light's state for color if active, otherwise use entity's state
  const stateForColor = activeAmbientLight || state;
  const cssColor = stateColorCss(stateForColor as HassEntity, 'card', isActive);
  const filter = stateColorBrightness(stateForColor as HassEntity);

  let backgroundColorCard: string | undefined;
  if (skipStyles) {
    backgroundColorCard = undefined;
  } else {
    backgroundColorCard = isActive ? cssColor : undefined;
  }

  // Generate threshold CSS variables
  const thresholdVars: Record<string, string | undefined> = {};
  if (thresholds) {
    if (thresholds.hot && thresholds.hotColor) {
      thresholdVars['--threshold-hot-color'] = thresholds.hotColor;
    }
    if (thresholds.humid && thresholds.humidColor) {
      thresholdVars['--threshold-humid-color'] = thresholds.humidColor;
    }
  }

  // Return complete style map
  return styleMap({
    '--background-color-card': backgroundColorCard,
    '--state-color-card-theme': themeOverride,
    '--background-filter': filter,
    ...thresholdVars,
    ...config.styles?.card,
  });
};
