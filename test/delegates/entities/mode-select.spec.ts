import {
  getModeSelect,
  supportsModeSelect,
} from '@delegates/entities/mode-select';
import type { HomeAssistant } from '@homeassistant-extras/hass/types';
import { createStateEntity as s } from '@test/test-helpers';
import type { EntityConfig } from '@type/config/entity';
import type { EntityInformation } from '@type/room';
import { expect } from 'chai';
import { stub } from 'sinon';

const climate = s('climate', 'living_room', 'cool', {
  hvac_modes: ['heat', 'cool', 'heat_cool', 'off'],
});
const waterHeater = s('water_heater', 'tank', 'eco', {
  operation_list: ['off', 'eco', 'electric'],
  operation_mode: 'eco',
});

const info = (
  state: EntityInformation['state'],
  mode_select: EntityConfig['mode_select'],
): EntityInformation => ({
  config: { entity_id: state?.entity_id ?? 'x.y', mode_select },
  state,
});

describe('mode-select.ts', () => {
  it('only supports climate and water heater entities', () => {
    expect(supportsModeSelect('climate.a')).to.be.true;
    expect(supportsModeSelect('water_heater.a')).to.be.true;
    expect(supportsModeSelect('light.a')).to.be.false;
  });

  it('returns undefined when off, unsupported, missing state or no modes match', () => {
    expect(getModeSelect(info(climate, undefined))).to.be.undefined;
    expect(getModeSelect(info(s('light', 'lamp'), true))).to.be.undefined;
    expect(getModeSelect(info(undefined, true))).to.be.undefined;
    expect(getModeSelect(info(climate, { modes: ['dry'] }))).to.be.undefined;
  });

  it('uses HA tile order for every mode, or the user order for picked modes', () => {
    expect(getModeSelect(info(climate, true))!.modes).to.deep.equal([
      'off',
      'cool',
      'heat',
      'heat_cool',
    ]);
    expect(
      getModeSelect(info(climate, { modes: ['heat', 'dry', 'off'] }))!.modes,
    ).to.deep.equal(['heat', 'off']);
    expect(getModeSelect(info(climate, {}))!.value).to.equal('cool');
  });

  it('stacks icons by default and uses the menu when picked', () => {
    expect(getModeSelect(info(climate, true))!.style).to.equal('icons');
    const menu = getModeSelect(info(climate, { style: 'menu' }))!;
    expect(menu.style).to.equal('menu');
    expect(menu.modes).to.have.lengthOf(4);
  });

  it('reads the water heater mode from operation_mode and calls the domain service', async () => {
    const select = getModeSelect(info(waterHeater, true))!;
    expect(select.modes).to.deep.equal(['off', 'eco', 'electric']);
    expect(select.value).to.equal('eco');

    const callService = stub().resolves();
    await select.setMode({ callService } as any as HomeAssistant, 'electric');
    expect(
      callService.calledOnceWith('water_heater', 'set_operation_mode', {
        entity_id: 'water_heater.tank',
        operation_mode: 'electric',
      }),
    ).to.be.true;
  });
});
