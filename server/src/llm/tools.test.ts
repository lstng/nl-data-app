import { describe, it, expect } from 'vitest';
import { searchPartners, getStatistics, formatPartner, executeFunctionCall } from './tools';
import { BusinessPartner } from '@/xmlParser';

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

describe('tools', () => {
  describe('searchPartners', () => {
    const partners = [
      createMockPartner({ firstName: 'John', lastName: 'Doe', gender: 'Male' }),
      createMockPartner({
        firstName: 'Jane',
        lastName: 'Smith',
        gender: 'Female',
        address: { ...createMockPartner().address, city: 'Salzburg' },
      }),
      createMockPartner({ firstName: 'Bob', lastName: 'Johnson', gender: 'Male' }),
    ];

    it('returns all partners when no filters', () => {
      const results = searchPartners(partners, {});
      expect(results).toHaveLength(3);
    });

    it('filters by firstName (case-insensitive)', () => {
      const results = searchPartners(partners, { firstName: 'jane' });
      expect(results).toHaveLength(1);
      expect(results[0].firstName).toBe('Jane');
    });

    it('filters by lastName', () => {
      const results = searchPartners(partners, { lastName: 'doe' });
      expect(results).toHaveLength(1);
      expect(results[0].lastName).toBe('Doe');
    });

    it('filters by city', () => {
      const results = searchPartners(partners, { city: 'salzburg' });
      expect(results).toHaveLength(1);
      expect(results[0].address.city).toBe('Salzburg');
    });

    it('filters by gender', () => {
      const results = searchPartners(partners, { gender: 'Male' });
      expect(results).toHaveLength(2);
    });

    it('filters by age range', () => {
      const currentYear = new Date().getFullYear();
      const partnersWithAges = [
        createMockPartner({ yearOfBirth: currentYear - 25 }), // 25 years old
        createMockPartner({ yearOfBirth: currentYear - 35 }), // 35 years old
        createMockPartner({ yearOfBirth: currentYear - 45 }), // 45 years old
      ];

      const results = searchPartners(partnersWithAges, { minAge: 30, maxAge: 40 });
      expect(results).toHaveLength(1);
      expect(results[0].yearOfBirth).toBe(currentYear - 35);
    });

    it('filters by hasEmail', () => {
      const mixedPartners = [
        createMockPartner({ emails: ['test@example.com'] }),
        createMockPartner({ emails: [] }),
      ];

      const results = searchPartners(mixedPartners, { hasEmail: true });
      expect(results).toHaveLength(1);
    });

    it('filters by hasMobile', () => {
      const mixedPartners = [
        createMockPartner({
          phones: [{ id: '1', number: '123', isMobile: true, isSmsReady: true }],
        }),
        createMockPartner({
          phones: [{ id: '2', number: '456', isMobile: false, isSmsReady: false }],
        }),
        createMockPartner({ phones: [] }),
      ];

      const results = searchPartners(mixedPartners, { hasMobile: true });
      expect(results).toHaveLength(1);
    });

    it('respects limit parameter', () => {
      const results = searchPartners(partners, { limit: 2 });
      expect(results).toHaveLength(2);
    });

    it('caps limit at 100', () => {
      const manyPartners = Array.from({ length: 150 }, (_, i) =>
        createMockPartner({ dmsId: String(i) })
      );

      const results = searchPartners(manyPartners, { limit: 200 });
      expect(results).toHaveLength(100);
    });

    it('combines multiple filters', () => {
      const results = searchPartners(partners, { gender: 'Female', city: 'salzburg' });
      expect(results).toHaveLength(1);
      expect(results[0].firstName).toBe('Jane');
    });
  });

  describe('getStatistics', () => {
    const partners = [
      createMockPartner({ gender: 'Male', yearOfBirth: 1980 }),
      createMockPartner({ gender: 'Female', yearOfBirth: 1990 }),
      createMockPartner({ gender: 'Male', yearOfBirth: 1985 }),
    ];

    it('returns total_count', () => {
      const stats = getStatistics(partners, { metric: 'total_count' });
      expect(stats).toEqual({ totalPartners: 3 });
    });

    it('returns gender_distribution', () => {
      const stats = getStatistics(partners, { metric: 'gender_distribution' }) as {
        genderDistribution: Record<string, number>;
      };
      expect(stats.genderDistribution).toEqual({ Male: 2, Female: 1 });
    });

    it('returns age_distribution with decades', () => {
      const currentYear = new Date().getFullYear();
      const partnersWithAges = [
        createMockPartner({ yearOfBirth: currentYear - 25 }),
        createMockPartner({ yearOfBirth: currentYear - 35 }),
        createMockPartner({ yearOfBirth: currentYear - 38 }),
      ];

      const stats = getStatistics(partnersWithAges, { metric: 'age_distribution' }) as {
        ageDistribution: Record<string, number>;
        averageAge: number;
      };

      expect(stats.ageDistribution['20s']).toBe(1);
      expect(stats.ageDistribution['30s']).toBe(2);
      expect(stats.averageAge).toBe(33); // (25 + 35 + 38) / 3 rounded
    });

    it('returns city_distribution with top cities', () => {
      const cityPartners = [
        createMockPartner({ address: { ...createMockPartner().address, city: 'Vienna' } }),
        createMockPartner({ address: { ...createMockPartner().address, city: 'Vienna' } }),
        createMockPartner({ address: { ...createMockPartner().address, city: 'Salzburg' } }),
      ];

      const stats = getStatistics(cityPartners, { metric: 'city_distribution', top: 5 }) as {
        topCities: Record<string, number>;
        uniqueCities: number;
      };

      expect(stats.topCities).toEqual({ Vienna: 2, Salzburg: 1 });
      expect(stats.uniqueCities).toBe(2);
    });

    it('returns email_coverage', () => {
      const mixedPartners = [
        createMockPartner({ emails: ['a@b.com'] }),
        createMockPartner({ emails: [] }),
      ];

      const stats = getStatistics(mixedPartners, { metric: 'email_coverage' }) as {
        partnersWithEmail: number;
        emailCoveragePercent: number;
      };

      expect(stats.partnersWithEmail).toBe(1);
      expect(stats.emailCoveragePercent).toBe(50);
    });

    it('returns mobile_coverage', () => {
      const mixedPartners = [
        createMockPartner({
          phones: [{ id: '1', number: '123', isMobile: true, isSmsReady: true }],
        }),
        createMockPartner({
          phones: [{ id: '2', number: '456', isMobile: false, isSmsReady: false }],
        }),
      ];

      const stats = getStatistics(mixedPartners, { metric: 'mobile_coverage' }) as {
        partnersWithMobile: number;
        mobileCoveragePercent: number;
      };

      expect(stats.partnersWithMobile).toBe(1);
      expect(stats.mobileCoveragePercent).toBe(50);
    });

    it('returns error for unknown metric', () => {
      const stats = getStatistics(partners, { metric: 'unknown_metric' });
      expect(stats).toEqual({ error: 'Unknown metric' });
    });
  });

  describe('formatPartner', () => {
    it('formats partner with all fields', () => {
      const partner = createMockPartner();
      const formatted = formatPartner(partner);

      expect(formatted).toContain('John Doe');
      expect(formatted).toContain('Male');
      expect(formatted).toContain('Vienna');
      expect(formatted).toContain('+43123456789 (mobile)');
      expect(formatted).toContain('john.doe@example.com');
    });

    it('handles partner without phone', () => {
      const partner = createMockPartner({ phones: [] });
      const formatted = formatPartner(partner);

      expect(formatted).toContain('no phone');
    });

    it('handles partner without email', () => {
      const partner = createMockPartner({ emails: [] });
      const formatted = formatPartner(partner);

      expect(formatted).toContain('no email');
    });

    it('shows non-mobile phones without marker', () => {
      const partner = createMockPartner({
        phones: [{ id: '1', number: '123', isMobile: false, isSmsReady: false }],
      });
      const formatted = formatPartner(partner);

      expect(formatted).toContain('123');
      expect(formatted).not.toContain('(mobile)');
    });
  });

  describe('executeFunctionCall', () => {
    const partners = [createMockPartner()];

    it('executes search_partners', () => {
      const result = executeFunctionCall('search_partners', { city: 'Vienna' }, partners) as {
        count: number;
        partners: string[];
      };

      expect(result.count).toBe(1);
      expect(result.partners).toHaveLength(1);
    });

    it('executes get_statistics', () => {
      const result = executeFunctionCall('get_statistics', { metric: 'total_count' }, partners) as {
        totalPartners: number;
      };

      expect(result.totalPartners).toBe(1);
    });

    it('returns error for unknown function', () => {
      const result = executeFunctionCall('unknown_function', {}, partners) as { error: string };

      expect(result.error).toContain('Unknown function');
    });
  });
});
