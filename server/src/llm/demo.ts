import { BusinessPartner } from '@/xmlParser';
import { searchPartners, getStatistics, formatPartner } from '@/llm/tools';
import { ChatMessage } from '@/llm/types';

function getLastCityOffset(history: ChatMessage[]): number | null {
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === 'assistant') {
      const content = history[i].content.toLowerCase();
      if (content.includes('cities')) {
        const matches = content.match(/(\d+)\.\s*\*\*[^*]+\*\*/g);
        if (matches) {
          return parseInt(matches[matches.length - 1].match(/(\d+)/)?.[1] || '10');
        }
      }
      break;
    }
  }
  return null;
}

export function handleDemoQuery(
  question: string,
  partners: BusinessPartner[],
  history: ChatMessage[] = []
): string {
  const q = question.toLowerCase();

  // Follow-up: "next 10", "more"
  if (/next|more|continue/i.test(q)) {
    const offset = getLastCityOffset(history);
    if (offset) {
      const stats = getStatistics(partners, { metric: 'city_distribution', top: 1000 }) as {
        topCities: Record<string, number>;
        uniqueCities: number;
      };
      const allCities = Object.entries(stats.topCities);
      const nextCities = allCities.slice(offset, offset + 10);

      if (nextCities.length === 0) {
        return `That's all! **${stats.uniqueCities}** cities total.`;
      }

      const cityList = nextCities
        .map(([city, count], i) => `${offset + i + 1}. **${city}** - ${count.toLocaleString()}`)
        .join('\n');

      return `**Cities ${offset + 1}-${offset + nextCities.length}:**\n\n${cityList}`;
    }
    return `Nothing to continue. Try "which cities have the most partners?" first.`;
  }

  // Count
  if (/how many|total|count/i.test(q)) {
    return `There are **${partners.length.toLocaleString()}** business partners.`;
  }

  // Cities
  if (/city|cities/i.test(q)) {
    const stats = getStatistics(partners, { metric: 'city_distribution', top: 10 }) as {
      topCities: Record<string, number>;
      uniqueCities: number;
    };
    const cityList = Object.entries(stats.topCities)
      .map(([city, count], i) => `${i + 1}. **${city}** - ${count.toLocaleString()}`)
      .join('\n');
    return `**Top 10 Cities:**\n\n${cityList}\n\n*${stats.uniqueCities} cities total. Say "next 10" for more.*`;
  }

  // Gender
  if (/gender/i.test(q)) {
    const stats = getStatistics(partners, { metric: 'gender_distribution' }) as {
      genderDistribution: Record<string, number>;
    };
    const total = Object.values(stats.genderDistribution).reduce((a, b) => a + b, 0);
    const lines = Object.entries(stats.genderDistribution).map(([gender, count]) => {
      const percent = Math.round((count / total) * 100);
      return `- ${gender}: **${count.toLocaleString()}** (${percent}%)`;
    });
    return `**Gender:**\n\n${lines.join('\n')}`;
  }

  // Search by city: "from Vienna"
  const cityMatch = q.match(/from\s+(\w+)/i);
  if (cityMatch) {
    const found = searchPartners(partners, { city: cityMatch[1], limit: 5 });
    return found.length
      ? `**From ${cityMatch[1]}:**\n\n${found.map(formatPartner).join('\n')}`
      : `No partners in ${cityMatch[1]}`;
  }

  // Search by name: "named Josef", "called Josef", "find Josef"
  const nameMatch = q.match(/(?:named|called)\s+(\w+)/i) || q.match(/(?:find|search for)\s+(\w+)/i);
  if (nameMatch) {
    const name = nameMatch[1];
    const found = partners
      .filter(
        (p) =>
          p.firstName.toLowerCase().includes(name.toLowerCase()) ||
          p.lastName.toLowerCase().includes(name.toLowerCase())
      )
      .slice(0, 5);
    return found.length
      ? `**Partners named "${name}":**\n\n${found.map(formatPartner).join('\n')}`
      : `No partners named "${name}"`;
  }

  return (
    `**Demo mode** - try:\n` +
    `- "How many partners are there?"\n` +
    `- "Which cities have the most partners?"\n` +
    `- "What is the gender breakdown?"\n` +
    `- "Show me partners from Vienna"\n` +
    `- "Search for someone named Josef"\n\n` +
    `*Use an OpenAI key for natural conversation.*`
  );
}
