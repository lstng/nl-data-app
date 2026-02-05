export interface PhoneChannel {
  id: string;
  number: string;
  isMobile: boolean;
  isSmsReady: boolean;
}

export interface Address {
  id: string;
  isStandard: boolean;
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  country: string;
  countryCode: string;
}

export interface BusinessPartner {
  dmsId: string;
  mdmId: string;
  salutation: string;
  firstName: string;
  lastName: string;
  fullName: string;
  dateOfBirth: string;
  yearOfBirth: number;
  gender: string;
  customerGroup: string;
  address: Address;
  phones: PhoneChannel[];
  emails: string[];
}
