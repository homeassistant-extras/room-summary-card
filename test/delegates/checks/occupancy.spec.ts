import { getAlarmCssVars } from '@delegates/checks/occupancy';
import type { AlarmConfig } from '@type/config';
import { expect } from 'chai';

describe('occupancy.ts', () => {
  describe('getAlarmCssVars', () => {
    const green = 'var(--success-color)';

    it('should use the default color for border and icon', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
      };
      const result = getAlarmCssVars(config, green);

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
      const result = getAlarmCssVars(config, green);

      expect(result['--alarm-card-border']).to.equal('3px solid #ff0000');
      expect(result['--alarm-card-border-color']).to.equal('#ff0000');
    });

    it('should use custom icon color when provided', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        icon_color: '#00ff00',
      };
      const result = getAlarmCssVars(config, green);

      expect(result['--alarm-icon-color']).to.equal('#00ff00');
    });

    it('should resolve HA color names and ones with spaces to CSS variables', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        card_border_color: 'deep-purple',
        icon_color: 'accent',
      };
      const result = getAlarmCssVars(config, green);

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
      const result = getAlarmCssVars(config, green);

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
      const result = getAlarmCssVars(config, green);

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
      const result = getAlarmCssVars(config, green);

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
      const result = getAlarmCssVars(config, green);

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
      const result = getAlarmCssVars(config, green);

      expect(result).to.deep.equal({});
    });

    it('should combine custom colors with disabled options correctly', () => {
      const config: AlarmConfig = {
        entities: ['binary_sensor.motion_1'],
        card_border_color: '#ff0000',
        icon_color: '#00ff00',
        options: ['disabled_card_styles_animation', 'disable_icon_animation'],
      };
      const result = getAlarmCssVars(config, green);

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
      const result = getAlarmCssVars(config, green);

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

    it('should fall back to the primary color without a default', () => {
      const result = getAlarmCssVars({ entities: ['binary_sensor.x'] });

      expect(result['--alarm-card-border-color']).to.equal(
        'var(--primary-color)',
      );
      expect(result['--alarm-icon-color']).to.equal('var(--primary-color)');
    });

    describe('color shorthand', () => {
      it('should set border and icon from color', () => {
        const result = getAlarmCssVars(
          { entities: ['binary_sensor.x'], color: 'pink' },
          green,
        );

        expect(result['--alarm-card-border']).to.equal(
          '3px solid var(--pink-color)',
        );
        expect(result['--alarm-card-border-color']).to.equal(
          'var(--pink-color)',
        );
        expect(result['--alarm-icon-color']).to.equal('var(--pink-color)');
      });

      it('should let card_border_color and icon_color override color', () => {
        const result = getAlarmCssVars(
          {
            entities: ['binary_sensor.x'],
            color: 'pink',
            card_border_color: '#00E676',
            icon_color: 'red',
          },
          green,
        );

        expect(result['--alarm-card-border-color']).to.equal('#00E676');
        expect(result['--alarm-icon-color']).to.equal('var(--red-color)');
      });

      it('should use color for the side that has no specific override', () => {
        const result = getAlarmCssVars(
          { entities: ['binary_sensor.x'], color: 'teal', icon_color: 'red' },
          green,
        );

        expect(result['--alarm-card-border-color']).to.equal(
          'var(--teal-color)',
        );
        expect(result['--alarm-icon-color']).to.equal('var(--red-color)');
      });
    });
  });
});
