import { parseString } from 'xml2js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { BusinessPartner, PhoneChannel, Address } from '@/types/businessPartner';

export type { BusinessPartner, PhoneChannel, Address } from '@/types/businessPartner';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let cachedPartners: BusinessPartner[] | null = null;

// --- Helper Functions ---

function ensureArray<T>(value: T | T[] | undefined | null): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function getTextValue(obj: unknown): string {
  if (obj === undefined || obj === null) return '';
  if (typeof obj === 'string') return obj;
  if (typeof obj === 'object' && '_' in obj) {
    return String((obj as Record<string, unknown>)._);
  }
  return String(obj);
}

function getBoolValue(obj: unknown): boolean {
  return getTextValue(obj).toLowerCase() === 'true';
}

// --- Extraction Functions ---

interface XmlNode {
  $?: Record<string, string>;
  [key: string]: unknown;
}

function extractIdentifiers(compound: XmlNode): { dmsId: string; mdmId: string } {
  const identifiers = (compound.PartnerIdentifier as XmlNode)?.ApplicationIdentifiers as XmlNode;
  const ids = ensureArray(identifiers?.ID as XmlNode[]);

  let dmsId = '';
  let mdmId = '';

  for (const id of ids) {
    const schemeID = id?.$?.schemeID;
    if (schemeID === 'DMS') dmsId = getTextValue(id);
    else if (schemeID === 'MDM') mdmId = getTextValue(id);
  }

  return { dmsId, mdmId };
}

interface PersonData {
  salutation: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  yearOfBirth: number;
  gender: string;
  customerGroup: string;
}

function extractPerson(person: XmlNode): PersonData {
  const name = person.Name as XmlNode | undefined;
  return {
    salutation: getTextValue(person.Salutation),
    firstName: getTextValue(name?.FirstName),
    lastName: getTextValue(name?.LastName),
    dateOfBirth: getTextValue(person.DateOfBirth),
    yearOfBirth: parseInt(getTextValue(person.YearOfBirth), 10) || 0,
    gender: getTextValue(person.Gender),
    customerGroup: getTextValue(person.CustomerGroup),
  };
}

function extractAddress(partner: XmlNode): Address {
  const addresses = (partner.Addresses as XmlNode)?.Address;
  const addr = ensureArray(addresses as XmlNode[])[0];
  const streetAddr = (addr?.AddressKindChoice as XmlNode)?.StreetAddress as XmlNode | undefined;
  const country = streetAddr?.Country as XmlNode | undefined;

  return {
    id: getTextValue(addr?.AddressID),
    isStandard: getBoolValue(addr?.IsStandardAddressIND),
    street: getTextValue(streetAddr?.Street),
    houseNumber: getTextValue(streetAddr?.HouseNumber),
    postalCode: getTextValue(streetAddr?.PostalCode),
    city: getTextValue(streetAddr?.City),
    country: country?.$?.name || getTextValue(country) || 'Austria',
    countryCode: getTextValue(country) || 'AT',
  };
}

function extractCommunicationChannels(partner: XmlNode): {
  phones: PhoneChannel[];
  emails: string[];
} {
  const channels = (partner.CommunicationChannels as XmlNode)?.CommunicationChannel;
  const channelList = ensureArray(channels as XmlNode[]);

  const phones: PhoneChannel[] = [];
  const emails: string[] = [];

  for (const channel of channelList) {
    const typeChoice = channel.ChannelTypeChoice as XmlNode | undefined;
    const channelType = getTextValue(typeChoice?.ChannelType);

    if (channelType === 'Phone') {
      const phone = typeChoice?.Phone as XmlNode | undefined;
      phones.push({
        id: getTextValue(channel.CommunicationChannelID),
        number: getTextValue(phone?.Number),
        isMobile: getBoolValue(phone?.MobileIND),
        isSmsReady: getBoolValue(phone?.SMSReadyIND),
      });
    } else if (channelType === 'Email') {
      const email = getTextValue(typeChoice?.Email);
      if (email) emails.push(email);
    }
  }

  return { phones, emails };
}

function parsePartnerFromCompound(compound: XmlNode): BusinessPartner | null {
  const partner = compound.Partner as XmlNode | undefined;
  const person = (partner?.PartnerKindChoice as XmlNode)?.Person as XmlNode | undefined;

  if (!person) return null;

  const { dmsId, mdmId } = extractIdentifiers(compound);
  const personData = extractPerson(person);
  const address = partner ? extractAddress(partner) : extractAddress({});
  const { phones, emails } = partner
    ? extractCommunicationChannels(partner)
    : { phones: [], emails: [] };

  return {
    dmsId,
    mdmId,
    ...personData,
    fullName: `${personData.firstName} ${personData.lastName}`.trim(),
    address,
    phones,
    emails,
  };
}

const XML_PARSE_OPTIONS = {
  explicitArray: false,
  tagNameProcessors: [(name: string) => name.replace(/^[a-z]+:/, '')],
  attrNameProcessors: [(name: string) => name.replace(/^[a-z]+:/, '')],
};

export async function parseBusinessPartnersXml(): Promise<BusinessPartner[]> {
  if (cachedPartners) return cachedPartners;

  const xmlPath = path.join(__dirname, '..', '..', 'data', 'mock-businesspartners.xml');
  const xmlContent = fs.readFileSync(xmlPath, 'utf-8');

  return new Promise((resolve, reject) => {
    parseString(xmlContent, XML_PARSE_OPTIONS, (err, result) => {
      if (err) {
        reject(err);
        return;
      }

      try {
        const root = result.BusinessPartners as XmlNode;
        const assignments = ensureArray(root.AssignBusinessPartner as XmlNode[]);

        const partners = assignments
          .map((assignment) =>
            parsePartnerFromCompound(assignment.BusinessPartnerCompound as XmlNode)
          )
          .filter((p): p is BusinessPartner => p !== null);

        cachedPartners = partners;
        resolve(partners);
      } catch (parseError) {
        reject(parseError);
      }
    });
  });
}

interface PartnerStats {
  cities: Set<string>;
  genders: Set<string>;
  salutations: Set<string>;
  totalPhones: number;
  mobilePhones: number;
  totalEmails: number;
  partnersWithEmail: number;
  partnersWithMobile: number;
  minYear: number;
  maxYear: number;
}

function aggregatePartnerStats(partners: BusinessPartner[]): PartnerStats {
  const stats: PartnerStats = {
    cities: new Set(),
    genders: new Set(),
    salutations: new Set(),
    totalPhones: 0,
    mobilePhones: 0,
    totalEmails: 0,
    partnersWithEmail: 0,
    partnersWithMobile: 0,
    minYear: Infinity,
    maxYear: 0,
  };

  for (const p of partners) {
    stats.cities.add(p.address.city);
    stats.genders.add(p.gender);
    stats.salutations.add(p.salutation);
    stats.totalPhones += p.phones.length;
    stats.totalEmails += p.emails.length;

    const mobileCount = p.phones.filter((ph) => ph.isMobile).length;
    stats.mobilePhones += mobileCount;

    if (p.emails.length > 0) stats.partnersWithEmail++;
    if (mobileCount > 0) stats.partnersWithMobile++;

    if (p.yearOfBirth > 0) {
      stats.minYear = Math.min(stats.minYear, p.yearOfBirth);
      stats.maxYear = Math.max(stats.maxYear, p.yearOfBirth);
    }
  }

  if (stats.minYear === Infinity) stats.minYear = 0;

  return stats;
}

function formatSummary(partnerCount: number, stats: PartnerStats): string {
  const sortedCities = [...stats.cities].sort();
  const topCities = sortedCities.slice(0, 5).join(', ');

  return `
Business Partner Dataset Summary:
================================

Total Records: ${partnerCount.toLocaleString()} business partners

Available Fields per Partner:
- dmsId: DMS system identifier (e.g., "100001")
- mdmId: MDM UUID identifier
- salutation: ${[...stats.salutations].join(', ')}
- firstName: First name
- lastName: Last name
- fullName: Combined first and last name
- dateOfBirth: Date of birth (YYYY-MM-DD format)
- yearOfBirth: Birth year (range: ${stats.minYear}-${stats.maxYear})
- gender: ${[...stats.genders].join(', ')}
- customerGroup: Customer classification (e.g., "KND")

Address Fields:
- address.street: Street name
- address.houseNumber: House/building number
- address.postalCode: Postal code
- address.city: City name
- address.country: Country name
- address.countryCode: Country code (AT)

Communication Channels:
- phones[]: Array of phone records
  - number: Phone number
  - isMobile: Boolean indicating mobile phone
  - isSmsReady: Boolean indicating SMS capability
- emails[]: Array of email addresses

Statistics:
- Cities: ${stats.cities.size} unique cities (top: ${topCities}...)
- Phone numbers: ${stats.totalPhones.toLocaleString()} total (${stats.mobilePhones.toLocaleString()} mobile)
- Email addresses: ${stats.totalEmails.toLocaleString()} total
- Partners with email: ${stats.partnersWithEmail.toLocaleString()}
- Partners with mobile: ${stats.partnersWithMobile.toLocaleString()}
`;
}

export function getBusinessPartnersSummary(partners: BusinessPartner[]): string {
  const stats = aggregatePartnerStats(partners);
  return formatSummary(partners.length, stats);
}
