import { getAttributeValue } from '@util/attribute-value';
import { expect } from 'chai';

describe('attribute-value.ts', () => {
  describe('getAttributeValue', () => {
    it('should return a top-level attribute', () => {
      expect(
        getAttributeValue({ hvac_action: 'heating' }, 'hvac_action'),
      ).to.equal('heating');
    });

    it('should walk a dot-notation path into nested objects', () => {
      const attributes = {
        specific_states: { hvac_off_reason: 'hvac_off_manual' },
      };
      expect(
        getAttributeValue(attributes, 'specific_states.hvac_off_reason'),
      ).to.equal('hvac_off_manual');
    });

    it('should prefer a literal key that contains dots', () => {
      const attributes = {
        'a.b': 'literal',
        a: { b: 'nested' },
      };
      expect(getAttributeValue(attributes, 'a.b')).to.equal('literal');
    });

    it('should return falsy nested values as-is', () => {
      expect(getAttributeValue({ a: { b: 0 } }, 'a.b')).to.equal(0);
      expect(getAttributeValue({ a: { b: false } }, 'a.b')).to.be.false;
    });

    it('should return undefined for missing or non-object segments', () => {
      const attributes = { a: { b: 'x' }, n: null, s: 'text' };
      expect(getAttributeValue(attributes, 'missing')).to.be.undefined;
      expect(getAttributeValue(attributes, 'a.c')).to.be.undefined;
      expect(getAttributeValue(attributes, 'a.b.c')).to.be.undefined;
      expect(getAttributeValue(attributes, 'n.x')).to.be.undefined;
      expect(getAttributeValue(attributes, 's.length')).to.be.undefined;
    });

    it('should return undefined when attributes are missing', () => {
      expect(getAttributeValue(undefined, 'a.b')).to.be.undefined;
      expect(getAttributeValue(null, 'a')).to.be.undefined;
    });
  });
});
