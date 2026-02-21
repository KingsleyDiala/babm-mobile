/**
 * Company Settings API
 * Read-only access to company settings for mobile app
 */

import { apiClient } from "./client";

// Type for File reference
export interface CompanySettingsFile {
  id: string;
  url: string;
  original_name: string;
  size: number;
  type: string;
}

// Type for Company Settings (read-only for mobile)
export interface CompanySettings {
  id: string;
  // Basic Info
  company_name: string;
  company_email?: string | null;
  company_website?: string | null;
  company_phone_1?: string | null;
  company_phone_2?: string | null;
  // Address
  address?: string | null;
  city?: string | null;
  postcode?: string | null;
  country?: string | null;
  // Legal Info
  tax_id?: string | null;
  vat_number?: string | null;
  registration_number?: string | null;
  registration_court?: string | null;
  managing_directors?: string | null;
  // Legal Document URLs (for App Store/Google Play compliance)
  privacy_policy_url?: string | null;
  terms_of_service_url?: string | null;
  imprint_url?: string | null;
  // Social Media
  facebook_url?: string | null;
  instagram_url?: string | null;
  twitter_url?: string | null;
  linkedin_url?: string | null;
  youtube_url?: string | null;
  tiktok_url?: string | null;
  // Branding
  logo_file_id?: string | null;
  favicon_file_id?: string | null;
  primary_color?: string | null;
  secondary_color?: string | null;
  logo_file?: CompanySettingsFile | null;
  favicon_file?: CompanySettingsFile | null;
  // Banking (displayed on invoices)
  bank_name?: string | null;
  bank_iban?: string | null;
  bank_bic?: string | null;
  bank_account_holder?: string | null;
  // Timestamps
  created_at: string;
  updated_at?: string | null;
}

/**
 * Get company settings
 * Returns the company's public information
 */
export async function getCompanySettings(): Promise<CompanySettings> {
  const response = await apiClient.get<CompanySettings>("/fahrschule/company-settings");
  return response.data;
}

export const companySettingsApi = {
  get: getCompanySettings,
};
