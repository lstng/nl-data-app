import type OpenAI from 'openai';
import { BusinessPartner, getBusinessPartnersSummary } from '@/xmlParser';

export const openaiTools: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'search_partners',
      description: 'Search business partners by various criteria.',
      parameters: {
        type: 'object',
        properties: {
          firstName: { type: 'string', description: 'Filter by first name' },
          lastName: { type: 'string', description: 'Filter by last name' },
          city: { type: 'string', description: 'Filter by city' },
          gender: { type: 'string', enum: ['Male', 'Female'] },
          minAge: { type: 'number', description: 'Minimum age' },
          maxAge: { type: 'number', description: 'Maximum age' },
          hasEmail: { type: 'boolean' },
          hasMobile: { type: 'boolean' },
          limit: { type: 'number', description: 'Max results' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_statistics',
      description: 'Get aggregate statistics.',
      parameters: {
        type: 'object',
        properties: {
          metric: {
            type: 'string',
            enum: [
              'total_count',
              'gender_distribution',
              'age_distribution',
              'city_distribution',
              'email_coverage',
              'mobile_coverage',
            ],
          },
          top: { type: 'number' },
        },
        required: ['metric'],
      },
    },
  },
];

export function searchPartners(
  partners: BusinessPartner[],
  params: {
    firstName?: string;
    lastName?: string;
    city?: string;
    gender?: string;
    minAge?: number;
    maxAge?: number;
    hasEmail?: boolean;
    hasMobile?: boolean;
    limit?: number;
  }
): BusinessPartner[] {
  const currentYear = new Date().getFullYear();
  let results = partners;

  if (params.firstName) {
    const search = params.firstName.toLowerCase();
    results = results.filter((p) => p.firstName.toLowerCase().includes(search));
  }
  if (params.lastName) {
    const search = params.lastName.toLowerCase();
    results = results.filter((p) => p.lastName.toLowerCase().includes(search));
  }
  if (params.city) {
    const search = params.city.toLowerCase();
    results = results.filter((p) => p.address.city.toLowerCase().includes(search));
  }
  if (params.gender) {
    results = results.filter((p) => p.gender === params.gender);
  }
  if (params.minAge !== undefined) {
    results = results.filter((p) => currentYear - p.yearOfBirth >= params.minAge!);
  }
  if (params.maxAge !== undefined) {
    results = results.filter((p) => currentYear - p.yearOfBirth <= params.maxAge!);
  }
  if (params.hasEmail) {
    results = results.filter((p) => p.emails.length > 0);
  }
  if (params.hasMobile) {
    results = results.filter((p) => p.phones.some((ph) => ph.isMobile));
  }

  return results.slice(0, Math.min(params.limit || 20, 100));
}

export function getStatistics(
  partners: BusinessPartner[],
  params: { metric: string; top?: number }
): Record<string, unknown> {
  const currentYear = new Date().getFullYear();
  const top = params.top || 10;

  switch (params.metric) {
    case 'total_count':
      return { totalPartners: partners.length };

    case 'gender_distribution': {
      const dist: Record<string, number> = {};
      partners.forEach((p) => {
        dist[p.gender] = (dist[p.gender] || 0) + 1;
      });
      return { genderDistribution: dist };
    }

    case 'age_distribution': {
      const ages = partners.map((p) => currentYear - p.yearOfBirth);
      const decades: Record<string, number> = {};
      ages.forEach((age) => {
        const decade = `${Math.floor(age / 10) * 10}s`;
        decades[decade] = (decades[decade] || 0) + 1;
      });
      return {
        ageDistribution: decades,
        averageAge: ages.length > 0 ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length) : 0,
      };
    }

    case 'city_distribution': {
      const cities: Record<string, number> = {};
      partners.forEach((p) => {
        cities[p.address.city] = (cities[p.address.city] || 0) + 1;
      });
      const sorted = Object.entries(cities)
        .sort((a, b) => b[1] - a[1])
        .slice(0, top);
      return { topCities: Object.fromEntries(sorted), uniqueCities: Object.keys(cities).length };
    }

    case 'email_coverage': {
      const withEmail = partners.filter((p) => p.emails.length > 0).length;
      return {
        partnersWithEmail: withEmail,
        emailCoveragePercent: Math.round((withEmail / partners.length) * 100),
      };
    }

    case 'mobile_coverage': {
      const withMobile = partners.filter((p) => p.phones.some((ph) => ph.isMobile)).length;
      return {
        partnersWithMobile: withMobile,
        mobileCoveragePercent: Math.round((withMobile / partners.length) * 100),
      };
    }

    default:
      return { error: 'Unknown metric' };
  }
}

export function formatPartner(partner: BusinessPartner): string {
  const phones = partner.phones
    .map((p) => `${p.number}${p.isMobile ? ' (mobile)' : ''}`)
    .join(', ');
  return `- ${partner.fullName} (${partner.gender}, ${new Date().getFullYear() - partner.yearOfBirth}yo) - ${partner.address.city} - ${phones || 'no phone'} - ${partner.emails[0] || 'no email'}`;
}

type ToolHandler = (partners: BusinessPartner[], args: Record<string, unknown>) => unknown;

const toolHandlers: Record<string, ToolHandler> = {
  search_partners: (partners, args) => {
    const found = searchPartners(partners, args);
    return {
      count: found.length,
      partners: found.map(formatPartner),
    };
  },
  get_statistics: (partners, args) => {
    return getStatistics(partners, args as { metric: string; top?: number });
  },
};

export function executeFunctionCall(
  name: string,
  args: Record<string, unknown>,
  partners: BusinessPartner[]
): unknown {
  const handler = toolHandlers[name];
  if (!handler) {
    return { error: `Unknown function: ${name}` };
  }
  return handler(partners, args);
}

export function getSystemPrompt(partners: BusinessPartner[]): string {
  const summary = getBusinessPartnersSummary(partners);

  return `You are AI, a helpful assistant that answers questions about a business partners dataset (Austrian DMS data).

${summary}

Guidelines:
- Use the tools to query data. Don't make up information.
- Format responses in a friendly, readable way using markdown.
- Use bullet points and bold text to highlight key numbers.
- Don't dump raw JSON - present data in a human-friendly format.
- Be concise but informative.`;
}
