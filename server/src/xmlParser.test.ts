import { describe, it, expect } from 'vitest';
import { getBusinessPartnersSummary, BusinessPartner } from './xmlParser';

function createMockPartner(overrides: Partial<BusinessPartner> = {}): BusinessPartner {
  return {
    dmsId: '100001',
    mdmId: 'uuid-123',
    salutation: 'Mr.',
    firstName: 'John',
    lastName: 'Doe',
    fullName: 'John Doe',
    dateOfBirth: '1990-01-15',
    yearOfBirth: 1990,
    gender: 'Male',
    customerGroup: 'KND',
    address: {
      id: 'addr-1',
      isStandard: true,
      street: 'Main Street',
      houseNumber: '42',
      postalCode: '1010',
      city: 'Vienna',
      country: 'Austria',
      countryCode: 'AT',
    },
    phones: [{ id: 'phone-1', number: '+43123456789', isMobile: true, isSmsReady: true }],
    emails: ['john.doe@example.com'],
    ...overrides,
  };
}

describe('xmlParser', () => {
  describe('getBusinessPartnersSummary', () => {
    it('returns summary for empty array', () => {
      const summary = getBusinessPartnersSummary([]);

      expect(summary).toContain('Total Records: 0 business partners');
      expect(summary).toContain('Cities: 0 unique cities');
    });

    it('includes partner count', () => {
      const partners = [createMockPartner(), createMockPartner({ dmsId: '100002' })];
      const summary = getBusinessPartnersSummary(partners);

      expect(summary).toContain('Total Records: 2 business partners');
    });

    it('aggregates unique cities', () => {
      const partners = [
        createMockPartner({ address: { ...createMockPartner().address, city: 'Vienna' } }),
        createMockPartner({ address: { ...createMockPartner().address, city: 'Salzburg' } }),
        createMockPartner({ address: { ...createMockPartner().address, city: 'Vienna' } }),
      ];
      const summary = getBusinessPartnersSummary(partners);

      expect(summary).toContain('Cities: 2 unique cities');
    });

    it('aggregates genders', () => {
      const partners = [
        createMockPartner({ gender: 'Male' }),
        createMockPartner({ gender: 'Female' }),
      ];
      const summary = getBusinessPartnersSummary(partners);

      expect(summary).toContain('Male');
      expect(summary).toContain('Female');
    });

    it('counts phones and emails', () => {
      const partners = [
        createMockPartner({
          phones: [
            { id: '1', number: '123', isMobile: true, isSmsReady: true },
            { id: '2', number: '456', isMobile: false, isSmsReady: false },
          ],
          emails: ['a@b.com', 'c@d.com'],
        }),
        createMockPartner({
          phones: [{ id: '3', number: '789', isMobile: true, isSmsReady: true }],
          emails: [],
        }),
      ];
      const summary = getBusinessPartnersSummary(partners);

      expect(summary).toContain('Phone numbers: 3 total (2 mobile)');
      expect(summary).toContain('Email addresses: 2 total');
      expect(summary).toContain('Partners with email: 1');
      expect(summary).toContain('Partners with mobile: 2');
    });

    it('calculates birth year range', () => {
      const partners = [
        createMockPartner({ yearOfBirth: 1950 }),
        createMockPartner({ yearOfBirth: 2000 }),
        createMockPartner({ yearOfBirth: 1975 }),
      ];
      const summary = getBusinessPartnersSummary(partners);

      expect(summary).toContain('range: 1950-2000');
    });

    it('handles partners with no birth year', () => {
      const partners = [createMockPartner({ yearOfBirth: 0 })];
      const summary = getBusinessPartnersSummary(partners);

      expect(summary).toContain('range: 0-0');
    });
  });
});
