import {
  getGasCssVars,
  getOccupancyCssVars,
  getSmokeCssVars,
  getWaterCssVars,
} from '@delegates/checks/occupancy';
import type { AlarmConfig } from '@type/config';
import { expect } from 'chai';

describe('occupancy.ts', () => {
  describe('getOccupancyCssVars', () => {
    it('should return empty object when no config is provided', () => {
      const result = getOccupancyCssVars(false);
      expect(result).to.deep.equal({});
    });

    it('should return empty object when not occupied', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        card_border_color: '#00ff00',
        icon_color: '#ff0000',
      };
      const result = getOccupancyCssVars(false, config);
      expect(result).to.deep.equal({});
    });

    it('should return card border styles when occupied with default colors', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
      };
      const result = getOccupancyCssVars(true, config);

      expect(result).to.deep.equal({
        '--alarm-card-border': '3px solid var(--success-color)',
        '--alarm-card-border-color': 'var(--success-color)',
        '--alarm-card-animation':
          'alarm-pulse 2s ease-in-out infinite alternate',
        '--alarm-icon-color': 'var(--success-color)',
        '--alarm-icon-animation':
          'icon-breathe 3s ease-in-out infinite alternate',
      });
    });

    it('should use custom card border color when provided', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        card_border_color: '#ff0000',
      };
      const result = getOccupancyCssVars(true, config);

      expect(result['--alarm-card-border']).to.equal('3px solid #ff0000');
      expect(result['--alarm-card-border-color']).to.equal('#ff0000');
    });

    it('should use custom icon color when provided', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        icon_color: '#00ff00',
      };
      const result = getOccupancyCssVars(true, config);

      expect(result['--alarm-icon-color']).to.equal('#00ff00');
    });

    it('should resolve HA color names and ones with spaces to CSS variables', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        card_border_color: 'deep-purple',
        icon_color: 'accent',
      };
      const result = getOccupancyCssVars(true, config);

      expect(result['--alarm-card-border']).to.equal(
        '3px solid var(--deep-purple-color)',
      );
      expect(result['--alarm-card-border-color']).to.equal(
        'var(--deep-purple-color)',
      );
      expect(result['--alarm-icon-color']).to.equal('var(--accent-color)');
    });

    it('should disable card border styles when disabled_card_styles option is set', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        options: ['disabled_card_styles'],
      };
      const result = getOccupancyCssVars(true, config);

      expect(result['--alarm-card-border']).to.be.undefined;
      expect(result['--alarm-card-border-color']).to.be.undefined;
      expect(result['--alarm-card-animation']).to.be.undefined;
      expect(result['--alarm-icon-color']).to.equal('var(--success-color)');
      expect(result['--alarm-icon-animation']).to.equal(
        'icon-breathe 3s ease-in-out infinite alternate',
      );
    });

    it('should disable card border animation when disabled_card_styles_animation option is set', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        options: ['disabled_card_styles_animation'],
      };
      const result = getOccupancyCssVars(true, config);

      expect(result['--alarm-card-border']).to.equal(
        '3px solid var(--success-color)',
      );
      expect(result['--alarm-card-border-color']).to.equal(
        'var(--success-color)',
      );
      expect(result['--alarm-card-animation']).to.be.undefined;
      expect(result['--alarm-icon-color']).to.equal('var(--success-color)');
      expect(result['--alarm-icon-animation']).to.equal(
        'icon-breathe 3s ease-in-out infinite alternate',
      );
    });

    it('should disable icon styles when disable_icon_styles option is set', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        options: ['disable_icon_styles'],
      };
      const result = getOccupancyCssVars(true, config);

      expect(result['--alarm-card-border']).to.equal(
        '3px solid var(--success-color)',
      );
      expect(result['--alarm-card-border-color']).to.equal(
        'var(--success-color)',
      );
      expect(result['--alarm-card-animation']).to.equal(
        'alarm-pulse 2s ease-in-out infinite alternate',
      );
      expect(result['--alarm-icon-color']).to.be.undefined;
      expect(result['--alarm-icon-animation']).to.be.undefined;
    });

    it('should disable icon animation when disable_icon_animation option is set', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        options: ['disable_icon_animation'],
      };
      const result = getOccupancyCssVars(true, config);

      expect(result['--alarm-card-border']).to.equal(
        '3px solid var(--success-color)',
      );
      expect(result['--alarm-card-border-color']).to.equal(
        'var(--success-color)',
      );
      expect(result['--alarm-card-animation']).to.equal(
        'alarm-pulse 2s ease-in-out infinite alternate',
      );
      expect(result['--alarm-icon-color']).to.equal('var(--success-color)');
      expect(result['--alarm-icon-animation']).to.be.undefined;
    });

    it('should handle multiple disable options simultaneously', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        options: [
          'disabled_card_styles',
          'disabled_card_styles_animation',
          'disable_icon_styles',
          'disable_icon_animation',
        ],
      };
      const result = getOccupancyCssVars(true, config);

      expect(result).to.deep.equal({});
    });

    it('should combine custom colors with disabled options correctly', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        card_border_color: '#ff0000',
        icon_color: '#00ff00',
        options: ['disabled_card_styles_animation', 'disable_icon_animation'],
      };
      const result = getOccupancyCssVars(true, config);

      expect(result).to.deep.equal({
        '--alarm-card-border': '3px solid #ff0000',
        '--alarm-card-border-color': '#ff0000',
        '--alarm-icon-color': '#00ff00',
      });
    });

    it('should handle undefined options array', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        options: undefined,
      };
      const result = getOccupancyCssVars(true, config);

      expect(result).to.deep.equal({
        '--alarm-card-border': '3px solid var(--success-color)',
        '--alarm-card-border-color': 'var(--success-color)',
        '--alarm-card-animation':
          'alarm-pulse 2s ease-in-out infinite alternate',
        '--alarm-icon-color': 'var(--success-color)',
        '--alarm-icon-animation':
          'icon-breathe 3s ease-in-out infinite alternate',
      });
    });
  });

  describe('getSmokeCssVars', () => {
    it('should return empty object when no config is provided', () => {
      const result = getSmokeCssVars(false);
      expect(result).to.deep.equal({});
    });

    it('should return empty object when smoke is not detected', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.smoke_1'],
        card_border_color: '#ff0000',
        icon_color: '#ff0000',
      };
      const result = getSmokeCssVars(false, config);
      expect(result).to.deep.equal({});
    });

    it('should return card border styles when smoke detected with default colors', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.smoke_1'],
      };
      const result = getSmokeCssVars(true, config);

      expect(result).to.deep.equal({
        '--alarm-card-border': '3px solid var(--error-color)',
        '--alarm-card-border-color': 'var(--error-color)',
        '--alarm-card-animation':
          'alarm-pulse 2s ease-in-out infinite alternate',
        '--alarm-icon-color': 'var(--error-color)',
        '--alarm-icon-animation':
          'icon-breathe 3s ease-in-out infinite alternate',
      });
    });

    it('should use custom card border color when provided', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.smoke_1'],
        card_border_color: '#ff0000',
      };
      const result = getSmokeCssVars(true, config);

      expect(result['--alarm-card-border']).to.equal('3px solid #ff0000');
      expect(result['--alarm-card-border-color']).to.equal('#ff0000');
    });

    it('should use custom icon color when provided', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.smoke_1'],
        icon_color: '#ff5722',
      };
      const result = getSmokeCssVars(true, config);

      expect(result['--alarm-icon-color']).to.equal('#ff5722');
    });

    it('should disable card border styles when disabled_card_styles option is set', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.smoke_1'],
        options: ['disabled_card_styles'],
      };
      const result = getSmokeCssVars(true, config);

      expect(result['--alarm-card-border']).to.be.undefined;
      expect(result['--alarm-card-border-color']).to.be.undefined;
      expect(result['--alarm-card-animation']).to.be.undefined;
      expect(result['--alarm-icon-color']).to.equal('var(--error-color)');
      expect(result['--alarm-icon-animation']).to.equal(
        'icon-breathe 3s ease-in-out infinite alternate',
      );
    });

    it('should disable card border animation when disabled_card_styles_animation option is set', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.smoke_1'],
        options: ['disabled_card_styles_animation'],
      };
      const result = getSmokeCssVars(true, config);

      expect(result['--alarm-card-border']).to.equal(
        '3px solid var(--error-color)',
      );
      expect(result['--alarm-card-border-color']).to.equal(
        'var(--error-color)',
      );
      expect(result['--alarm-card-animation']).to.be.undefined;
      expect(result['--alarm-icon-color']).to.equal('var(--error-color)');
      expect(result['--alarm-icon-animation']).to.equal(
        'icon-breathe 3s ease-in-out infinite alternate',
      );
    });

    it('should disable icon styles when disable_icon_styles option is set', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.smoke_1'],
        options: ['disable_icon_styles'],
      };
      const result = getSmokeCssVars(true, config);

      expect(result['--alarm-card-border']).to.equal(
        '3px solid var(--error-color)',
      );
      expect(result['--alarm-card-border-color']).to.equal(
        'var(--error-color)',
      );
      expect(result['--alarm-card-animation']).to.equal(
        'alarm-pulse 2s ease-in-out infinite alternate',
      );
      expect(result['--alarm-icon-color']).to.be.undefined;
      expect(result['--alarm-icon-animation']).to.be.undefined;
    });

    it('should disable icon animation when disable_icon_animation option is set', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.smoke_1'],
        options: ['disable_icon_animation'],
      };
      const result = getSmokeCssVars(true, config);

      expect(result['--alarm-card-border']).to.equal(
        '3px solid var(--error-color)',
      );
      expect(result['--alarm-card-border-color']).to.equal(
        'var(--error-color)',
      );
      expect(result['--alarm-card-animation']).to.equal(
        'alarm-pulse 2s ease-in-out infinite alternate',
      );
      expect(result['--alarm-icon-color']).to.equal('var(--error-color)');
      expect(result['--alarm-icon-animation']).to.be.undefined;
    });

    it('should handle multiple disable options simultaneously', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.smoke_1'],
        options: [
          'disabled_card_styles',
          'disabled_card_styles_animation',
          'disable_icon_styles',
          'disable_icon_animation',
        ],
      };
      const result = getSmokeCssVars(true, config);

      expect(result).to.deep.equal({});
    });

    it('should combine custom colors with disabled options correctly', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.smoke_1'],
        card_border_color: '#ff0000',
        icon_color: '#ff5722',
        options: ['disabled_card_styles_animation', 'disable_icon_animation'],
      };
      const result = getSmokeCssVars(true, config);

      expect(result).to.deep.equal({
        '--alarm-card-border': '3px solid #ff0000',
        '--alarm-card-border-color': '#ff0000',
        '--alarm-icon-color': '#ff5722',
      });
    });

    it('should handle undefined options array', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.smoke_1'],
        options: undefined,
      };
      const result = getSmokeCssVars(true, config);

      expect(result).to.deep.equal({
        '--alarm-card-border': '3px solid var(--error-color)',
        '--alarm-card-border-color': 'var(--error-color)',
        '--alarm-card-animation':
          'alarm-pulse 2s ease-in-out infinite alternate',
        '--alarm-icon-color': 'var(--error-color)',
        '--alarm-icon-animation':
          'icon-breathe 3s ease-in-out infinite alternate',
      });
    });
  });

  describe('getGasCssVars', () => {
    it('should return empty object when no config is provided', () => {
      const result = getGasCssVars(false);
      expect(result).to.deep.equal({});
    });

    it('should return empty object when gas is not detected', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.gas_1'],
        card_border_color: '#ff0000',
        icon_color: '#ff0000',
      };
      const result = getGasCssVars(false, config);
      expect(result).to.deep.equal({});
    });

    it('should return card border styles when gas detected with default colors', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.gas_1'],
      };
      const result = getGasCssVars(true, config);

      expect(result).to.deep.equal({
        '--alarm-card-border': '3px solid #FF9800',
        '--alarm-card-border-color': '#FF9800',
        '--alarm-card-animation':
          'alarm-pulse 2s ease-in-out infinite alternate',
        '--alarm-icon-color': '#FF9800',
        '--alarm-icon-animation':
          'icon-breathe 3s ease-in-out infinite alternate',
      });
    });

    it('should use custom card border color when provided', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.gas_1'],
        card_border_color: '#ff5722',
      };
      const result = getGasCssVars(true, config);

      expect(result['--alarm-card-border']).to.equal('3px solid #ff5722');
      expect(result['--alarm-card-border-color']).to.equal('#ff5722');
    });

    it('should use custom icon color when provided', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.gas_1'],
        icon_color: '#ff9800',
      };
      const result = getGasCssVars(true, config);

      expect(result['--alarm-icon-color']).to.equal('#ff9800');
    });

    it('should disable card border styles when disabled_card_styles option is set', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.gas_1'],
        options: ['disabled_card_styles'],
      };
      const result = getGasCssVars(true, config);

      expect(result['--alarm-card-border']).to.be.undefined;
      expect(result['--alarm-card-border-color']).to.be.undefined;
      expect(result['--alarm-card-animation']).to.be.undefined;
      expect(result['--alarm-icon-color']).to.equal('#FF9800');
      expect(result['--alarm-icon-animation']).to.equal(
        'icon-breathe 3s ease-in-out infinite alternate',
      );
    });

    it('should handle multiple disable options simultaneously', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.gas_1'],
        options: [
          'disabled_card_styles',
          'disabled_card_styles_animation',
          'disable_icon_styles',
          'disable_icon_animation',
        ],
      };
      const result = getGasCssVars(true, config);

      expect(result).to.deep.equal({});
    });
  });

  describe('getWaterCssVars', () => {
    it('should return empty object when no config is provided', () => {
      const result = getWaterCssVars(false);
      expect(result).to.deep.equal({});
    });

    it('should return empty object when water is not detected', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.water_1'],
        card_border_color: '#0000ff',
        icon_color: '#0000ff',
      };
      const result = getWaterCssVars(false, config);
      expect(result).to.deep.equal({});
    });

    it('should return card border styles when water detected with default colors', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.water_1'],
      };
      const result = getWaterCssVars(true, config);

      expect(result).to.deep.equal({
        '--alarm-card-border': '3px solid #2196F3',
        '--alarm-card-border-color': '#2196F3',
        '--alarm-card-animation':
          'alarm-pulse 2s ease-in-out infinite alternate',
        '--alarm-icon-color': '#2196F3',
        '--alarm-icon-animation':
          'icon-breathe 3s ease-in-out infinite alternate',
      });
    });

    it('should use custom card border color when provided', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.water_1'],
        card_border_color: '#03a9f4',
      };
      const result = getWaterCssVars(true, config);

      expect(result['--alarm-card-border']).to.equal('3px solid #03a9f4');
      expect(result['--alarm-card-border-color']).to.equal('#03a9f4');
    });

    it('should use custom icon color when provided', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.water_1'],
        icon_color: '#2196f3',
      };
      const result = getWaterCssVars(true, config);

      expect(result['--alarm-icon-color']).to.equal('#2196f3');
    });

    it('should disable card border styles when disabled_card_styles option is set', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.water_1'],
        options: ['disabled_card_styles'],
      };
      const result = getWaterCssVars(true, config);

      expect(result['--alarm-card-border']).to.be.undefined;
      expect(result['--alarm-card-border-color']).to.be.undefined;
      expect(result['--alarm-card-animation']).to.be.undefined;
      expect(result['--alarm-icon-color']).to.equal('#2196F3');
      expect(result['--alarm-icon-animation']).to.equal(
        'icon-breathe 3s ease-in-out infinite alternate',
      );
    });

    it('should handle multiple disable options simultaneously', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.water_1'],
        options: [
          'disabled_card_styles',
          'disabled_card_styles_animation',
          'disable_icon_styles',
          'disable_icon_animation',
        ],
      };
      const result = getWaterCssVars(true, config);

      expect(result).to.deep.equal({});
    });
  });
});
